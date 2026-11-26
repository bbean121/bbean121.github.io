import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';
import assert from 'node:assert/strict';
const base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');
const root = resolve('dist');
const walk = directory => readdirSync(directory).flatMap(name => { const file = join(directory, name); return statSync(file).isDirectory() ? walk(file) : [file]; });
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
const index = JSON.parse(readFileSync(join(root, 'search-index.json'), 'utf8'));
assert.ok(index.length > 0);
for (const post of index) assert.ok(existsSync(join(root, 'posts', post.slug, 'index.html')));
assert.ok(!readFileSync(join(root, 'admin', 'index.html'), 'utf8').includes('id="save-local"'), 'Production build must not show the local-save action.');
console.log(`Verified ${htmlFiles.length} HTML pages, ${checked} local links and ${index.length} indexed posts with base ${base}`);
