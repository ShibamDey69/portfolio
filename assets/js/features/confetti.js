/* Square confetti with a black border, because of course. Also wired to the Konami code. */
(function () {
  const P = window.Portfolio;
  const { rand, reduce } = P.utils;

  const COLORS = ['#FF6FB5', '#FFE14D', '#5B8CFF', '#5EEAA6', '#FF9A4A', '#FFFFFF'];
  let cv, ctx, parts = [], running = false, dpr = 1;

  const ensure = () => {
    if (cv) return;
    cv = document.createElement('canvas');
    cv.className = 'confetti'; cv.setAttribute('aria-hidden', 'true');
    document.body.append(cv);
    ctx = cv.getContext('2d');
    const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
    size(); addEventListener('resize', size);
  };

  const loop = (now, last) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    ctx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 40);
    for (const p of parts) {
      p.vy += 1100 * dt; p.vx *= 0.992; p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt; p.life -= dt;
      ctx.save();
      ctx.translate(p.x * dpr, p.y * dpr); ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.c; ctx.strokeStyle = '#000'; ctx.lineWidth = 2 * dpr;
      const s = p.s * dpr;
      ctx.fillRect(-s / 2, -s / 2, s, s); ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.restore();
    }
    if (parts.length) requestAnimationFrame((t) => loop(t, now));
    else { running = false; ctx.clearRect(0, 0, cv.width, cv.height); }
  };

  P.confetti = {
    burst(x = innerWidth / 2, y = innerHeight / 2, count = 70) {
      if (reduce) return;
      ensure();
      for (let i = 0; i < count; i++) {
        const a = rand(-Math.PI, 0), v = rand(280, 820);
        parts.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rand(8, 15),
          rot: rand(0, 6), vr: rand(-9, 9), c: COLORS[(Math.random() * COLORS.length) | 0], life: rand(1.6, 2.6)
        });
      }
      if (!running) { running = true; requestAnimationFrame((t) => loop(t, t)); }
    },

    burstFrom(el, count) {
      const r = el.getBoundingClientRect();
      this.burst(r.left + r.width / 2, r.top + r.height / 2, count);
    },

    initKonami() {
      const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
      let i = 0;
      addEventListener('keydown', (e) => {
        if (e.target.matches && e.target.matches('input,textarea')) { i = 0; return; }
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        i = k === seq[i] ? i + 1 : (k === seq[0] ? 1 : 0);
        if (i === seq.length) {
          i = 0;
          [0.25, 0.5, 0.75].forEach((f, n) => setTimeout(() => this.burst(innerWidth * f, innerHeight * 0.7, 80), n * 160));
          P.toast('Cheat code accepted');
          if (P.neko) P.neko.say('mrrp!');
        }
      });
    }
  };
})();
