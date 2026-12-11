/* Hero name: letters hop away from the pointer. Uses the individual `translate` and
   `rotate` properties so it never fights the load-in stamp animation (which uses `transform`). */
(function () {
  const P = window.Portfolio;
  const { $, $$, reduce, finePointer } = P.utils;

  P.hero = {
    init() {
      if (reduce || !finePointer) return;
      const hero = $('.hero');
      const letters = $$('.name .row span');
      let px = 0, py = 0, pending = false, active = false;

      const paint = () => {
        pending = false;
        letters.forEach((el) => {
          const r = el.getBoundingClientRect();
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy), reach = 190;
          const s = active && d < reach ? 1 - d / reach : 0;
          el.style.setProperty('--ty', (-s * 16).toFixed(1) + 'px');
          el.style.setProperty('--rot', ((dx > 0 ? -1 : 1) * s * 9).toFixed(1) + 'deg');
        });
      };
      const queue = () => { if (!pending) { pending = true; requestAnimationFrame(paint); } };

      hero.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; active = true; queue(); });
      hero.addEventListener('pointerleave', () => { active = false; queue(); });
    }
  };
})();
