import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, lstatSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { parsePost, validateSlug } from '../src/lib/frontmatter.mjs';

const digest = value => createHash('sha256').update(value).digest('hex');
export function saveLocalPost(directory, { slug, source, expectedHash }) {
  validateSlug(slug);
  if (typeof source !== 'string' || Buffer.byteLength(source, 'utf8') > 2 * 1024 * 1024) throw new Error('Markdown 文件不能超过 2 MB。');
  parsePost(source, `${slug}.md`);
  const root = resolve(directory);
  const target = resolve(root, `${slug}.md`);
  if (!target.startsWith(root + sep)) throw new Error('无效的文章路径。');
  if (existsSync(target)) {
    if (!lstatSync(target).isFile() || lstatSync(target).isSymbolicLink()) throw new Error('文章路径必须是普通文件。');
    const current = readFileSync(target, 'utf8');
    if (!expectedHash || digest(current) !== expectedHash) {
      const error = new Error('同名文章已存在或已被修改。请先从文章页进入编辑，或更换文章标识。');
      error.status = 409; throw error;
    }
    writeFileSync(target, source, 'utf8');
  } else {
    if (expectedHash) { const error = new Error('原文章已被移走，请重新打开后保存。'); error.status = 409; throw error; }
    writeFileSync(target, source, { encoding: 'utf8', flag: 'wx' });
  }
  return { slug, hash: digest(source) };
}
export function localEditorPlugin() {
  return {
    name: 'local-markdown-editor',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = req.url?.split('?')[0];
        if (!pathname?.endsWith('/__blog/api/posts')) return next();
        const reply = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
        try {
          const url = new URL(req.url, `http://${req.headers.host}`);
          if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) || (req.headers.origin && req.headers.origin !== url.origin)) return reply(403, { error: '只允许从本机写作台访问。' });
          const directory = resolve(process.cwd(), 'content/posts');
          if (req.method === 'GET') {
            const slug = validateSlug(url.searchParams.get('slug'));
            const target = resolve(directory, `${slug}.md`);
            if (!existsSync(target) || !lstatSync(target).isFile() || lstatSync(target).isSymbolicLink()) return reply(404, { error: '文章不存在。' });
            const source = readFileSync(target, 'utf8');
            return reply(200, { source, hash: digest(source) });
          }
          if (req.method !== 'POST') return reply(405, { error: '仅支持 GET 和 POST。' });
          if (req.headers['x-blog-editor'] !== '1' || !req.headers['content-type']?.startsWith('application/json')) return reply(403, { error: '请从写作台保存文章。' });
          const chunks = []; let size = 0;
          for await (const chunk of req) { size += chunk.length; if (size > 2.2 * 1024 * 1024) return reply(413, { error: '文件不能超过 2 MB。' }); chunks.push(chunk); }
          const result = saveLocalPost(directory, JSON.parse(Buffer.concat(chunks).toString('utf8')));
          return reply(200, result);
        } catch (error) { reply(error.status || 400, { error: error.message || '保存失败，请检查文章内容。' }); }
      });
    },
  };
}
