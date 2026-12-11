/* Theme switching. The saved theme is applied by a tiny inline script in <head>
   so the page never flashes the wrong colors. */
(function () {
  const P = window.Portfolio;
  const { local } = P.utils;
  const KEY = 'pf-theme';

  P.theme = {
    get() { return document.documentElement.getAttribute('data-theme') || 'lilac'; },

    set(id, { silent = false } = {}) {
      const t = P.config.themes.find((x) => x.id === id);
      if (!t) return false;
      document.documentElement.setAttribute('data-theme', t.id);
      local.set(KEY, t.id);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', t.color);
      P.bus.emit('theme', t.id);
      if (!silent) P.toast('Theme: ' + t.label);
      return true;
    },

    init() {
      const saved = local.get(KEY);
      if (saved && P.config.themes.some((x) => x.id === saved)) this.set(saved, { silent: true });
      else document.documentElement.removeAttribute('data-theme');
    }
  };
})();
