/* The player UI on the anif card: play/pause, channel buttons, HUD line. */
(function () {
  const P = window.Portfolio;
  const { $, $$, reduce, whenVisible } = P.utils;

  const API = { player: null };
  P.player = API;

  API.init = function () {
    const canvas = $('#anifScreen');
    if (!canvas) return;

    const toggle = $('#plToggle'), bar = $('#plBar'), clock = $('#plClock'), hud = $('#plHud'), chans = $('#plChannels');
    const player = new P.demos.Player(canvas, { fps: 20, channel: 'plasma' });
    API.player = player;

    let userPaused = reduce, visible = false, lastSec = -1;

    const sync = () => {
      const should = visible && !userPaused;
      if (should) player.play(); else player.pause();
      toggle.textContent = userPaused ? '▶' : '❚❚';
      toggle.setAttribute('aria-label', userPaused ? 'Play' : 'Pause');
    };

    const paintHud = () => {
      const n = P.config.channels.indexOf(player.channel) + 1;
      hud.textContent = `ch ${n} · ${player.channel} · ${player.w}×${player.h} px · ${player.fps} fps · 24-bit`;
      $$('.chan', chans).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ch === player.channel)));
    };

    P.config.channels.forEach((name) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chan'; b.dataset.ch = name; b.textContent = name;
      b.addEventListener('click', () => API.setChannel(name));
      chans.append(b);
    });

    player.onTick = (t) => {
      const s = Math.floor(t);
      if (s === lastSec) return;
      lastSec = s;
      const p = s % 90;
      clock.textContent = String(Math.floor(p / 60)).padStart(2, '0') + ':' + String(p % 60).padStart(2, '0');
      bar.style.width = (p / 90 * 100) + '%';
    };

    toggle.addEventListener('click', () => { userPaused = !userPaused; sync(); });
    whenVisible(canvas, (v) => { visible = v; sync(); }, { threshold: 0.2 });

    API.setChannel = (name, { scroll = false } = {}) => {
      if (!player.setChannel(name)) return false;
      lastSec = -1; bar.style.width = '0%'; clock.textContent = '00:00';
      if (userPaused && !reduce) { userPaused = false; }
      paintHud(); sync();
      if (scroll) P.scroll.to('#work');
      return true;
    };

    paintHud(); sync();
  };
})();
