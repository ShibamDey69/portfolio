/* First-visit boot screen. Shows once per browser session, skipped for reduced motion.
   Resolves as the block wipe starts, so the hero animates in while the wipe clears. */
(function () {
  const P = window.Portfolio;
  const { $, sleep, reduce, session } = P.utils;

  P.preloader = {
    async run() {
      const boot = $('#boot');
      if (!boot) return;
      if (reduce || session.get('pf-booted')) { boot.remove(); return; }
      session.set('pf-booted', '1');
      document.body.classList.add('booting');

      const fill = $('#bootFill'), log = $('#bootLog');
      const step = async (pct, text, wait) => {
        fill.style.width = pct + '%';
        const li = document.createElement('li'); li.textContent = text; log.append(li);
        await sleep(wait);
      };

      const fonts = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), sleep(1600)]);
      await step(20, 'terminal window', 220);
      await step(45, 'pixel buffers', 240);
      await fonts;
      await step(75, 'fonts', 220);
      await step(100, 'cat awake', 260);

      boot.classList.add('leave');
      document.body.classList.remove('booting');
      setTimeout(() => boot.remove(), 1200);
      await sleep(260);
    }
  };
})();
