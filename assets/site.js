// Ortaq: Lenis, GSAP reveal/parallax, video. CDN alınmasa da məzmun görünür.
window.site = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gs = !!(window.gsap && window.ScrollTrigger);
  if (gs) { gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true }); }
  // Toxunuşda native scroll qalır, Lenis yalnız təkəri hamarlayır
  if (window.Lenis && !reduced) {
    const lenis = new Lenis({ lerp: 0.1, anchors: true });
    if (gs) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
    else { const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }
  // Video: yaxınlaşanda 720p yüklənir, ekrandan çıxanda dayanır; poster həmişə görünür
  if (!reduced && !navigator.connection?.saveData) {
    const io = new IntersectionObserver((list) => list.forEach(({ target: v, isIntersecting }) => {
      if (!isIntersecting) return v.pause();
      if (!v.src) v.src = `https://assets.mixkit.co/videos/${v.dataset.mixkit}/${v.dataset.mixkit}-720.mp4`;
      v.play().catch(() => {});
    }), { rootMargin: '60% 0px' });
    document.querySelectorAll('video[data-mixkit]').forEach((v) => io.observe(v));
  }
  if (gs && !reduced) {
    gsap.utils.toArray('[data-par]').forEach((el) => gsap.fromTo(el, { yPercent: 0, scale: 1.04 }, {
      yPercent: 10, scale: 1.12, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top top', end: 'bottom top', scrub: true } }));
    gsap.utils.toArray('[data-open]').forEach((el) => gsap.fromTo(el, { clipPath: 'inset(8% 7% 8% 7% round 28px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 30%', scrub: 0.4 } }));
  }
  // Qalan şəkillər ilk ekrandan sonra yüklənir ki, keçid zamanı boş kadr görünməsin
  addEventListener('load', () => document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }));
  return { reduced, gs };
})();
