import DOMPurify from 'dompurify';
import { parsePost, serializePost, validateSlug, today, plainText } from '../lib/frontmatter.mjs';
import { publishToGithub, testGithubConnection, validateRepository } from '../lib/github.mjs';
import { showToast } from './global.js';

const $ = id => document.getElementById(id);
const base = document.body.dataset.base || '/';
const isDev = $('main').dataset.dev === 'true';
const fields = { title: $('post-title'), slug: $('post-slug'), category: $('post-category'), tags: $('post-tags'), date: $('post-date'), description: $('post-description'), pinned: $('post-pinned'), draft: $('post-draft'), body: $('post-body') };
let editSlug = new URLSearchParams(location.search).get('edit');
let expectedSource = null; let expectedHash = null; let slugTouched = false; let previewTimer; let draftTimer; let pendingPublish; let busy = false;
let token = '';
let markdownModule; let renderVersion = 0;
const draftKey = () => `zhixing-draft-v1:${editSlug || 'new'}`;
fields.date.value = today();

function snapshot() {
  return { title: fields.title.value, slug: fields.slug.value, category: fields.category.value, tags: fields.tags.value.split(/[,，]/).map(t => t.trim()).filter(Boolean), date: fields.date.value, description: fields.description.value, pinned: fields.pinned.checked, draft: fields.draft.checked, body: fields.body.value, editSlug, expectedSource, expectedHash };
}
function applySnapshot(value) {
  for (const key of ['title', 'slug', 'category', 'date', 'description', 'body']) if (value[key] !== undefined) fields[key].value = value[key];
  fields.tags.value = Array.isArray(value.tags) ? value.tags.join(', ') : '';
  fields.pinned.checked = value.pinned === true; fields.draft.checked = value.draft === true;
  slugTouched = !!value.slug;
}
function persistDraft() {
  try { localStorage.setItem(draftKey(), JSON.stringify(snapshot())); $('draft-status').textContent = '草稿已自动保存于此浏览器'; }
  catch { $('draft-status').textContent = '浏览器存储不可用，请及时导出'; }
}
async function renderPreview() {
  const version = ++renderVersion;
  const body = fields.body.value;
  const text = plainText(body);
  const chinese = (text.match(/[\u3400-\u9fff]/g) || []).length;
  const words = (text.replace(/[\u3400-\u9fff]/g, ' ').match(/\S+/g) || []).length;
  $('word-count').textContent = `${chinese + words} 字`;
  $('reading-time').textContent = `约 ${Math.max(1, Math.ceil(chinese / 350 + words / 220))} 分钟阅读`;
  if (!body.trim()) { $('editor-preview').replaceChildren(); return; }
  try {
    const { renderMarkdown } = await (markdownModule ||= import('../lib/markdown.mjs'));
    if (version !== renderVersion) return;
    $('editor-preview').innerHTML = DOMPurify.sanitize(renderMarkdown(body.slice(0, 160000), { base }).html);
    if (body.length > 160000) { const p = document.createElement('p'); p.textContent = '长文预览仅显示前 160,000 个字符，导出与发布保留完整内容。'; $('editor-preview').append(p); }
  } catch { $('editor-preview').textContent = '这段内容暂时无法预览，请检查公式与 Markdown 格式。'; }
}
function changed() {
  clearTimeout(previewTimer); previewTimer = setTimeout(renderPreview, 180);
  clearTimeout(draftTimer); draftTimer = setTimeout(persistDraft, 400);
  $('draft-status').textContent = '正在保存草稿…';
}
Object.values(fields).forEach(field => field.addEventListener('input', changed));
fields.slug.addEventListener('input', () => { slugTouched = true; });
function suggestedSlug(title, fallback = false) {
  const result = title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/[\s-]+/g, '-').slice(0, 70).replace(/-$/, '');
  return result || (fallback ? `post-${today().replaceAll('-', '')}-${crypto.randomUUID().slice(0, 6)}` : '');
}
fields.title.addEventListener('input', () => { if (!slugTouched) { const suggestion = suggestedSlug(fields.title.value); if (suggestion || !fields.slug.value) fields.slug.value = suggestion; } });
window.addEventListener('pagehide', () => { if (fields.title.value || fields.body.value) persistDraft(); token = ''; $('github-token').value = ''; });
document.addEventListener('visibilitychange', () => { if (document.hidden && (fields.title.value || fields.body.value)) persistDraft(); });

