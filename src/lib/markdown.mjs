import { Marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import hljs from 'highlight.js/lib/common';
import markedKatex from 'marked-katex-extension';

export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function safeUrl(value, base = '/') {
  const url = String(value || '').trim();
  if (/[\u0000-\u0020\u007f]/.test(url) || /^(?:javascript|vbscript|data|file):/i.test(url)) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^(?:https?|mailto|tel):/i.test(url)) return '';
  if (url.startsWith('/') && !url.startsWith('//')) return base.replace(/\/$/, '') + url;
  return url;
}
export function renderMarkdown(body, { base = '/' } = {}) {
  const headings = [];
  const ids = new Map();
  const markdown = new Marked(
    markedHighlight({ langPrefix: 'hljs language-', highlight(code, lang) {
      return hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : escapeHtml(code);
    } }),
    markedKatex({ throwOnError: false, nonStandard: true, trust: false, strict: false }),
  );
  markdown.use({ gfm: true, breaks: false, renderer: {
    html({ text }) { return escapeHtml(text); },
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens);
      const text = html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&');
      const stem = text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-') || 'section';
      const count = ids.get(stem) || 0;
      ids.set(stem, count + 1);
      const id = `${stem}${count ? `-${count}` : ''}`;
      if (depth === 2 || depth === 3) headings.push({ id, text, depth });
      return `<h${depth} id="${escapeHtml(id)}">${html}</h${depth}>\n`;
    },
    link({ href, title, tokens }) {
      const url = safeUrl(href, base);
      const text = this.parser.parseInline(tokens);
      if (!url) return text;
      return `<a href="${escapeHtml(url)}"${title ? ` title="${escapeHtml(title)}"` : ''}${/^https?:\/\//.test(url) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${text}</a>`;
    },
    image({ href, title, text }) {
      const url = safeUrl(href, base);
      return url ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(text)}" loading="lazy"${title ? ` title="${escapeHtml(title)}"` : ''}>` : escapeHtml(text);
    },
  } });
  return { html: markdown.parse(body), headings };
}
