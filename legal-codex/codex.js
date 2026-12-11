(() => {
  const laws = window.GENYUU_CODEX || [];
  const library = document.getElementById('statute-library');
  const search = document.getElementById('search');
  const count = document.getElementById('result-count');
  const empty = document.getElementById('empty-state');
  const buttons = [...document.querySelectorAll('.filter')];
  const totalArticles = laws.reduce((sum, law) => sum + law.articles.length, 0);
  const current = {category:'all',query:''};
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ordinal = (n) => { const d = ['零','一','二','三','四','五','六','七','八','九']; if (n < 10) return d[n]; if (n < 20) return '十' + (n % 10 ? d[n % 10] : ''); if (n < 100) return d[Math.floor(n / 10)] + '十' + (n % 10 ? d[n % 10] : ''); return String(n); };
  function draw() {
    if (!library) return;
    const visible = laws.filter((law) => {
      const categoryMatch = current.category === 'all' || law.category === current.category;
      const haystack = [law.title,law.category,law.summary,...law.articles.flatMap((article) => [article.title,article.text])].join(' ').toLocaleLowerCase();
      return categoryMatch && (!current.query || haystack.includes(current.query));
    });
    library.innerHTML = visible.map((law) => {
      const lawId = `law-${String(law.number).padStart(2,'0')}`;
      const articles = law.articles.map((article,index) => `<article class="article"><h4>第${ordinal(index+1)}条 · ${escapeHtml(article.title)}</h4><p>${escapeHtml(article.text)}</p></article>`).join('');
      return `<details class="statute" id="${lawId}" data-category="${escapeHtml(law.category)}"><summary><span class="law-number">${String(law.number).padStart(2,'0')}</span><span><strong class="statute-title">${escapeHtml(law.title)}</strong><small class="statute-summary">${escapeHtml(law.summary)}</small></span><span class="law-category">${escapeHtml(law.category)}</span></summary><div class="article-list">${articles}</div></details>`;
    }).join('');
    if (current.query) library.querySelectorAll('details').forEach((el) => { el.open = true; });
    if (count) count.textContent = `显示 ${visible.length} 部法律、${visible.reduce((sum, law) => sum + law.articles.length, 0)} 条 · 全典共 ${laws.length} 部、${totalArticles} 条`;
    if (empty) empty.hidden = visible.length > 0;
  }
  buttons.forEach((button) => button.addEventListener('click', () => {
    current.category = button.dataset.category || 'all';
    buttons.forEach((item) => item.classList.toggle('active', item === button));
    draw();
  }));
  search?.addEventListener('input', () => { current.query = search.value.trim().toLocaleLowerCase(); draw(); });
  document.getElementById('open-all')?.addEventListener('click', () => library.querySelectorAll('details').forEach((item) => { item.open = true; }));
  document.getElementById('close-all')?.addEventListener('click', () => library.querySelectorAll('details').forEach((item) => { item.open = false; }));
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('codex-nav');
  navToggle?.addEventListener('click', () => {
    const open = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', String(!open));
    nav?.classList.toggle('open', !open);
  });
  nav?.addEventListener('click', (event) => {
    if (event.target.closest('a')) { navToggle?.setAttribute('aria-expanded','false'); nav.classList.remove('open'); }
  });
  const visibleCount = document.getElementById('statute-count');
  if (visibleCount) visibleCount.textContent = String(laws.length);
  draw();
})();