function showResult(message, { error = false, links = [] } = {}) {
  const result = $('studio-result'); result.hidden = false; result.dataset.error = String(error); result.textContent = message;
  for (const link of links) { const a = document.createElement('a'); a.textContent = link.text; a.href = link.href; if (link.external) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } result.append(a); }
  result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function collectSource() {
  if (!fields.slug.value.trim()) fields.slug.value = suggestedSlug(fields.title.value, true);
  validateSlug(fields.slug.value.trim());
  const meta = snapshot(); const source = serializePost(meta, meta.body);
  if (new TextEncoder().encode(source).length > 2 * 1024 * 1024) throw new Error('Markdown 文件不能超过 2 MB。');
  return { slug: fields.slug.value.trim(), source, meta };
}
async function importMarkdown(file) {
  if (!file) return;
  if (!/\.md(?:own)?$/i.test(file.name) && !/\.markdown$/i.test(file.name)) return showResult('请选择 .md 或 .markdown 文件。', { error: true });
  if (file.size > 2 * 1024 * 1024) return showResult('文件不能超过 2 MB。', { error: true });
  try {
    const source = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
    const post = parsePost(source, file.name);
    // Keep the previous article's draft under its own key before starting a new one.
    if (editSlug) persistDraft();
    editSlug = null; expectedSource = null; expectedHash = null;
    const url = new URL(location.href); url.searchParams.delete('edit'); history.replaceState({}, '', url);
    const name = file.name.replace(/\.(md|markdown)$/i, '');
    applySnapshot({ ...post, slug: suggestedSlug(name, true) });
    renderPreview(); persistDraft();
    showResult(`已导入「${file.name}」，可以继续编辑。保存或发布后文章才会进入博客。`);
  } catch (error) { showResult(error instanceof TypeError ? '文件不是有效的 UTF-8 文本，请在编辑器里另存为 UTF-8。' : error.message, { error: true }); }
}
$('markdown-file').addEventListener('change', async event => { await importMarkdown(event.target.files[0]); event.target.value = ''; });
const zone = $('import-zone');
zone.addEventListener('click', () => $('markdown-file').click());
['dragenter', 'dragover'].forEach(type => zone.addEventListener(type, event => { event.preventDefault(); zone.classList.add('drag-over'); }));
['dragleave', 'drop'].forEach(type => zone.addEventListener(type, event => { event.preventDefault(); zone.classList.remove('drag-over'); }));
zone.addEventListener('drop', event => importMarkdown(event.dataTransfer.files[0]));
$('export-markdown').addEventListener('click', () => {
  try { const { slug, source } = collectSource(); const url = URL.createObjectURL(new Blob([source], { type: 'text/markdown;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = `${slug}.md`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); persistDraft(); showToast('Markdown 文件已导出'); }
  catch (error) { showResult(error.message, { error: true }); }
});
$('load-example').addEventListener('click', () => {
  if (fields.body.value.trim() || fields.title.value.trim()) return showToast('请先导出当前内容，再清空标题和正文以载入示例。');
  applySnapshot({ title: '我的第一篇手记', slug: 'my-first-post', date: today(), category: '随笔', tags: ['Markdown', '记录'], description: '把今天学到的一点东西，认真写下来。', body: '## 从一个小问题开始\n\n今天，我想记录一个刚刚弄明白的问题。\n\n> 不必等到准备好，开始就是一种进步。\n\n## 一段代码\n\n```javascript\nconst thoughts = ["学习", "实践", "记录"];\nthoughts.forEach(thought => console.log(thought));\n```\n\n## 接下来想做的事\n\n- [x] 建立自己的博客\n- [ ] 写下第一篇原创文章\n- [ ] 给未来的自己留一封信\n\n## 一点思考\n\n这里也支持公式：$E = mc^2$。\n\n把你的想法接着写在这里。' });
  renderPreview(); persistDraft();
});
document.querySelectorAll('[data-format]').forEach(button => button.addEventListener('click', () => {
  const textarea = fields.body; const start = textarea.selectionStart; const end = textarea.selectionEnd; const selected = textarea.value.slice(start, end);
  const formats = { bold: ['**', '**', '加粗文字'], italic: ['*', '*', '斜体文字'], heading: ['\n## ', '\n', '小标题'], link: ['[', '](https://example.com)', '链接文字'], code: ['\n```javascript\n', '\n```\n', '// 在这里写代码'], quote: ['\n> ', '\n', '引用文字'], list: ['\n- ', '\n', '列表内容'] };
  const [before, after, placeholder] = formats[button.dataset.format]; const text = selected || placeholder;
  textarea.setRangeText(before + text + after, start, end, 'end'); textarea.focus(); textarea.setSelectionRange(start + before.length, start + before.length + text.length); changed();
}));
fields.body.addEventListener('keydown', event => { if (event.key === 'Tab') { event.preventDefault(); fields.body.setRangeText('  ', fields.body.selectionStart, fields.body.selectionEnd, 'end'); changed(); } });
document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
  const view = button.dataset.view;
  document.querySelectorAll('[data-view]').forEach(tab => { tab.classList.toggle('active', tab === button); tab.setAttribute('aria-pressed', String(tab === button)); });
  $('editor-workspace').classList.toggle('split', view === 'split'); fields.body.hidden = view === 'preview'; $('editor-preview').hidden = view === 'edit'; renderPreview();
}));

async function saveLocal() {
  if (busy) return;
  try {
    const { slug, source, meta } = collectSource(); busy = true; $('save-local').disabled = true;
    const response = await fetch(`${base}__blog/api/posts`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Blog-Editor': '1' }, body: JSON.stringify({ slug, source, expectedHash: editSlug === slug ? expectedHash : null }) });
    const result = await response.json(); if (!response.ok) throw new Error(result.error || '本地保存失败。');
    if (!editSlug) { try { localStorage.removeItem(draftKey()); } catch {} }
    editSlug = slug; expectedHash = result.hash; expectedSource = source;
    const url = new URL(location.href); url.searchParams.set('edit', slug); history.replaceState({}, '', url);
    persistDraft();
    showResult(meta.draft ? `草稿已保存到 content/posts/${slug}.md，不会公开展示。` : `文章已保存到 content/posts/${slug}.md。`, { links: meta.draft ? [] : [{ text: '查看文章', href: `${base}posts/${slug}/` }] });
  } catch (error) { showResult(error.message || '保存失败，请检查本地开发服务是否运行。', { error: true }); }
  finally { busy = false; if ($('save-local')) $('save-local').disabled = false; }
}
$('save-local')?.addEventListener('click', saveLocal);
document.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); if (isDev) saveLocal(); else { persistDraft(); showToast('草稿已保存于当前浏览器，可导出 .md 或发布到 GitHub。'); } } });

