import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isAbsolute, relative, sep } from 'node:path';
const config = JSON.parse(readFileSync(new URL('./config/site.json', import.meta.url), 'utf8'));
const articlesDirectory = fileURLToPath(new URL('./content/posts/', import.meta.url));
export default defineConfig({
  site: process.env.SITE_URL || config.url || undefined,
  base: process.env.BASE_PATH || config.base || '/',
  trailingSlash: 'always',
  output: 'static',
  devToolbar: { enabled: false },
  vite: { plugins: [{
    name: 'refresh-markdown-folder',
    configureServer(server) {
      server.watcher.add(articlesDirectory);
      const refresh = filename => {
        const path = relative(articlesDirectory, filename);
        if (!path || path === '..' || path.startsWith('..' + sep) || isAbsolute(path) || !/\.(?:md|markdown)$/i.test(path)) return;
        server.moduleGraph.invalidateAll();
        server.ws.send({ type: 'full-reload' });
      };
      for (const event of ['add', 'change', 'unlink']) server.watcher.on(event, refresh);
      server.httpServer?.once('close', () => {
        for (const event of ['add', 'change', 'unlink']) server.watcher.off(event, refresh);
      });
    },
  }] },
});
