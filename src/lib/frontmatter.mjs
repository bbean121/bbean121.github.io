import { parseDocument, stringify } from 'yaml';

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function validateSlug(slug) {
  if (typeof slug !== 'string' || slug.length > 90 || !SLUG_PATTERN.test(slug)) {
    throw new Error('文章标识只能使用小写英文字母、数字和连字符，最多 90 个字符。');
  }
  return slug;
}
export function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}
export function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export function parsePost(source, filename = 'untitled.md') {
  if (typeof source !== 'string' || source.includes('\0')) throw new Error('请选择 UTF-8 编码的 Markdown 文本文件。');
  source = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  let data = {};
  let body = source;
  if (source.startsWith('---\n')) {
    const match = source.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
    if (!match) throw new Error('文章头部缺少结束的 --- 分隔符。');
    const doc = parseDocument(match[1], { schema: 'core', uniqueKeys: true });
    if (doc.errors.length) throw new Error(`文章信息格式有误：${doc.errors[0].message.split('\n')[0]}`);
    data = doc.toJS({ maxAliasCount: 30 }) || {};
    if (typeof data !== 'object' || Array.isArray(data)) throw new Error('文章头部需要使用 YAML 对象。');
    body = source.slice(match[0].length);
  }
  const heading = body.match(/^#\s+(.+)$/m)?.[1]?.trim();
  const title = String(data.title || heading || filename.replace(/\.md(?:own)?$/i, '')).trim();
  if (!title || title.length > 160) throw new Error('文章标题不能为空，且不能超过 160 个字符。');
  const date = typeof data.date === 'string' ? data.date.slice(0, 10) : today();
  if (!validDate(date)) throw new Error('发布日期需要使用有效的 YYYY-MM-DD 格式。');
  const tags = (Array.isArray(data.tags) ? data.tags : String(data.tags || '').split(/[,，]/)).map(String).map(t => t.trim()).filter(Boolean).slice(0, 15);
  if (heading === title) body = body.replace(/^\s*#\s+.+\n?/, '');
  return {
    title, date, category: String(data.category || '随笔').slice(0, 40),
    tags: [...new Set(tags)], description: String(data.description || '').slice(0, 300),
    pinned: data.pinned === true, draft: data.draft === true, body: body.trim(),
  };
}
export function serializePost(meta, body) {
  if (!meta.title?.trim()) throw new Error('请先填写文章标题。');
  if (!validDate(meta.date)) throw new Error('请选择有效的发布日期。');
  const data = {
    title: meta.title.trim(), date: meta.date, category: meta.category?.trim() || '随笔',
    tags: Array.isArray(meta.tags) ? meta.tags : [],
    ...(meta.description?.trim() ? { description: meta.description.trim() } : {}),
    ...(meta.pinned ? { pinned: true } : {}), ...(meta.draft ? { draft: true } : {}),
  };
  if (!body.trim()) throw new Error('文章正文还没有内容。');
  const source = `---\n${stringify(data, { lineWidth: 0 })}---\n\n${body.trim()}\n`;
  parsePost(source);
  return source;
}
export function plainText(source) {
  return source.replace(/```[\s\S]*?```/g, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, '').replace(/[#*`>~_$|]/g, '').replace(/\s+/g, ' ').trim();
}
