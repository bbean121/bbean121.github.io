import { getPosts } from '../lib/posts.mjs';
import { href } from '../lib/site.mjs';
export function GET({ site }) {
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const urls = ['', 'archives/', 'categories/', 'about/', ...getPosts().map(p => `posts/${p.slug}/`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(path => `<url><loc>${escape(site ? new URL(href(path), site).href : href(path))}</loc></url>`).join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
