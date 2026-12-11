/* Boot order. Each feature initializes on its own, so one failing never takes the page down. */
(function () {
  const P = window.Portfolio;

  const safe = (name, fn) => { try { fn(); } catch (e) { console.error('[' + name + ']', e); } };

  document.addEventListener('DOMContentLoaded', async () => {
    safe('theme', () => P.theme.init());
    safe('scroll', () => P.scroll.init());
    safe('nav', () => P.nav.init());
    safe('player', () => P.player.init());
    safe('terminal', () => P.terminal.init());
    safe('palette', () => P.palette.init());
    safe('neko', () => P.neko.init());
    safe('marquee', () => P.marquee.init());
    safe('footer', () => P.footer.init());
    safe('fire', () => P.fire.init());
    safe('hero', () => P.hero.init());
    safe('konami', () => P.confetti.initKonami());
    safe('github', () => P.github.init());

    try { await P.preloader.run(); } catch (e) { console.error('[preloader]', e); }
    document.documentElement.classList.add('ready');
    safe('intro', () => P.terminal.intro());
    setTimeout(() => safe('neko-start', () => P.neko.start()), 900);
  });
})();
