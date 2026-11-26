import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parsePost, plainText, validateSlug } from './frontmatter.mjs';
export function getPosts({ includeDrafts = false } = {}) {
  const directory = resolve(process.cwd(), 'content/posts');
  const posts = readdirSync(directory).filter(f => f.endsWith('.md')).map(filename => {
    const slug = validateSlug(filename.slice(0, -3));
    const source = readFileSync(resolve(directory, filename), 'utf8');
    const post = parsePost(source, filename);
    const text = plainText(post.body);
    const chinese = (text.match(/[\u3400-\u9fff]/g) || []).length;
    const words = (text.replace(/[\u3400-\u9fff]/g, ' ').match(/\S+/g) || []).length;
    return { ...post, slug, source, excerpt: post.description || text.slice(0, 130),
      minutes: Math.max(1, Math.ceil(chinese / 350 + words / 220)), text };
  });
  return posts.filter(p => includeDrafts || !p.draft).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date));
}
export function getCategories(posts = getPosts()) {
  const groups = new Map();
  for (const post of posts) groups.set(post.category, (groups.get(post.category) || 0) + 1);
  return [...groups].map(([name, count]) => ({ name, count }));
}
export function getTags(posts = getPosts()) {
  const groups = new Map();
  for (const post of posts) for (const tag of post.tags) groups.set(tag, (groups.get(tag) || 0) + 1);
  return [...groups].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
}
