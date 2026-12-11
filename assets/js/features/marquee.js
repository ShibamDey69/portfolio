/* Tech strip that runs on its own and speeds up (or reverses) with your scroll. */
(function () {
  const P = window.Portfolio;
  const { $, clamp, reduce, whenVisible } = P.utils;

  P.marquee = {
    init() {
      const track = $('.strip-track');
      if (!track || reduce) return;

      let x = 0, width = 0, dir = -1, boost = 0, running = false, last = 0;
      const measure = () => { width = track.firstElementChild.getBoundingClientRect().width; };
      measure();
      addEventListener('resize', measure);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

      const loop = (now) => {
        if (!running) return;
        requestAnimationFrame(loop);
        const dt = Math.min((now - last) / 1000, 0.05); last = now;
        const v = P.scroll.velocity;
        if (Math.abs(v) > 60) dir = v > 0 ? -1 : 1;
        boost += (clamp(Math.abs(v) * 0.5, 0, 1400) - boost) * 0.08;
        x += dir * (70 + boost) * dt;
        if (width) { if (x <= -width) x += width; if (x > 0) x -= width; }
        track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      };

      whenVisible(track.parentElement, (v) => {
        running = v;
        if (v) { last = performance.now(); requestAnimationFrame(loop); }
      }, { threshold: 0 });
    }
  };
})();