const settings = $('github-settings');
const repoFields = { owner: $('github-owner'), name: $('github-repo'), branch: $('github-branch') };
let initialRepo = { owner: $('main').dataset.repoOwner, name: $('main').dataset.repoName, branch: $('main').dataset.repoBranch || 'main' };
try { initialRepo = { ...initialRepo, ...JSON.parse(localStorage.getItem('zhixing-github-repo') || '{}') }; } catch {}
Object.entries(repoFields).forEach(([key, input]) => { input.value = initialRepo[key] || ''; });
const getRepo = () => ({ ...Object.fromEntries(Object.entries(repoFields).map(([key, input]) => [key, input.value.trim()])), token });
$('open-settings').addEventListener('click', () => settings.showModal());
document.querySelectorAll('[data-close-dialog]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
$('github-token').addEventListener('input', () => { token = $('github-token').value.trim(); });
$('save-settings').addEventListener('click', () => {
  try { const config = getRepo(); validateRepository(config); const { token: _token, ...repo } = config; try { localStorage.setItem('zhixing-github-repo', JSON.stringify(repo)); } catch {} settings.close(); showToast('仓库设置已保存，Token 仅保留在本次页面会话。'); }
  catch (error) { $('connection-status').textContent = error.message; }
});
$('test-connection').addEventListener('click', async () => {
  $('test-connection').disabled = true; $('connection-status').textContent = '正在检查仓库和分支…';
  try { const repo = await testGithubConnection(getRepo()); $('connection-status').textContent = `已连接 ${repo.full_name}。已确认可读取仓库，写入仍以提交时的权限校验为准。`; }
  catch (error) { $('connection-status').textContent = error.message || '连接失败，请检查网络与设置。'; }
  finally { $('test-connection').disabled = false; }
});
$('publish-github').addEventListener('click', () => {
  if (busy) return;
  try {
    const article = collectSource(); const repo = getRepo();
    try { validateRepository(repo); if (!token) throw new Error(); } catch { settings.showModal(); $('connection-status').textContent = '发布前，请填写目标仓库和本次会话的 Token。'; return; }
    pendingPublish = { ...repo, ...article, expectedSource, allowUpdate: editSlug === article.slug };
    const details = $('publish-review-details'); details.replaceChildren();
    const values = [['文章', article.meta.title], ['仓库', `${repo.owner}/${repo.name}`], ['分支', repo.branch], ['文件', `content/posts/${article.slug}.md`], ['操作', `${pendingPublish.allowUpdate ? '更新文章' : '创建文章'}${article.meta.draft ? '（草稿，不公开）' : ''}`]];
    for (const [label, value] of values) { const row = document.createElement('div'); const strong = document.createElement('strong'); strong.textContent = `${label}：`; row.append(strong, document.createTextNode(value)); details.append(row); }
    $('publish-review').showModal();
  } catch (error) { showResult(error.message, { error: true }); }
});
$('confirm-publish').addEventListener('click', async () => {
  if (busy || !pendingPublish) return;
  busy = true; $('confirm-publish').disabled = true; $('confirm-publish').textContent = '正在提交…';
  try {
    const result = await publishToGithub(pendingPublish);
    if (!editSlug) { try { localStorage.removeItem(draftKey()); } catch {} }
    editSlug = pendingPublish.slug; expectedSource = pendingPublish.source;
    const url = new URL(location.href); url.searchParams.set('edit', editSlug); history.replaceState({}, '', url);
    persistDraft(); $('publish-review').close();
    showResult('Markdown 已提交到 GitHub。等待 Actions 构建成功后，网站内容才会更新。', { links: [{ text: '查看提交', href: result.commitUrl, external: true }, { text: '查看构建进度', href: result.actionsUrl, external: true }] });
  } catch (error) { $('publish-review').close(); showResult(error.message || '提交失败，请检查网络或稍后重试。', { error: true }); }
  finally { pendingPublish = null; busy = false; $('confirm-publish').disabled = false; $('confirm-publish').textContent = '确认提交'; }
});

async function initialize() {
  let stored;
  try { stored = JSON.parse(localStorage.getItem(draftKey()) || 'null'); } catch {}
  if (stored && typeof stored.body === 'string') {
    applySnapshot(stored); expectedSource = stored.expectedSource ?? null; expectedHash = stored.expectedHash ?? null;
    $('draft-status').textContent = '已恢复此浏览器中的草稿'; renderPreview(); return;
  }
  if (editSlug) {
    try {
      validateSlug(editSlug);
      const response = await fetch(isDev ? `${base}__blog/api/posts?slug=${encodeURIComponent(editSlug)}` : `${base}markdown/${editSlug}.md`);
      if (!response.ok) throw new Error('没有找到原文章，请确认文章地址或开始一篇新的记录。');
      const data = isDev ? await response.json() : { source: await response.text() };
      expectedSource = data.source; expectedHash = data.hash || null;
      applySnapshot({ ...parsePost(data.source, `${editSlug}.md`), slug: editSlug });
      $('draft-status').textContent = '已载入原文章，修改后可保存更新';
    } catch (error) { showResult(error.message, { error: true }); }
  }
  renderPreview();
}
initialize();
