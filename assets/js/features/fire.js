/* Flames along the top of the footer. They light up as you reach the bottom of the page
   and lean toward your pointer. Same fire routine as the anif "fire" channel. */
(function () {
  const P = window.Portfolio;
  const { $, clamp, rand, reduce, whenVisible } = P.utils;

  const MAX = 36, ROWS = 18, CELL = 7;
  const STOPS = [[255, 111, 181], [255, 154, 74], [255, 225, 77], [255, 255, 255]];
  const lut = Array.from({ length: MAX + 1 }, (_, n) => {
    if (n < 4) return [0, 0, 0, 0];
    const x = clamp((n - 4) / (MAX - 4), 0, 0.999) * (STOPS.length - 1), i = Math.floor(x), f = x - i;
    const a = STOPS[i], b = STOPS[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, 255];
  });

  P.fire = {
    init() {
      const cv = $('#fireCanvas'), foot = $('#footer');
      if (!cv || !foot) return;
      if (reduce) { cv.remove(); return; }

      const ctx = cv.getContext('2d');
      let w = 0, heat, img, ignite = 0, target = 0, running = false, pcol = -99, last = 0;

      const size = () => {
        w = Math.max(30, Math.round(innerWidth / CELL));
        cv.width = w; cv.height = ROWS;
        heat = new Uint8Array(w * ROWS); img = ctx.createImageData(w, ROWS);
      };
      size();
      let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(size, 150); });

      const step = () => {
        const b = (ROWS - 1) * w;
        for (let x = 0; x < w; x++) {
          const near = Math.abs(x - pcol) < 7;
          heat[b + x] = Math.floor(MAX * (near ? 1 : ignite * rand(0.55, 1)));
        }
        for (let y = 1; y < ROWS; y++) for (let x = 0; x < w; x++) {
          const src = y * w + x, r = (Math.random() * 3) | 0;
          const dst = clamp(src - r + 1, w, w * ROWS - 1);
          heat[dst - w] = Math.max(0, heat[src] - 1 - r);
        }
        const d = img.data;
        let any = false;
        for (let i = 0; i < heat.length; i++) {
          const c = lut[heat[i]]; any = any || heat[i] > 0;
          d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = c[3];
        }
        ctx.putImageData(img, 0, 0);
        return any;
      };

      const loop = (now) => {
        if (!running) return;
        requestAnimationFrame(loop);
        if (now - last < 50) return;
        last = now;
        ignite += (target - ignite) * 0.08;
        const any = step();
        if (!any && target === 0) { running = false; ctx.clearRect(0, 0, w, ROWS); }
      };
      const start = () => { if (!running) { running = true; requestAnimationFrame(loop); } };

      whenVisible(foot, (v) => { target = v ? 1 : 0; if (v) start(); }, { threshold: 0, rootMargin: '0px 0px 220px 0px' });

      addEventListener('pointermove', (e) => {
        if (!running) return;
        const r = cv.getBoundingClientRect();
        pcol = e.clientY > r.top - 50 && e.clientY < r.bottom + 500 ? Math.floor(e.clientX / innerWidth * w) : -99;
      }, { passive: true });
    }
  };
})();
