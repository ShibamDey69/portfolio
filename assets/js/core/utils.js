/* Tiny helpers shared by every feature: DOM shortcuts, storage, event bus, motion prefs. */
(function () {
  const P = (window.Portfolio = window.Portfolio || {});

  const store = (area) => ({
    get(k) { try { return window[area].getItem(k); } catch { return null; } },
    set(k, v) { try { window[area].setItem(k, v); } catch { /* private mode etc. */ } }
  });

  const bus = new EventTarget();

  P.utils = {
    $: (s, r = document) => r.querySelector(s),
    $$: (s, r = document) => [...r.querySelectorAll(s)],
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
    lerp: (a, b, t) => a + (b - a) * t,
    rand: (a, b) => a + Math.random() * (b - a),
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    finePointer: matchMedia('(pointer: fine)').matches,
    local: store('localStorage'),
    session: store('sessionStorage'),

    /* run cb(isVisible) whenever el enters or leaves the viewport */
    whenVisible(el, cb, opts = { threshold: 0.15 }) {
      if (!el || !('IntersectionObserver' in window)) { cb(true); return () => {}; }
      const io = new IntersectionObserver(([e]) => cb(e.isIntersecting), opts);
      io.observe(el);
      return () => io.disconnect();
    }
  };

  P.bus = {
    on: (name, fn) => bus.addEventListener(name, (e) => fn(e.detail)),
    emit: (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }))
  };
})();
