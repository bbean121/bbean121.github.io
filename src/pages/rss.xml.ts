import { getPosts } from '../lib/posts.mjs';
import { site, href } from '../lib/site.mjs';
const xml = (v) => String(v).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
export function GET({ site: origin }) {
  const url = (path) => origin ? new URL(href(path), origin).href : href(path);
  const items = getPosts().sort((a, b) => b.date.localeCompare(a.date)).map(post => `<item><title>${xml(post.title)}</title><link>${xml(url(`posts/${post.slug}/`))}</link><guid>${xml(url(`posts/${post.slug}/`))}</guid><description>${xml(post.excerpt)}</description><pubDate>${new Date(post.date).toUTCString()}</pubDate><category>${xml(post.category)}</category></item>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xml(site.title)} · ${xml(site.subtitle)}</title><link>${xml(url(''))}</link><description>${xml(site.description)}</description><language>zh-CN</language><atom:link href="${xml(url('rss.xml'))}" rel="self" type="application/rss+xml"/>${items}</channel></rss>`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
