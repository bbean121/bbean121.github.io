const list = document.querySelector('#post-list');
const cards = [...document.querySelectorAll('[data-post-card]')];
const tabs = [...document.querySelectorAll('[data-category-filter]')];
const sort = document.querySelector('#post-sort');
const pagination = document.querySelector('#pagination');
const tagButton = document.querySelector('#clear-tag');
const pageSize = 10;
function render() {
  const params = new URLSearchParams(location.search);
  const category = params.get('category') || ''; const tag = params.get('tag') || '';
  document.body.classList.toggle('has-feed-filter', Boolean(category || tag));
  const order = params.get('sort') || 'newest'; sort.value = order === 'oldest' ? order : 'newest';
  const filtered = cards.filter(card => (!category || card.dataset.category === category) && (!tag || JSON.parse(card.dataset.tags).includes(tag))).sort((a, b) => Number(b.dataset.pinned === 'true') - Number(a.dataset.pinned === 'true') || (order === 'oldest' ? 1 : -1) * a.dataset.date.localeCompare(b.dataset.date) || Number(a.dataset.index) - Number(b.dataset.index));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(pages, Math.max(1, Number.parseInt(params.get('page') || '1', 10) || 1));
  cards.forEach(card => { card.hidden = true; });
  filtered.forEach((card, i) => { list.append(card); card.hidden = i < (page - 1) * pageSize || i >= page * pageSize; });
  tabs.forEach(tab => { const active = tab.dataset.categoryFilter === category; tab.classList.toggle('active', active); tab.setAttribute('aria-pressed', String(active)); });
  tagButton.hidden = !tag; tagButton.textContent = `# ${tag} ×`; tagButton.setAttribute('aria-label', `清除 ${tag} 标签筛选`);
  document.querySelector('#feed-title').textContent = tag ? `标签：${tag}` : category || '最新文章';
  document.querySelector('#post-count').textContent = `共 ${filtered.length} 篇`;
  document.querySelector('#feed-empty').hidden = filtered.length !== 0;
  pagination.replaceChildren();
  if (pages > 1) {
    const addButton = (label, n, disabled, active = false) => {
      const button = document.createElement('button'); button.textContent = label; button.disabled = disabled;
      button.classList.toggle('active', active); button.setAttribute('aria-label', typeof label === 'number' ? `第 ${n} 页` : label);
      if (active) button.setAttribute('aria-current', 'page');
      button.addEventListener('click', () => { change({ page: n }); document.querySelector('.article-section').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); });
      pagination.append(button);
    };
    addButton('上一页', page - 1, page === 1);
    for (let i = 1; i <= pages; i++) addButton(i, i, false, i === page);
    addButton('下一页', page + 1, page === pages);
  }
}
function change(values) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(values)) if (!value || value === 1 || (key === 'sort' && value === 'newest')) url.searchParams.delete(key); else url.searchParams.set(key, String(value));
  history.pushState({}, '', url); render();
}
tabs.forEach(tab => tab.addEventListener('click', () => change({ category: tab.dataset.categoryFilter, tag: '', page: 1 })));
tagButton.addEventListener('click', () => change({ tag: '', page: 1 }));
sort.addEventListener('change', () => change({ sort: sort.value, page: 1 }));
document.querySelector('#reset-filter').addEventListener('click', () => change({ category: '', tag: '', page: 1 }));
window.addEventListener('popstate', render);
render();
