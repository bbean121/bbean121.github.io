const base = document.body.dataset.base || '/';
let toastTimer;
export function showToast(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message; toast.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
}
window.addEventListener('blog:toast', event => showToast(event.detail));
document.querySelector('.theme-toggle')?.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('zhixing-theme', theme); } catch {}
  document.querySelector('.theme-toggle').setAttribute('aria-label', `切换${theme === 'dark' ? '浅色' : '深色'}模式`);
});
const blogMenu = document.querySelector('#blog-menu');
const menuToggle = document.querySelector('#menu-toggle');
menuToggle?.addEventListener('click', () => {
  if (blogMenu.open) blogMenu.close();
  else { blogMenu.showModal(); menuToggle.setAttribute('aria-expanded', 'true'); }
});
document.querySelector('.menu-close')?.addEventListener('click', () => blogMenu.close());
blogMenu?.addEventListener('close', () => menuToggle.setAttribute('aria-expanded', 'false'));
blogMenu?.addEventListener('click', event => {
  if (event.target !== blogMenu) return;
  const rect = blogMenu.getBoundingClientRect();
  if (event.clientX > rect.right || event.clientX < rect.left || event.clientY < rect.top || event.clientY > rect.bottom) blogMenu.close();
});
blogMenu?.querySelectorAll('a[href]').forEach(link => link.addEventListener('click', () => blogMenu.close()));
const topButton = document.querySelector('.back-to-top');
function updateScrollState() {
  document.body.classList.toggle('page-scrolled', window.scrollY > 70);
  topButton.hidden = window.scrollY < 200;
}
window.addEventListener('scroll', updateScrollState, { passive: true });
updateScrollState();
topButton?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }));

const dialog = document.querySelector('#search-dialog');
const input = document.querySelector('#search-input');
const results = document.querySelector('#search-results');
let searchIndex; let indexPromise; let searchNumber = 0;
function placeholder(text) {
  const p = document.createElement('p'); p.className = 'search-placeholder'; p.textContent = text; results.replaceChildren(p);
}
async function loadIndex() {
  if (searchIndex) return searchIndex;
  if (!indexPromise) indexPromise = fetch(`${base}search-index.json`).then(response => {
    if (!response.ok) throw new Error('搜索索引暂时无法读取。'); return response.json();
  }).then(data => { searchIndex = data; return data; }).catch(error => { indexPromise = undefined; throw error; });
  return indexPromise;
}
function openSearch() {
  if (blogMenu?.open) blogMenu.close();
  if (!dialog.open) dialog.showModal();
  input.focus(); loadIndex().catch(() => {});
}
document.querySelectorAll('.search-toggle').forEach(button => button.addEventListener('click', openSearch));
document.querySelector('.search-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); if (dialog.open) dialog.close(); else openSearch(); }
});
input.addEventListener('input', async () => {
  const version = ++searchNumber; const query = input.value.trim().toLocaleLowerCase();
  if (!query) return placeholder('输入关键词，找到那些值得回看的记录。');
  placeholder('正在寻找相关记录…');
  try {
    const posts = await loadIndex(); if (version !== searchNumber) return;
    const terms = query.split(/\s+/).filter(Boolean);
    const matches = posts.map(post => ({ post, score: terms.reduce((total, term) => total + (post.title.toLowerCase().includes(term) ? 8 : 0) + (post.tags.join(' ').toLowerCase().includes(term) ? 4 : 0) + (post.text.toLowerCase().includes(term) ? 1 : 0), 0) })).filter(({ post }) => terms.every(term => `${post.title} ${post.category} ${post.tags.join(' ')} ${post.text}`.toLowerCase().includes(term))).sort((a, b) => b.score - a.score).slice(0, 15);
    if (!matches.length) return placeholder(`没有找到与「${input.value.trim()}」相关的文章，换个关键词试试。`);
    const fragment = document.createDocumentFragment();
    for (const { post } of matches) {
      const a = document.createElement('a'); a.className = 'search-result'; a.href = `${base}posts/${post.slug}/`;
      const h3 = document.createElement('h3'); h3.textContent = post.title;
      const p = document.createElement('p'); p.textContent = post.excerpt;
      const meta = document.createElement('div'); meta.className = 'result-meta'; meta.textContent = `${post.category} · ${post.date} · ${post.minutes} 分钟阅读`;
      a.append(h3, p, meta); fragment.append(a);
    }
    results.replaceChildren(fragment);
  } catch { if (version === searchNumber) placeholder('搜索暂时不可用，请刷新页面重试。'); }
});
dialog.addEventListener('keydown', event => {
  if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
  const links = [...results.querySelectorAll('a')]; if (!links.length) return;
  event.preventDefault(); const index = links.indexOf(document.activeElement);
  links[(index + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
});
