import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';
import { localEditorPlugin } from './scripts/local-editor.mjs';
const config = JSON.parse(readFileSync(new URL('./config/site.json', import.meta.url), 'utf8'));
export default defineConfig({
  site: process.env.SITE_URL || config.url || undefined,
  base: process.env.BASE_PATH || config.base || '/',
  trailingSlash: 'always',
  output: 'static',
  devToolbar: { enabled: false },
  vite: { plugins: [localEditorPlugin()] },
});
