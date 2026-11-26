import { showToast } from './global.js';
document.querySelectorAll('.article-prose pre').forEach(pre => {
  const code = pre.querySelector('code'); if (!code) return;
  const button = document.createElement('button'); button.className = 'copy-code'; button.textContent = '复制'; button.setAttribute('aria-label', '复制代码');
  button.addEventListener('click', async () => { try { await navigator.clipboard.writeText(code.textContent); button.textContent = '已复制'; setTimeout(() => { button.textContent = '复制'; }, 2000); } catch { showToast('复制失败，请选择代码手动复制。'); } }); pre.append(button);
});
document.querySelector('#copy-article-link')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href.split('#')[0]); showToast('文章链接已复制'); } catch { showToast('复制失败，请从地址栏复制链接。'); } });
const progress = document.querySelector('.reading-progress');
const article = document.querySelector('.article-prose');
function updateProgress() {
  if (!article || !progress) return;
  const top = article.getBoundingClientRect().top + window.scrollY;
  const range = article.offsetHeight - window.innerHeight + 160;
  const percent = Math.max(0, Math.min(100, ((window.scrollY - top + 100) / Math.max(1, range)) * 100));
  progress.style.width = `${percent}%`;
}
window.addEventListener('scroll', updateProgress, { passive: true });
window.addEventListener('resize', updateProgress); updateProgress();
const tocLinks = [...document.querySelectorAll('.toc-links a')];
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) tocLinks.forEach(link => link.classList.toggle('active', decodeURIComponent(link.hash.slice(1)) === entry.target.id));
  }, { rootMargin: '-100px 0px -65% 0px' });
  document.querySelectorAll('.article-prose h2,.article-prose h3').forEach(heading => observer.observe(heading));
}
