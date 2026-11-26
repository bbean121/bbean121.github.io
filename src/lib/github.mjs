import { validateSlug } from './frontmatter.mjs';
export function validateRepository({ owner, name, branch }) {
  const pattern = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/;
  if (!pattern.test(owner || '') || !pattern.test(name || '') || !branch?.trim() || branch.length > 250) throw new Error('请填写正确的 GitHub 用户名、仓库名和分支。');
}
export function toBase64(value) {
  const bytes = new TextEncoder().encode(value); let binary = '';
  for (let i = 0; i < bytes.length; i += 4096) binary += String.fromCharCode(...bytes.subarray(i, i + 4096));
  return btoa(binary);
}
export function fromBase64(value) { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(value.replace(/\s/g, '')), c => c.charCodeAt(0))); }
const messages = {
  401: 'Token 无效或已过期，请检查 GitHub 设置。',
  403: 'GitHub 拒绝访问。请确认 Token 有该仓库的 Contents 读写权限，且仓库允许直接提交。',
  404: '找不到仓库或分支。请检查名称、分支和 Token 的仓库授权范围。',
  409: '远端内容发生变化，请重新打开最新文章再编辑。',
  422: '提交未通过校验，请检查分支是否存在、Token 权限及仓库规则。',
};
async function api(path, options, fetcher) {
  const response = await fetcher(`https://api.github.com${path}`, {
    ...options,
    headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10', ...options.headers },
  });
  if (!response.ok) { const error = new Error(messages[response.status] || `GitHub 请求失败（${response.status}），请稍后重试。`); error.status = response.status; throw error; }
  return response.json();
}
export async function testGithubConnection(config, { fetcher = fetch } = {}) {
  validateRepository(config);
  if (!config.token?.trim()) throw new Error('请在本次会话中输入 Token。');
  const options = { headers: { Authorization: `Bearer ${config.token.trim()}` } };
  const root = `/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.name)}`;
  const repository = await api(root, options, fetcher);
  await api(`${root}/branches/${encodeURIComponent(config.branch)}`, options, fetcher);
  return repository;
}
export async function publishToGithub({ owner, name, branch, token, slug, source, expectedSource = null, allowUpdate = false }, { fetcher = fetch } = {}) {
  validateRepository({ owner, name, branch }); validateSlug(slug);
  if (!token?.trim()) throw new Error('请先在 GitHub 设置中输入 Token。');
  const root = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  const path = `${root}/contents/content/posts/${slug}.md`;
  const headers = { Authorization: `Bearer ${token.trim()}` };
  let existing;
  try { existing = await api(`${path}?ref=${encodeURIComponent(branch)}`, { headers }, fetcher); }
  catch (error) { if (error.status !== 404) throw error; }
  if (existing && !allowUpdate) throw new Error('仓库中已有同名文章。请更换文章标识，或先从该文章的编辑入口打开。');
  if (existing && (!existing.content || expectedSource === null || fromBase64(existing.content) !== expectedSource)) throw new Error('GitHub 上的文章已更新，请等待网站构建完成后重新打开最新文章，避免覆盖他人的改动。');
  if (!existing && allowUpdate) throw new Error('远端原文章已不存在。请重新载入或使用新的文章标识。');
  const result = await api(path, { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: `${existing ? 'docs: update' : 'docs: publish'} ${slug}`, branch, content: toBase64(source), ...(existing ? { sha: existing.sha } : {}) }) }, fetcher);
  return { commitUrl: result.commit.html_url, actionsUrl: `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/actions`, sha: result.commit.sha };
}
