// İmza keçidləri: (1) kataloq şəkli məhsula davam edir, (2) scroll ilə açılma: mebeldə pərdə, ətirdə işıq
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const perfume = window.SHOP?.key === 'nv';
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k)); sessionStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
  const idOf = (a) => new URL(a.href, location.href).searchParams.get('id');

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="product.html?id="]');
    const img = a?.closest('.item')?.querySelector('.pic img');
    if (!img) return;
    const r = img.getBoundingClientRect();
    store('hero', { id: idOf(a), src: img.currentSrc || img.src, r: [r.left, r.top, r.width, r.height] });
    document.querySelectorAll('.pic img').forEach((i) => { i.style.viewTransitionName = ''; });
    const stage = document.querySelector('.stage2');
    if (stage) stage.style.viewTransitionName = 'none';
    img.style.viewTransitionName = 'hero';
  }, true);

  const stage = document.querySelector('.stage2'), hero = store('hero');
  const here = new URLSearchParams(location.search).get('id');
  if (stage && hero && hero.id === here) {
    // eyni (artıq keşdə olan) şəkil dərhal görünür: boş kadr olmur
    stage.style.backgroundImage = `url("${hero.src}")`;
    if (!perfume) stage.style.backgroundImage = '';
    const big = stage.querySelector('img');
    if (big && !perfume) big.src = hero.src;
    // Ehtiyat (FLIP): səhifələrarası View Transitions olmayan brauzerlər (köhnə iOS Safari, Firefox)
    if (!('onpagereveal' in window) && !reduced && document.referrer.startsWith(location.origin)) {
      const [x, y, wd, ht] = hero.r, to = stage.getBoundingClientRect();
      stage.style.transformOrigin = '0 0';
      stage.animate([{ transform: `translate(${x - to.left}px,${y - to.top}px) scale(${wd / to.width},${ht / to.height})` }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
  }
  // geri qayıdanda şəkil kataloqdakı yerinə dönür
  addEventListener('pagereveal', (e) => {
    const h = store('hero');
    if (!e.viewTransition || stage || !h) return;
    const img = document.querySelector(`.item .pic[href="product.html?id=${h.id}"] img`);
    if (img) { img.style.viewTransitionName = 'hero'; e.viewTransition.finished.finally(() => { img.style.viewTransitionName = ''; }); }
  });

  if (reduced || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((list) => list.forEach(async ({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    io.unobserve(target);
    const img = target.querySelector(':scope>img');
    if (img) { img.loading = 'eager'; try { await img.decode(); } catch { /* göstər */ } }
    target.classList.add('in');
  }), { rootMargin: '0px 0px -12% 0px' });
  const sel = perfume ? '.band, .shot, .notes button' : '.frame, .track .ph, .band';
  document.querySelectorAll(sel).forEach((el) => { el.classList.add(perfume ? 'light-in' : 'curtain-in'); io.observe(el); });
})();
