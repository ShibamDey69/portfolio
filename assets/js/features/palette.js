/* Command palette. Ctrl/Cmd+K anywhere, or the button in the nav. */
(function () {
  const P = window.Portfolio;
  const { $ } = P.utils;

  let root, input, list, items = [], shown = [], sel = 0, lastFocus = null;

  const actions = () => {
    const a = [];
    P.config.sections.forEach((s) => a.push({ group: 'Go', title: s.label, hint: 'section', run: () => P.scroll.to('#' + s.id) }));
    a.push({ group: 'Go', title: 'Top of page', hint: 'section', run: () => P.scroll.to('#top') });
    a.push({ group: 'Do', title: 'Copy email', hint: P.config.email, run: () => P.contact.copyEmail() });
    a.push({ group: 'Do', title: 'Write an email', hint: 'mail app', run: () => { location.href = 'mailto:' + P.config.email; } });
    a.push({ group: 'Do', title: 'Open GitHub', hint: '@' + P.config.user, run: () => window.open(P.config.github, '_blank', 'noopener') });
    a.push({ group: 'Do', title: 'Talk to the terminal', hint: 'focus', run: () => { P.scroll.to('#top'); setTimeout(() => P.terminal.focus(), 500); } });
    a.push({ group: 'Do', title: P.neko && P.neko.isOn() ? 'Send the cat away' : 'Summon the cat', hint: 'neko', run: () => P.neko.toggle() });
    a.push({ group: 'Do', title: 'Throw confetti', hint: 'party', run: () => P.confetti.burst(innerWidth / 2, innerHeight * 0.6, 100) });
    P.config.channels.forEach((ch) => a.push({ group: 'Play', title: 'anif · ' + ch, hint: 'demo channel', run: () => P.player.setChannel(ch, { scroll: true }) }));
    P.config.themes.forEach((t) => a.push({ group: 'Theme', title: t.label, hint: 'colors', run: () => P.theme.set(t.id) }));
    return a;
  };

  const score = (a, q) => {
    const s = (a.group + ' ' + a.title).toLowerCase();
    let pos = 0;
    for (const t of q.split(/\s+/).filter(Boolean)) { const i = s.indexOf(t); if (i < 0) return -1; pos += i; }
    return 1000 - pos;
  };

  const render = () => {
    list.textContent = '';
    if (!shown.length) { const p = document.createElement('p'); p.className = 'pal-empty'; p.textContent = 'Nothing matches that.'; list.append(p); return; }
    shown.forEach((a, i) => {
      const li = document.createElement('li');
      li.className = 'pal-item'; li.id = 'pal-' + i; li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(i === sel));
      const t = document.createElement('span'); t.textContent = a.group + ' · ' + a.title;
      const h = document.createElement('small'); h.textContent = a.hint;
      li.append(t, h);
      li.addEventListener('pointermove', () => { if (sel !== i) { sel = i; mark(); } });
      li.addEventListener('click', () => run(i));
      list.append(li);
    });
    input.setAttribute('aria-activedescendant', 'pal-' + sel);
  };

  const mark = () => {
    [...list.children].forEach((el, i) => el.setAttribute('aria-selected', String(i === sel)));
    input.setAttribute('aria-activedescendant', 'pal-' + sel);
    const el = list.children[sel]; if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  };

  const filter = () => {
    const q = input.value.trim().toLowerCase();
    shown = q ? items.map((a) => [a, score(a, q)]).filter((x) => x[1] >= 0).sort((a, b) => b[1] - a[1]).map((x) => x[0]) : items.slice();
    sel = 0; render();
  };

  const run = (i) => { const a = shown[i]; if (!a) return; close(); setTimeout(a.run, 120); };

  const open = () => {
    if (!root.hidden) return;
    lastFocus = document.activeElement;
    items = actions();
    root.hidden = false;
    document.documentElement.classList.add('pal-open');
    P.scroll.stop();
    input.value = ''; filter(); input.focus();
  };

  const close = () => {
    if (root.hidden) return;
    root.hidden = true;
    document.documentElement.classList.remove('pal-open');
    P.scroll.start();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };

  P.palette = {
    open, close,
    toggle() { root.hidden ? open() : close(); },
    init() {
      root = $('#palette'); input = $('#palInput'); list = $('#palList');
      const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
      document.querySelectorAll('[data-kbd]').forEach((k) => { k.textContent = mac ? '⌘K' : 'Ctrl K'; });

      input.addEventListener('input', filter);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(shown.length, 1); mark(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(shown.length, 1); mark(); }
        else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
        else if (e.key === 'Tab') e.preventDefault();
      });
      root.addEventListener('pointerdown', (e) => { if (e.target === root) close(); });
      addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); this.toggle(); }
        else if (e.key === 'Escape' && !root.hidden) close();
      });
    }
  };
})();
