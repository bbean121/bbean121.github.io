import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { parsePost, plainText } from './frontmatter.mjs';

function articleFiles(directory, prefix = '') {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (entry.name.startsWith('.')) return [];
    const filename = prefix + entry.name;
    if (entry.isDirectory()) return articleFiles(join(directory, entry.name), filename + '/');
    return entry.isFile() && /\.(?:md|markdown)$/i.test(entry.name) ? [filename] : [];
  }).sort();
}

function articleSlug(filename) {
  const stem = filename.replace(/\.(?:md|markdown)$/i, '');
  // Preserve existing URLs; other filenames receive a stable, URL-safe name.
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(stem)) return stem;
  const readable = basename(stem).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'post';
  const hash = createHash('sha256').update(filename).digest('hex').slice(0, 12);
  return `${readable}-${hash}`;
}

export function getPosts(directory = resolve(process.cwd(), 'content/posts')) {
  if (!existsSync(directory)) return [];
  const slugs = new Set();
  return articleFiles(directory).map(filename => {
    const slug = articleSlug(filename);
    if (slugs.has(slug)) throw new Error(`文章网址重复，请重命名文件：${filename}`);
    slugs.add(slug);
    try {
      const post = parsePost(readFileSync(join(directory, filename), 'utf8'), basename(filename));
      const text = plainText(post.body);
      return { ...post, slug, filename, excerpt: post.description || text.slice(0, 130) + (text.length > 130 ? '…' : '') };
    } catch (error) {
      throw new Error(`${filename}：${error.message}`, { cause: error });
    }
  }).sort((a, b) => b.date.localeCompare(a.date) || a.filename.localeCompare(b.filename, 'zh-CN'));
}
