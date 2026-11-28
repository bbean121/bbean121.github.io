import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';
import assert from 'node:assert/strict';
import { getPosts } from '../src/lib/posts.mjs';

const base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');
const root = resolve('dist');
const walk = directory => readdirSync(directory).flatMap(name => {
  const file = join(directory, name);
  return statSync(file).isDirectory() ? walk(file) : [file];
});
const htmlFiles = walk(root).filter(file => extname(file) === '.html');
let checked = 0;
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  for (const [, value] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (!value.startsWith('/') || value.startsWith('//')) continue;
    const path = value.split(/[?#]/)[0];
    assert.ok(path.startsWith(base), `Incorrect base path in ${file}: ${path}`);
    const target = resolve(root, decodeURIComponent(path.slice(base.length)));
    assert.ok(existsSync(target) || existsSync(join(target, 'index.html')), `Broken local link in ${file}: ${path}`);
    checked++;
  }
}

const homepage = readFileSync(join(root, 'index.html'), 'utf8');
assert.ok(!/<(?:button|dialog|input|select|script)\b/i.test(homepage), 'The homepage should only list articles.');
for (const path of ['admin', 'categories', 'archives', 'about', 'search-index.json', 'rss.xml', 'markdown']) {
  assert.ok(!existsSync(join(root, path)), `Unused feature remains in the build: ${path}`);
}
const posts = getPosts();
for (const post of posts) {
  assert.ok(existsSync(join(root, 'posts', post.slug, 'index.html')), `Missing article page: ${post.filename}`);
  assert.ok(homepage.includes(`${base}posts/${post.slug}/`), `Article absent from homepage: ${post.filename}`);
}
assert.equal(htmlFiles.length, posts.length + 2, 'Build should contain homepage, articles and 404.');
console.log(`Verified ${htmlFiles.length} HTML pages, ${checked} local links and ${posts.length} rendered Markdown articles with base ${base}`);
