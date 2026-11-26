import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { parsePost, serializePost, validateSlug, today, validDate } from '../src/lib/frontmatter.mjs';
import { renderMarkdown, safeUrl } from '../src/lib/markdown.mjs';
import { saveLocalPost } from '../scripts/local-editor.mjs';
import { publishToGithub, toBase64, fromBase64 } from '../src/lib/github.mjs';

const sample = () => serializePost({ title: '中文标题：学习 & 实践', date: '2026-11-26', category: '工程实践', tags: ['Markdown', '中文'], pinned: true }, '## 第一个问题\n\n一些正文。');
const reply = (status, value) => ({ ok: status >= 200 && status < 300, status, json: async () => value });

test('plain Markdown imports title and removes duplicate leading H1', () => {
  const post = parsePost('\uFEFF# 我的第一篇文章\r\n\r\n## 小标题\r\n正文', '中文文件名.md');
  assert.equal(post.title, '我的第一篇文章'); assert.equal(post.body, '## 小标题\n正文'); assert.equal(post.category, '随笔'); assert.ok(validDate(post.date)); assert.ok(validDate(today()));
});
test('YAML round trip preserves Unicode, tags, quoted punctuation and flags', () => {
  const post = parsePost(sample()); assert.equal(post.title, '中文标题：学习 & 实践'); assert.deepEqual(post.tags, ['Markdown', '中文']); assert.equal(post.pinned, true);
  const again = parsePost(serializePost(post, post.body)); assert.deepEqual(again, post);
});
test('malformed YAML, invalid dates and path traversal are rejected', () => {
  assert.throws(() => parsePost('---\ntitle: hi\n正文'));
  assert.throws(() => parsePost('---\ntitle: hi\ndate: 2026-02-31\n---\n正文'));
  for (const slug of ['../outside', 'a/b', 'Aaa', '', '..', 'a\\b', '%2e%2e', 'a-']) assert.throws(() => validateSlug(slug));
  assert.equal(validateSlug('my-first-post-2'), 'my-first-post-2');
});
test('Markdown escapes raw HTML, blocks unsafe URLs and respects deployment base', () => {
  const { html } = renderMarkdown('<script>alert(1)</script>\n\n[危险](javascript:alert%281%29)\n\n![图](/images/a.png)\n\n[关于](/about/)\n\n```html\n<img onerror="alert(1)">\n```', { base: '/blog/' });
  assert.ok(!html.includes('<script>')); assert.ok(!html.includes('href="javascript:')); assert.match(html, /src="\/blog\/images\/a.png"/); assert.match(html, /href="\/blog\/about\/"/); assert.ok(!html.includes('<img onerror='));
  assert.equal(safeUrl('java\nscript:alert(1)'), ''); assert.equal(safeUrl('data:text/html,hello'), '');
});
test('math, tables and unique headings render into static article HTML', () => {
  const { html, headings } = renderMarkdown('## 标题\n\n中文行内公式：$x^2$。\n\n## 标题\n\n| a | b |\n| --- | --- |\n| 1 | 2 |');
  assert.match(html, /class="katex"/); assert.match(html, /<table>/); assert.deepEqual(headings.map(h => h.id), ['标题', '标题-1']);
});
test('local saves create files and require a matching hash to update', () => {
  const prefix = resolve(tmpdir(), 'zhixing-test-'); const directory = mkdtempSync(prefix);
  try {
    const result = saveLocalPost(directory, { slug: 'hello', source: sample() });
    assert.equal(readFileSync(join(directory, 'hello.md'), 'utf8'), sample());
    assert.throws(() => saveLocalPost(directory, { slug: 'hello', source: sample() }), /同名文章/);
    assert.throws(() => saveLocalPost(directory, { slug: 'hello', source: sample(), expectedHash: 'stale' }), /已被修改/);
    const changed = sample() + '\n更新内容\n';
    const updated = saveLocalPost(directory, { slug: 'hello', source: changed, expectedHash: result.hash });
    assert.notEqual(updated.hash, result.hash); assert.equal(readFileSync(join(directory, 'hello.md'), 'utf8'), changed);
    assert.throws(() => saveLocalPost(directory, { slug: '../outside', source: changed }));
  } finally { assert.ok(resolve(directory).startsWith(prefix)); rmSync(directory, { recursive: true, force: true }); }
});
test('GitHub payload preserves Chinese Markdown and writes only the article path', async () => {
  const calls = []; const source = sample();
  const result = await publishToGithub({ owner: 'test-user', name: 'blog', branch: 'main', token: 'test-token', slug: 'hello', source }, { fetcher: async (url, options) => {
    calls.push({ url, options }); return options.method === 'PUT' ? reply(201, { commit: { html_url: 'https://github.com/test-user/blog/commit/abc', sha: 'abc' } }) : reply(404, {});
  } });
  assert.equal(calls.length, 2); assert.match(calls[1].url, /\/contents\/content\/posts\/hello.md$/);
  const payload = JSON.parse(calls[1].options.body); assert.equal(payload.branch, 'main'); assert.equal(fromBase64(payload.content), source); assert.equal(payload.sha, undefined); assert.equal(result.sha, 'abc');
  assert.equal(fromBase64(toBase64('你好 🌱 café')), '你好 🌱 café');
});
test('GitHub refuses accidental overwrites and updates with the remote SHA', async () => {
  const config = { owner: 'test-user', name: 'blog', branch: 'main', token: 'test-token', slug: 'hello', source: sample() + '\nnew\n' };
  const calls = []; const fetcher = async (url, options) => { calls.push(options); return options.method === 'PUT' ? reply(200, { commit: { html_url: 'https://github.com/example', sha: 'new-sha' } }) : reply(200, { content: toBase64(sample()), sha: 'original-sha' }); };
  await assert.rejects(publishToGithub(config, { fetcher }), /同名文章/); assert.equal(calls.length, 1);
  calls.length = 0;
  await assert.rejects(publishToGithub({ ...config, allowUpdate: true, expectedSource: 'old content' }, { fetcher }), /已更新/); assert.equal(calls.length, 1);
  calls.length = 0;
  await publishToGithub({ ...config, allowUpdate: true, expectedSource: sample() }, { fetcher });
  assert.equal(JSON.parse(calls[1].body).sha, 'original-sha');
});
test('GitHub authorization errors stop before a write', async () => {
  let requests = 0;
  await assert.rejects(publishToGithub({ owner: 'user', name: 'blog', branch: 'main', token: 'bad', slug: 'hello', source: sample() }, { fetcher: async () => { requests++; return reply(403, {}); } }), /拒绝访问/);
  assert.equal(requests, 1);
});
