/* Mobile menu, scroll progress bar and the "you are here" highlight. */
(function () {
  const P = window.Portfolio;
  const { $, $$ } = P.utils;

  P.nav = {
    init() {
      const menuBtn = $('#menuBtn'), links = $('#links'), bar = $('#bar');

      const close = () => { links.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); };
      menuBtn.addEventListener('click', () => {
        const open = links.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', String(open));
      });
      addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
      P.bus.on('navigate', close);

      let ticking = false;
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const max = document.documentElement.scrollHeight - innerHeight;
          bar.style.transform = `scaleX(${max > 0 ? Math.min(scrollY / max, 1) : 0})`;
          ticking = false;
        });
      };
      addEventListener('scroll', onScroll, { passive: true });
      onScroll();

      const map = new Map($$('.links a[href^="#"]:not(.btn)').map((a) => [a.getAttribute('href').slice(1), a]));
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          map.forEach((a) => a.removeAttribute('aria-current'));
          const a = map.get(e.target.id);
          if (a) a.setAttribute('aria-current', 'true');
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
      const contact = document.getElementById('contact');
      if (contact) io.observe(contact);   // no nav link of its own, so it just clears the highlight

      $('#paletteBtn').addEventListener('click', () => { close(); P.palette.open(); });
    }
  };
})();
