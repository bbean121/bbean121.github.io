import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { parsePost } from '../src/lib/frontmatter.mjs';
import { getPosts } from '../src/lib/posts.mjs';
import { renderMarkdown, safeUrl } from '../src/lib/markdown.mjs';

test('plain Markdown works without metadata and removes the repeated title', () => {
  const post = parsePost('\uFEFF# 我的第一篇文章\r\n\r\n## 小标题\r\n正文', '中文文件名.md');
  assert.equal(post.title, '我的第一篇文章');
  assert.equal(post.body, '## 小标题\n正文');
  assert.equal(post.date, '');
  assert.equal(parsePost('只有正文', '中文 文件名.markdown').title, '中文 文件名');
  assert.equal(parsePost('正文\n\n# 正文中的标题', '文件名.md').title, '文件名');
});

test('optional metadata controls title, date and excerpt', () => {
  const post = parsePost('---\ntitle: 自定义标题\ndate: 2026-11-28\ndescription: 一段摘要\ncategory: 旧分类\ntags: [旧标签]\n---\n\n正文');
  assert.deepEqual(post, { title: '自定义标题', date: '2026-11-28', description: '一段摘要', body: '正文' });
  assert.throws(() => parsePost('---\ntitle: hi\n正文'), /分隔符/);
  assert.throws(() => parsePost('---\ndate: 2026-02-31\n---\n正文'), /有效/);
  assert.throws(() => parsePost('---\ntitle: [\n---\n正文'), /格式有误/);
  assert.throws(() => parsePost('正文\0'), /UTF-8/);
});

test('the article folder accepts Chinese filenames, nested Markdown and later changes', () => {
  const prefix = resolve(tmpdir(), 'zhixing-posts-test-');
  const directory = mkdtempSync(prefix);
  try {
    assert.deepEqual(getPosts(directory), []);
    mkdirSync(join(directory, '学习笔记'));
    writeFileSync(join(directory, '我的文章.md'), '# 中文文章\n\n第一版正文。');
    writeFileSync(join(directory, 'hello.md'), '---\ndate: 2026-11-28\n---\n# Hello\n\n正文。');
    writeFileSync(join(directory, '学习笔记', 'Hello World.MARKDOWN'), '## 小标题\n\n没有一级标题。');
    writeFileSync(join(directory, 'ignore.txt'), '不生成文章');
    writeFileSync(join(directory, '.hidden.md'), '不生成文章');
    const posts = getPosts(directory);
    assert.equal(posts.length, 3);
    assert.equal(posts[0].slug, 'hello');
    assert.ok(posts.some(post => post.title === 'Hello World'));
    const chinese = posts.find(post => post.title === '中文文章');
    assert.equal(chinese.excerpt, '第一版正文。');
    assert.ok(posts.every(post => /^[a-z0-9-]+$/.test(post.slug)));
    assert.equal(new Set(posts.map(post => post.slug)).size, 3);
    writeFileSync(join(directory, '我的文章.md'), '# 中文文章\n\n修改后的正文。');
    const updated = getPosts(directory).find(post => post.filename === '我的文章.md');
    assert.equal(updated.slug, chinese.slug);
    assert.equal(updated.excerpt, '修改后的正文。');
    rmSync(join(directory, 'hello.md'));
    assert.equal(getPosts(directory).length, 2);
  } finally {
    assert.ok(resolve(directory).startsWith(prefix));
    rmSync(directory, { recursive: true, force: true });
  }
});

test('Markdown escapes raw HTML, blocks unsafe URLs and respects deployment base', () => {
  const { html } = renderMarkdown('<script>alert(1)</script>\n\n[危险](javascript:alert%281%29)\n\n![图](/images/a.png)\n\n[链接](/posts/hello/)\n\n```html\n<img onerror="alert(1)">\n```', { base: '/blog/' });
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('href="javascript:'));
  assert.match(html, /src="\/blog\/images\/a.png"/);
  assert.match(html, /href="\/blog\/posts\/hello\/"/);
  assert.ok(!html.includes('<img onerror='));
  assert.equal(safeUrl('java\nscript:alert(1)'), '');
  assert.equal(safeUrl('data:text/html,hello'), '');
});

test('math, tables, code, tasks and repeated headings render into readable HTML', () => {
  const { html, headings } = renderMarkdown('## 标题\n\n中文行内公式：$x^2$。\n\n## 标题\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n```js\nconst x = 1;\n```\n\n- [x] 已完成');
  assert.match(html, /class="katex"/);
  assert.match(html, /<table>/);
  assert.match(html, /hljs-keyword/);
  assert.match(html, /type="checkbox"/);
  assert.deepEqual(headings.map(heading => heading.id), ['标题', '标题-1']);
});
