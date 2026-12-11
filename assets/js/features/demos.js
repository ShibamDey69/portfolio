/* Pixel "videos". Each channel renders one frame at a time into an RGBA buffer,
   the same job anif does for real video frames in a terminal.
   Player runs a channel on a canvas at a fixed frame rate. */
(function () {
  const P = window.Portfolio;
  const { rand, clamp } = P.utils;

  const C = {
    indigo: [30, 26, 77], blue: [91, 140, 255], mint: [94, 234, 166],
    yellow: [255, 225, 77], pink: [255, 111, 181], orange: [255, 154, 74],
    white: [255, 255, 255], ink: [0, 0, 0]
  };

  const ramp = (stops, u) => {
    const x = clamp(u, 0, 0.9999) * (stops.length - 1), i = Math.floor(x), f = x - i;
    const a = stops[i], b = stops[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  };
  const wrapRamp = (stops, u) => ramp(stops, ((u % 1) + 1) % 1);
  const put = (buf, i, c, a = 255) => { buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = a; };

  const makers = {
    plasma(w, h) {
      const stops = [C.indigo, C.blue, C.mint, C.yellow, C.pink, C.indigo];
      return {
        render(t, buf) {
          let i = 0;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const v = Math.sin(x * 0.16 + t) + Math.sin(y * 0.3 - t * 1.2) +
                      Math.sin((x + y) * 0.11 + t * 0.7) +
                      Math.sin(Math.hypot(x - w / 2, (y - h / 2) * 2) * 0.22 - t * 1.4);
            put(buf, i, wrapRamp(stops, (v + 4) / 8 + t * 0.03)); i += 4;
          }
        }
      };
    },

    fire(w, h) {
      const MAX = 36, heat = new Uint8Array(w * h);
      const stops = [C.indigo, C.indigo, C.pink, C.orange, C.yellow, C.white];
      const lut = Array.from({ length: MAX + 1 }, (_, n) => ramp(stops, n / MAX));
      return {
        render(t, buf) {
          for (let x = 0; x < w; x++) heat[(h - 1) * w + x] = MAX;
          const cool = (MAX / h) * 1.5;   // scaled to the canvas height so flames fade out before the top
          for (let y = 1; y < h; y++) for (let x = 0; x < w; x++) {
            const src = y * w + x, r = (Math.random() * 3) | 0;
            const dst = clamp(src - r + 1, w, w * h - 1);
            heat[dst - w] = Math.max(0, heat[src] - Math.floor(Math.random() * cool * 2));
          }
          for (let i = 0; i < w * h; i++) put(buf, i * 4, lut[heat[i]]);
        }
      };
    },

    tunnel(w, h) {
      const ang = new Float32Array(w * h), dist = new Float32Array(w * h), rad = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const dx = x - w / 2 + 0.5, dy = y - h / 2 + 0.5, r = Math.hypot(dx, dy) || 0.001, i = y * w + x;
        ang[i] = Math.atan2(dy, dx) / Math.PI * 8; dist[i] = 26 / r; rad[i] = r;
      }
      return {
        render(t, buf) {
          for (let i = 0; i < w * h; i++) {
            const u = ang[i] + t * 0.5, v = dist[i] + t * 5;
            const chk = (Math.floor(u) + Math.floor(v)) & 1;
            const base = chk ? C.pink : C.yellow;
            const k = clamp(rad[i] / 7, 0.12, 1);
            put(buf, i * 4, [base[0] * k, base[1] * k, base[2] * k]);
          }
        }
      };
    },

    life(w, h) {
      let cells = new Uint8Array(w * h), next = new Uint8Array(w * h);
      const age = new Uint8Array(w * h), trail = new Float32Array(w * h);
      let gen = 0, tick = 0, hist = [];
      const seed = () => { for (let i = 0; i < w * h; i++) { cells[i] = Math.random() < 0.3 ? 1 : 0; age[i] = 0; } gen = 0; hist = []; };
      seed();
      const step = () => {
        let pop = 0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let n = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            if (dx || dy) n += cells[((y + dy + h) % h) * w + ((x + dx + w) % w)];
          }
          const i = y * w + x, alive = cells[i] ? (n === 2 || n === 3) : n === 3;
          next[i] = alive ? 1 : 0;
          age[i] = alive ? Math.min(255, age[i] + 1) : 0;
          pop += next[i];
        }
        [cells, next] = [next, cells];
        gen++; hist.push(pop); if (hist.length > 24) hist.shift();
        const stale = hist.length === 24 && hist.every((p) => p === hist[0] || Math.abs(p - hist[0]) < 2);
        if (gen > 420 || pop < w * h * 0.03 || stale) seed();
      };
      const young = [C.white, C.mint], old = [C.mint, C.blue, C.pink];
      return {
        render(t, buf) {
          if (++tick % 2 === 0) step();
          for (let i = 0; i < w * h; i++) {
            trail[i] = cells[i] ? 1 : trail[i] * 0.72;
            let c;
            if (cells[i]) c = age[i] < 3 ? ramp(young, age[i] / 3) : ramp(old, Math.min(age[i] / 40, 1));
            else c = ramp([C.indigo, [52, 46, 120]], trail[i]);
            put(buf, i * 4, c);
          }
        }
      };
    },

    rain(w, h) {
      const glow = new Float32Array(w * h);
      const head = Array.from({ length: w }, () => rand(-h, 0));
      const speed = Array.from({ length: w }, () => rand(0.35, 1.1));
      return {
        render(t, buf) {
          for (let i = 0; i < glow.length; i++) glow[i] *= 0.86;
          for (let x = 0; x < w; x++) {
            head[x] += speed[x];
            const y = Math.floor(head[x]);
            if (y >= 0 && y < h) glow[y * w + x] = 1;
            if (head[x] > h + rand(0, 14)) { head[x] = rand(-12, 0); speed[x] = rand(0.35, 1.1); }
          }
          for (let i = 0; i < glow.length; i++) {
            const g = glow[i];
            put(buf, i * 4, g > 0.93 ? C.white : ramp([C.indigo, [40, 90, 100], C.mint], g));
          }
        }
      };
    }
  };

  /* Runs a channel on a canvas. The canvas's own width/height are the "video" resolution. */
  class Player {
    constructor(canvas, { fps = 20, channel = 'plasma' } = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = canvas.width; this.h = canvas.height;
      this.img = this.ctx.createImageData(this.w, this.h);
      this.fps = fps; this.t = 0; this.last = 0; this.running = false; this.onTick = null;
      this.setChannel(channel);
    }
    setChannel(name) {
      if (!makers[name]) return false;
      this.channel = name; this.demo = makers[name](this.w, this.h);
      this.t = 0; this.frame();
      return true;
    }
    frame() { this.demo.render(this.t, this.img.data); this.ctx.putImageData(this.img, 0, 0); }
    play() {
      if (this.running) return;
      this.running = true; this.last = 0;
      const loop = (now) => {
        if (!this.running) return;
        requestAnimationFrame(loop);
        if (now - this.last < 1000 / this.fps) return;
        this.last = now; this.t += 1 / this.fps; this.frame();
        if (this.onTick) this.onTick(this.t);
      };
      requestAnimationFrame(loop);
    }
    pause() { this.running = false; }
    destroy() { this.running = false; this.onTick = null; }
  }

  P.demos = { names: Object.keys(makers), Player };
})();
