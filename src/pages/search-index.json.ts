import { getPosts } from '../lib/posts.mjs';
export function GET() {
  return new Response(JSON.stringify(getPosts().map(({ title, slug, date, category, tags, text, excerpt, minutes }) => ({ title, slug, date, category, tags, text, excerpt, minutes }))), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
