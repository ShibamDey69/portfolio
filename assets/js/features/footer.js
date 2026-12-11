/* Footer + contact: live Kolkata clock, latest push, theme swatches, neko toggle, copy-email. */
(function () {
  const P = window.Portfolio;
  const { $, $$ } = P.utils;

  P.contact = {
    async copyEmail(fromEl) {
      try {
        await navigator.clipboard.writeText(P.config.email);
        P.toast('Copied ' + P.config.email);
        if (fromEl) P.confetti.burstFrom(fromEl, 34);
      } catch { P.toast('Copy failed. Select the address instead.'); }
    }
  };

  const relative = (iso) => {
    const days = Math.round((new Date(iso) - Date.now()) / 864e5);
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    if (Math.abs(days) < 45) return rtf.format(days, 'day');
    if (Math.abs(days) < 500) return rtf.format(Math.round(days / 30), 'month');
    return rtf.format(Math.round(days / 365), 'year');
  };

  P.footer = {
    init() {
      $('#year').textContent = new Date().getFullYear();

      /* clock */
      const clock = $('#clock'), pill = $('#dayNight');
      const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: P.config.timezone, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
      const hourFmt = new Intl.DateTimeFormat('en-GB', { timeZone: P.config.timezone, hour: '2-digit', hour12: false });
      const tick = () => {
        const now = new Date();
        clock.textContent = fmt.format(now);
        const h = parseInt(hourFmt.format(now), 10);
        const day = h >= 6 && h < 18;
        pill.textContent = day ? 'day' : 'night';
        pill.classList.toggle('night', !day);
      };
      tick(); setInterval(tick, 1000);

      /* theme swatches */
      const wrap = $('#swatches');
      P.config.themes.forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'swatch'; b.dataset.theme = t.id;
        b.style.setProperty('--c', t.color); b.setAttribute('aria-label', t.label + ' theme');
        b.addEventListener('click', () => P.theme.set(t.id));
        wrap.append(b);
      });
      const paintSwatches = () => $$('.swatch', wrap).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === P.theme.get())));
      paintSwatches(); P.bus.on('theme', paintSwatches);

      /* cat toggle */
      const cat = $('#catToggle');
      const paintCat = () => { const o = P.neko.isOn(); cat.setAttribute('aria-pressed', String(o)); cat.textContent = 'Cat: ' + (o ? 'on' : 'off'); };
      cat.addEventListener('click', () => P.neko.toggle());
      paintCat(); P.bus.on('neko', paintCat);

      $('#footPalette').addEventListener('click', () => P.palette.open());
      $('#toTop').addEventListener('click', () => P.scroll.to('#top'));

      /* copy email everywhere */
      $$('[data-copy-email]').forEach((b) => b.addEventListener('click', () => P.contact.copyEmail(b)));

      /* live data from GitHub */
      P.bus.on('repos', (repos) => {
        $('#footRepos').textContent = repos.length;
        const latest = repos.filter((r) => !r.fork).sort((a, b) => new Date(b.p) - new Date(a.p))[0];
        if (latest) $('#lastPush').textContent = latest.name + ', ' + relative(latest.p);
      });
    }
  };
})();
