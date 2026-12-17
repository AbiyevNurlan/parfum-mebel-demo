(() => {
  // "Otağı al": nöqtəyə toxunanda məhsul kartı
  const sheet = document.querySelector('.sheet');
  let current = null;
  const close = (focus) => {
    sheet.classList.remove('on');
    current?.setAttribute('aria-expanded', 'false');
    if (focus) current?.focus();
    current = null;
  };
  document.querySelectorAll('.spot').forEach((b) => {
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => {
      if (current === b) return close();
      close();
      current = b; b.setAttribute('aria-expanded', 'true');
      sheet.querySelector('h3').textContent = b.dataset.name;
      sheet.querySelector('p').textContent = b.dataset.note;
      sheet.querySelector('strong').textContent = b.dataset.price;
      sheet.classList.add('on');
    });
  });
  sheet.querySelector('.x').onclick = () => close(true);
  addEventListener('keydown', (e) => e.key === 'Escape' && close(true));
  addEventListener('scroll', () => {
    if (!current) return;
    const r = current.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) close();
  }, { passive: true });

  // Üfüqi qalereya: şaquli scroll ilə sürüşür
  const hz = document.querySelector('.hz'), track = hz.querySelector('.track');
  if (window.site.gs && !window.site.reduced) {
    hz.classList.add('js');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const size = () => { hz.style.height = `${dist() + innerHeight}px`; };
    size(); ScrollTrigger.addEventListener('refreshInit', size);
    gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: hz, start: 'top top', end: 'bottom bottom', scrub: 0.4, invalidateOnRefresh: true } });
    ScrollTrigger.refresh();
  }
})();
