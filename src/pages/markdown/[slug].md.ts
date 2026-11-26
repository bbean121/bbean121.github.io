import { getPosts } from '../../lib/posts.mjs';
export function getStaticPaths() { return getPosts().map(post => ({ params: { slug: post.slug }, props: { source: post.source } })); }
export function GET({ props }) { return new Response(props.source, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } }); }
