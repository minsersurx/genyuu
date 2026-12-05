(() => {
  // Legacy English URLs remain readable but resolve to the same shared page URL.
  if (/^\/en(?:\/|$)/.test(window.location.pathname)) {
    const sharedPath = window.location.pathname.replace(/^\/en(?=\/|$)/, '') || '/';
    window.history.replaceState(window.history.state, '', `${sharedPath}${window.location.search}${window.location.hash}`);
    try { window.localStorage.setItem('genyuu-language', 'en'); } catch (_) { /* Storage is optional. */ }
  }
  document.querySelectorAll('a[href^="/en/"]').forEach((link) => {
    link.setAttribute('href', link.getAttribute('href').replace(/^\/en(?=\/)/, ''));
  });
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');

  const currentLanguage = () => (/^en(?:-|$)/i.test(document.documentElement.lang) ? 'en' : 'zh');
  const otherLanguageLabel = (language) => (language === 'en' ? '中文' : 'EN');

  const languageButton = header ? document.createElement('button') : null;
  if (languageButton) {
    languageButton.className = 'language-switch';
    languageButton.type = 'button';
    languageButton.setAttribute('data-language-switch', '');
    const language = currentLanguage();
    languageButton.textContent = otherLanguageLabel(language);
    languageButton.setAttribute('lang', language === 'en' ? 'zh-CN' : 'en');
    languageButton.setAttribute('aria-label', language === 'en' ? '切换到中文' : 'Switch to English');
    const seal = header.querySelector('.header-seal');
    header.insertBefore(languageButton, seal || null);
  }

  const pagePathFor = (language) => {
    let neutralPath = window.location.pathname.replace(/^\/en(?=\/|$)/, '') || '/';
    if (!neutralPath.startsWith('/')) neutralPath = `/${neutralPath}`;
    if (neutralPath === '/') neutralPath = '/index.html';
    else if (neutralPath.endsWith('/')) neutralPath += 'index.html';
    else if (!neutralPath.endsWith('.html')) neutralPath += '.html';
    return language === 'en' ? `/en${neutralPath}` : neutralPath;
  };

  const loadLanguage = async (language, remember = true) => {
    if (!['en', 'zh'].includes(language)) return;
    const button = languageButton;
    if (button) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
    }
    try {
      let response = await fetch(pagePathFor(language), { credentials: 'same-origin', cache: 'no-cache' });
      if (!response.ok) {
        const fallback = language === 'en' ? '/en/404.html' : '/404.html';
        response = await fetch(fallback, { credentials: 'same-origin', cache: 'no-cache' });
      }
      if (!response.ok) throw new Error(`Language page unavailable (${response.status})`);

      const parsed = new DOMParser().parseFromString(await response.text(), 'text/html');
      let base = parsed.head.querySelector('base');
      if (!base) {
        base = parsed.createElement('base');
        parsed.head.prepend(base);
      }
      base.href = `${window.location.origin}/`;

      try {
        if (remember) window.localStorage.setItem('genyuu-language', language);
        window.sessionStorage.setItem('genyuu-switch-scroll', String(window.scrollY));
      } catch (_) { /* Switching still works when browser storage is unavailable. */ }
      const translatedDocument = `<!doctype html>\n${parsed.documentElement.outerHTML}`;
      document.open();
      document.write(translatedDocument);
      document.close();
    } catch (error) {
      console.warn('Unable to switch the page language.', error);
      if (button) {
        button.disabled = false;
        button.removeAttribute('aria-busy');
        button.textContent = otherLanguageLabel(currentLanguage());
      }
    }
  };

  if (languageButton) {
    languageButton.addEventListener('click', () => {
      loadLanguage(currentLanguage() === 'en' ? 'zh' : 'en');
    });
  }

  try {
    const preferredLanguage = window.localStorage.getItem('genyuu-language');
    if (preferredLanguage && preferredLanguage !== currentLanguage()) {
      loadLanguage(preferredLanguage, false);
    }
    const savedScroll = window.sessionStorage.getItem('genyuu-switch-scroll');
    if (savedScroll !== null) {
      window.sessionStorage.removeItem('genyuu-switch-scroll');
      const scrollY = Number(savedScroll);
      if (Number.isFinite(scrollY) && scrollY > 0) {
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => window.scrollTo(0, scrollY)));
      }
    }
  } catch (error) {
    console.warn('Unable to restore the saved language preference.', error);
  }

  const progress = document.createElement('div');
  progress.className = 'reading-progress';
  progress.setAttribute('aria-hidden', 'true');
  const progressFill = document.createElement('span');
  progress.append(progressFill);
  document.body.append(progress);

  const backToTop = document.createElement('button');
  backToTop.className = 'back-to-top';
  backToTop.type = 'button';
  backToTop.setAttribute('aria-label', currentLanguage() === 'en' ? 'Back to top' : '回到页面卷首');
  backToTop.innerHTML = '<i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';
  backToTop.addEventListener('click', () => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  });
  document.body.append(backToTop);

  const updateScrollAids = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const amount = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    progressFill.style.transform = `scaleX(${amount})`;
    backToTop.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.65);
  };

  const updateHeader = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
    updateScrollAids();
  };
  let scrollFrame = 0;
  let revealPassedItems = () => {};
  const scheduleScrollUpdate = () => {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = 0;
      updateHeader();
      revealPassedItems();
    });
  };
  updateHeader();
  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
  window.addEventListener('resize', scheduleScrollUpdate, { passive: true });

  if (toggle && nav) {
    const setMenuOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? (currentLanguage() === 'en' ? 'Close navigation' : '关闭导航') : (currentLanguage() === 'en' ? 'Open navigation' : '打开导航'));
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
      if (!isOpen) nav.querySelector('a')?.focus();
    });
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
      setMenuOpen(false);
    }));
    document.addEventListener('pointerdown', (event) => {
      if (nav.classList.contains('is-open') && header && !header.contains(event.target)) {
        const clickTarget = event.target instanceof Element ? event.target : null;
        const clickedControl = clickTarget?.closest('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
        setMenuOpen(false);
        if (!clickedControl) window.requestAnimationFrame(() => toggle.focus({ preventScroll: true }));
      }
    });
    document.addEventListener('focusin', (event) => {
      if (nav.classList.contains('is-open') && header && !header.contains(event.target)) {
        setMenuOpen(false);
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenuOpen(false);
        toggle.focus();
      }
    });
    if (header) header.classList.add('nav-ready');
    window.addEventListener('resize', () => {
      if (window.innerWidth > 820) setMenuOpen(false);
    }, { passive: true });
  }

  const reveals = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reveals.forEach((item) => item.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          entry.target.classList.remove('will-reveal');
          activeObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '120px 0px' });
    reveals.forEach((item) => {
      if (item.getBoundingClientRect().top >= window.innerHeight) {
        item.classList.add('will-reveal');
        observer.observe(item);
      }
    });
    revealPassedItems = () => {
      reveals.forEach((item) => {
        if (item.classList.contains('will-reveal') && item.getBoundingClientRect().bottom < 0) {
          item.classList.add('is-visible');
          item.classList.remove('will-reveal');
          observer.unobserve(item);
        }
      });
    };
  }
})();
