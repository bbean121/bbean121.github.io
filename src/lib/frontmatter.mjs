import { parseDocument } from 'yaml';

export function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

export function parsePost(source, filename = '未命名.md') {
  if (typeof source !== 'string' || source.includes('\0')) throw new Error('文章需要使用 UTF-8 编码的 Markdown 文本。');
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
  const headingMatch = body.match(/^\s*#\s+([^\n]+)(?:\n|$)/);
  const heading = headingMatch?.[1].trim().replace(/\s+#+$/, '');
  const title = String(data.title || heading || filename.replace(/\.(?:md|markdown)$/i, '')).trim();
  if (!title || title.length > 160) throw new Error('文章标题不能为空，且不能超过 160 个字符。');
  const date = data.date == null ? '' : String(data.date).slice(0, 10);
  if (date && !validDate(date)) throw new Error('日期需要使用有效的 YYYY-MM-DD 格式。');
  if (heading === title) body = body.slice(headingMatch[0].length);
  return { title, date, description: String(data.description || '').slice(0, 300), body: body.trim() };
}

export function plainText(source) {
  return source.replace(/```[\s\S]*?```/g, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '').replace(/[#*`>~_$|]/g, '').replace(/\s+/g, ' ').trim();
}
