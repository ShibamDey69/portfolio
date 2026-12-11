/* A pixel cat that chases your pointer, naps when you stop, and says the odd thing.
   The sprite is built from a few shapes in code, then outlined automatically. */
(function () {
  const P = window.Portfolio;
  const { $, clamp, reduce, finePointer, local } = P.utils;

  const W = 24, H = 16, SCALE = 3;
  const PAL = { 1: [255, 154, 74], 2: [255, 233, 201], 3: [255, 111, 181], 4: [0, 0, 0], 5: [226, 122, 40] };

  /* ---------- sprite ---------- */
  const grid = () => new Uint8Array(W * H);
  const dot = (g, x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y * W + x] = c; };
  const rect = (g, x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) dot(g, x, y, c); };

  const outline = (g) => {
    const o = g.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (g[y * W + x]) continue;
      const touches = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
        const xx = x + dx, yy = y + dy;
        return xx >= 0 && xx < W && yy >= 0 && yy < H && g[yy * W + xx] && g[yy * W + xx] !== 4;
      });
      if (touches) o[y * W + x] = 4;
    }
    return o;
  };

  const stand = (mode, f) => {
    const g = grid();
    const tail = f ? [[3, 7], [3, 6], [2, 5], [3, 4], [3, 3]] : [[3, 7], [2, 6], [2, 5], [2, 4], [2, 3]];
    tail.forEach(([x, y]) => dot(g, x, y, 1));
    dot(g, tail[4][0], tail[4][1], 5);

    const legs = mode === 'idle' ? [[5, 0], [9, 0], [13, 0], [16, 0]]
      : f ? [[4, 1], [10, 0], [12, 0], [17, 1]] : [[6, 0], [8, 1], [14, 1], [15, 0]];
    legs.forEach(([x, lift]) => { rect(g, x, 12 + lift, x + 1, 13, 1); dot(g, x, 13, 2); dot(g, x + 1, 13, 2); });

    rect(g, 4, 6, 16, 11, 1); dot(g, 4, 6, 0); dot(g, 4, 11, 0);
    rect(g, 6, 11, 15, 11, 2);
    [7, 10, 13].forEach((x) => { dot(g, x, 6, 5); dot(g, x, 7, 5); });

    rect(g, 15, 3, 21, 9, 1);
    [[15, 2], [16, 2], [15, 1], [20, 2], [21, 2], [21, 1]].forEach(([x, y]) => dot(g, x, y, 1));
    dot(g, 16, 2, 3); dot(g, 20, 2, 3);
    rect(g, 19, 7, 21, 8, 2); dot(g, 21, 7, 3);
    dot(g, 19, 5, 4);
    return outline(g);
  };

  const sleeping = (f) => {
    const g = grid();
    rect(g, 3, 9, 17, 13, 1); [[3, 9], [17, 9], [3, 13]].forEach(([x, y]) => dot(g, x, y, 0));
    rect(g, 5, 13, 15, 13, 2);
    [6, 9, 12].forEach((x) => { dot(g, x, 9, 5); dot(g, x, 10, 5); });
    if (f) rect(g, 5, 8, 14, 8, 1);
    rect(g, 15, 8, 21, 13, 1);
    [[15, 7], [16, 7], [15, 6], [20, 7], [21, 7], [21, 6]].forEach(([x, y]) => dot(g, x, y, 1));
    dot(g, 16, 7, 3); dot(g, 20, 7, 3);
    dot(g, 19, 10, 4); dot(g, 20, 10, 4);
    dot(g, 21, 11, 3);
    rect(g, 18, 12, 21, 13, 2);
    dot(g, 2, 13, 1); dot(g, 2, 12, 1); dot(g, 2, 11, 1); dot(g, 2, 11, 5);
    return outline(g);
  };

  const FRAMES = {
    idle:  [stand('idle', 0), stand('idle', 1)],
    run:   [stand('run', 0), stand('run', 1)],
    sleep: [sleeping(0), sleeping(1)]
  };

  /* ---------- companion ---------- */
  let root, cv, ctx, img, bubble, on = false, raf = 0, last = 0;
  const st = { x: 24, y: 400, px: null, py: null, pose: 'idle', frame: 0, ft: 0, idle: 0, asleep: false, facing: 1, said: false };
  let bubbleTimer;

  const paint = () => {
    const g = FRAMES[st.pose][st.frame % 2];
    const d = img.data;
    for (let i = 0; i < W * H; i++) {
      const c = PAL[g[i]];
      if (c) { d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; } else d[i * 4 + 3] = 0;
    }
    ctx.putImageData(img, 0, 0);
  };

  const say = (text, ms = 1500) => {
    if (!bubble) return;
    bubble.textContent = text; bubble.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms);
  };

  const setPose = (pose) => { if (st.pose !== pose) { st.pose = pose; st.frame = 0; st.ft = 0; paint(); } };

  const loop = (now) => {
    if (!on) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05); last = now;

    let moving = false;
    if (st.px !== null) {
      const tx = st.px - 36 - 44 * st.facing, ty = st.py - 24 + 26;
      const dx = tx - st.x, dy = ty - st.y, dist = Math.hypot(dx, dy);
      if (dist > 26) {
        moving = true;
        const speed = clamp(dist * 4.2, 110, 620), step = Math.min(dist - 20, speed * dt);
        st.x += dx / dist * step; st.y += dy / dist * step;
        if (Math.abs(dx) > 6) { st.facing = dx > 0 ? 1 : -1; cv.classList.toggle('flip', st.facing < 0); }
      }
    }
    st.x = clamp(st.x, 0, innerWidth - 72); st.y = clamp(st.y, 0, innerHeight - 48);

    if (moving) {
      if (st.asleep) { st.asleep = false; root.classList.remove('asleep'); say('!', 900); }
      st.idle = 0; st.said = false; setPose('run');
    } else {
      st.idle += dt;
      if (st.asleep) setPose('sleep');
      else if (st.idle > 7) { st.asleep = true; root.classList.add('asleep'); setPose('sleep'); }
      else {
        setPose('idle');
        if (st.idle > 3 && !st.said && st.px !== null) { st.said = true; say(Math.random() < 0.5 ? 'meow' : 'mrrp'); }
      }
    }

    st.ft += dt;
    const every = st.pose === 'run' ? 0.11 : st.pose === 'sleep' ? 0.9 : 0.45;
    if (st.ft > every) { st.ft = 0; st.frame++; paint(); }

    root.style.transform = `translate3d(${st.x.toFixed(1)}px,${st.y.toFixed(1)}px,0)`;
  };

  const build = () => {
    root = document.createElement('div');
    root.className = 'neko'; root.setAttribute('aria-hidden', 'true');
    cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    ctx = cv.getContext('2d'); img = ctx.createImageData(W, H);
    bubble = document.createElement('div'); bubble.className = 'neko-bubble';
    const z = document.createElement('span'); z.className = 'neko-z'; z.textContent = 'z';
    root.append(cv, bubble, z);
    document.body.append(root);
    st.y = innerHeight - 90;
    paint();
    const point = (e) => { st.px = e.clientX; st.py = e.clientY; };
    addEventListener('pointermove', point, { passive: true });
    addEventListener('pointerdown', point, { passive: true });
  };

  P.neko = {
    isOn: () => on,
    say,
    enable() {
      if (!root) build();
      if (on) return;
      on = true; local.set('pf-neko', 'on');
      root.classList.add('on'); last = performance.now();
      raf = requestAnimationFrame(loop);
      setTimeout(() => say('hi', 1200), 350);
      P.bus.emit('neko', true);
    },
    disable() {
      if (!on) return;
      on = false; local.set('pf-neko', 'off');
      cancelAnimationFrame(raf);
      root.classList.remove('on');
      P.bus.emit('neko', false);
    },
    toggle() { on ? this.disable() : this.enable(); },
    init() {
      const saved = local.get('pf-neko');
      this.wanted = saved ? saved === 'on' : finePointer && !reduce;
    },
    start() { if (this.wanted) this.enable(); }   // called once the page is ready
  };
})();
