/* Smooth scrolling (Lenis when it loads, native otherwise) and a scroll-velocity reading
   that other effects can use. */
(function () {
  const P = window.Portfolio;
  const { $, reduce } = P.utils;

  let lenis = null;

  P.scroll = {
    velocity: 0,   // px per second, smoothed. Positive = scrolling down.

    init() {
      if (window.Lenis && !reduce) lenis = new Lenis({ lerp: 0.09, smoothWheel: true });

      let lastY = scrollY, lastT = performance.now();
      const loop = (t) => {
        if (lenis) lenis.raf(t);
        const dt = Math.max((t - lastT) / 1000, 0.001);
        this.velocity += ((scrollY - lastY) / dt - this.velocity) * 0.15;
        lastY = scrollY; lastT = t;
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);

      document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href^="#"]');
        if (!a || a.getAttribute('href').length < 2) return;
        e.preventDefault();
        this.to(a.getAttribute('href'));
        P.bus.emit('navigate');
      });
    },

    to(target) {
      const el = typeof target === 'string' ? $(target) : target;
      if (!el) return;
      const y = el.id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY - 84;
      if (lenis) lenis.scrollTo(y, { duration: 1.1 });
      else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    },

    stop() { if (lenis) lenis.stop(); },
    start() { if (lenis) lenis.start(); }
  };
})();
