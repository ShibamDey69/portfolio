/* Every terminal command. Add one here and it shows up in help, Tab completion and the palette hint.
   Shape: { name, aliases?, desc, hidden?, complete?(doneArgs) -> string[], run(ctx, args, raw) } */
(function () {
  const P = window.Portfolio;
  const cfg = P.config;

  const pad = (s, n) => String(s).padEnd(n);
  const link = (t, href) => ({ t, href });
  const cmd = (t, c) => ({ t, cmd: c || t });
  const findProject = (q) => cfg.projects.find((p) => [p.id, p.repo.toLowerCase(), p.name.toLowerCase()].includes(String(q || '').toLowerCase()));
  const sectionIds = cfg.sections.map((s) => s.id);
  const istNow = () => new Date().toLocaleString('en-GB', { timeZone: cfg.timezone, dateStyle: 'medium', timeStyle: 'medium' }) + ' IST';

  const FILES = {
    'about.txt': [
      'Shibam Dey, ' + cfg.location + '.',
      'Backend dev. B.Tech IT at IEM Kolkata, class of 2029.',
      'I like APIs that stay up and tools that live in the terminal. Also cats.'
    ],
    'now.txt': ['B.Tech IT at IEM Kolkata. Writing C and Node.js.'],
    'contact.txt': ['email   ' + cfg.email, 'github  github.com/' + cfg.user],
    'stack.txt': Object.entries(cfg.skills).map(([k, v]) => pad(k, 9) + v.join(' '))
  };

  P.commands = [
    {
      name: 'help', desc: 'list commands',
      run(c) {
        const rows = [
          ['help', 'list commands'], ['about', 'who I am'], ['projects', 'what I built (try: projects anif)'],
          ['skills', 'what I use'], ['anif', 'play a pixel video right here'], ['fetch', 'system info, shibam style'],
          ['contact', 'how to reach me'], ['open', 'jump to a section or repo'], ['theme', 'change the colors'],
          ['neko', 'summon the cat'], ['palette', 'open the command palette'], ['clear', 'wipe the screen']
        ];
        rows.forEach(([n, d]) => c.parts([cmd(pad(n, 10), n), d]));
        c.line('Tab completes · ↑↓ history · Ctrl+L clears · Ctrl+K palette', 't-d');
      }
    },
    {
      name: 'about', desc: 'who I am',
      run(c) { FILES['about.txt'].forEach((l) => c.line(l)); }
    },
    {
      name: 'whoami', hidden: true, desc: 'who',
      run(c) { c.line('Shibam Dey. Backend dev. Terminal tool tinkerer.'); }
    },
    {
      name: 'ls', hidden: true, desc: 'list sections',
      run(c) { c.parts(sectionIds.flatMap((s) => [cmd(s + '/', 'open ' + s), '  ']), 't-y'); c.line(Object.keys(FILES).join('  '), 't-d'); }
    },
    {
      name: 'cat', hidden: true, desc: 'read a file',
      complete: () => Object.keys(FILES),
      run(c, [f]) {
        if (!f) { c.line('usage: cat <file>', 't-d'); c.line(Object.keys(FILES).join('  '), 't-y'); return; }
        const t = FILES[f.toLowerCase()];
        if (!t) c.parts([{ t: 'cat: ', c: 't-p' }, f + ': no such file']);
        else t.forEach((l) => c.line(l));
      }
    },
    {
      name: 'projects', aliases: ['work'], desc: 'what I built',
      complete: (done) => (done.length ? [] : cfg.projects.map((p) => p.id)),
      run(c, [q]) {
        if (q) {
          const p = findProject(q);
          if (!p) { c.parts([{ t: 'no project called ', c: 't-p' }, q]); return; }
          c.parts([{ t: p.name, c: 't-y' }, '  ' + p.blurb]);
          c.line(p.detail);
          c.parts([{ t: 'stack  ', c: 't-p' }, p.stack.join(' ')]);
          c.parts([{ t: 'repo   ', c: 't-p' }, link('github.com/' + cfg.user + '/' + p.repo, cfg.github + '/' + p.repo)]);
          const st = (P.state.repos || []).find((r) => r.n === p.repo.toLowerCase());
          if (st) c.parts([{ t: 'stars  ', c: 't-p' }, String(st.s) + (st.f ? '   forks ' + st.f : '')]);
          return;
        }
        cfg.projects.forEach((p) => {
          c.parts([cmd(p.name, 'projects ' + p.id), ' · ' + p.blurb]);
          c.parts(['  ', link('github.com/' + cfg.user + '/' + p.repo, cfg.github + '/' + p.repo)], 't-d');
        });
        c.parts([{ t: 'More detail: ', c: 't-d' }, cmd('projects anif')]);
      }
    },
    {
      name: 'skills', desc: 'what I use',
      run(c) {
        const colors = { langs: 't-p', backend: 't-b', data: 't-g', tools: 't-y' };
        Object.entries(cfg.skills).forEach(([k, v]) => c.parts([{ t: pad(k, 9), c: colors[k] }, v.join(' ')]));
      }
    },
    {
      name: 'contact', desc: 'how to reach me',
      run(c) {
        c.parts([{ t: 'email   ', c: 't-p' }, link(cfg.email, 'mailto:' + cfg.email)]);
        c.parts([{ t: 'github  ', c: 't-p' }, link('github.com/' + cfg.user, cfg.github)]);
      }
    },
    {
      name: 'open', aliases: ['cd', 'goto'], desc: 'jump to a section or repo',
      complete: (done) => (done.length ? [] : [...sectionIds, 'top', 'github', 'mail', ...cfg.projects.map((p) => p.id)]),
      run(c, [t]) {
        if (!t) { c.line('usage: open <section | project | github | mail>', 't-d'); c.parts([{ t: 'sections  ', c: 't-p' }, sectionIds.join(' ') + ' top']); return; }
        const q = t.toLowerCase().replace(/\/$/, '');
        if (sectionIds.includes(q) || q === 'top') { c.line('scrolling to ' + q + '…', 't-d'); P.scroll.to('#' + q); return; }
        if (q === 'github') { c.line('opening github…', 't-d'); window.open(cfg.github, '_blank', 'noopener'); return; }
        if (q === 'mail') { c.line('opening your mail app…', 't-d'); location.href = 'mailto:' + cfg.email; return; }
        const p = findProject(q);
        if (p) { c.line('opening ' + p.repo + '…', 't-d'); window.open(cfg.github + '/' + p.repo, '_blank', 'noopener'); return; }
        c.parts([{ t: 'open: ', c: 't-p' }, "don't know " + t]);
      }
    },
    {
      name: 'theme', desc: 'change the colors',
      complete: (done) => (done.length ? [] : cfg.themes.map((t) => t.id)),
      run(c, [t]) {
        if (t && P.theme.set(t.toLowerCase(), { silent: true })) { c.parts([{ t: 'theme → ', c: 't-d' }, { t: t.toLowerCase(), c: 't-y' }]); return; }
        if (t) c.parts([{ t: 'no theme called ', c: 't-p' }, t]);
        c.parts(cfg.themes.flatMap((x) => [cmd(x.id, 'theme ' + x.id), P.theme.get() === x.id ? ' *  ' : '   ']));
      }
    },
    {
      name: 'anif', aliases: ['play', 'matrix'], desc: 'play a pixel video here',
      complete: (done) => (done.length ? [] : [...cfg.channels, 'list', 'stop']),
      run(c, [ch], raw) {
        const name = (raw.trim().split(/\s+/)[0].toLowerCase() === 'matrix') ? 'rain' : (ch || 'plasma').toLowerCase();
        if (name === 'stop') { c.term.stopMedia(); return; }
        if (name === 'list') { c.parts(cfg.channels.flatMap((x) => [cmd(x, 'anif ' + x), '  ']), 't-y'); return; }
        if (!cfg.channels.includes(name)) { c.parts([{ t: 'no channel called ', c: 't-p' }, name]); c.parts(cfg.channels.flatMap((x) => [cmd(x, 'anif ' + x), '  ']), 't-y'); return; }
        c.video(name);
      }
    },
    {
      name: 'fetch', aliases: ['neofetch'], desc: 'system info',
      run(c) {
        const repos = P.state.repos ? P.state.repos.length + ' public' : '28 public';
        const art = [' /\\_/\\   ', '( o.o )  ', ' > ^ <   ', '         ', '         ', '         ', '         ', '         '];
        const info = [
          [{ t: 'shibam', c: 't-p' }, '@', { t: 'neko', c: 't-p' }],
          ['------------'],
          [{ t: 'role    ', c: 't-y' }, 'backend developer'],
          [{ t: 'from    ', c: 't-y' }, cfg.location],
          [{ t: 'school  ', c: 't-y' }, cfg.school],
          [{ t: 'langs   ', c: 't-y' }, cfg.skills.langs.join(' ')],
          [{ t: 'repos   ', c: 't-y' }, repos],
          [{ t: 'status  ', c: 't-y' }, 'probably meowing']
        ];
        info.forEach((parts, i) => c.parts([{ t: art[i], c: 't-y' }, ...parts]));
        c.parts(['         ', ...['t-p', 't-y', 't-b', 't-g', 't-o'].map((cls) => ({ t: '███', c: cls }))]);
      }
    },
    {
      name: 'neko', desc: 'summon the cat',
      complete: (done) => (done.length ? [] : ['on', 'off', 'meow']),
      run(c, [a]) {
        const arg = (a || '').toLowerCase();
        if (arg === 'off') { P.neko.disable(); c.line('the cat wandered off.', 't-d'); return; }
        c.line(' /\\_/\\', 't-y'); c.line('( o.o )', 't-y'); c.line(' > ^ <', 't-y');
        if (!P.neko.isOn()) { P.neko.enable(); c.line('cat summoned. move your mouse.', 't-d'); }
        else c.line('meow.', 't-d');
        if (arg === 'meow') P.neko.say('meow');
      }
    },
    {
      name: 'palette', desc: 'open the command palette',
      run(c) { c.line('opening palette…', 't-d'); setTimeout(() => P.palette.open(), 120); }
    },
    {
      name: 'date', hidden: true, desc: 'time in Kolkata',
      run(c) { c.line(istNow()); }
    },
    {
      name: 'history', hidden: true, desc: 'past commands',
      run(c) { const h = c.term.history; if (!h.length) c.line('nothing yet.', 't-d'); h.forEach((x, i) => c.parts([{ t: pad(i + 1, 4), c: 't-d' }, x])); }
    },
    {
      name: 'echo', hidden: true, desc: 'echo',
      run(c, args) { c.line(args.join(' ')); }
    },
    {
      name: 'party', hidden: true, desc: 'confetti',
      run(c) {
        c.line('confetti.', 't-y');
        setTimeout(() => { P.confetti.burst(innerWidth * 0.3, innerHeight * 0.7, 70); P.confetti.burst(innerWidth * 0.7, innerHeight * 0.7, 70); }, 250);
      }
    },
    {
      name: 'sudo', hidden: true, desc: 'nice try',
      run(c, args, raw) {
        if (/^sudo\s+hire\s+shibam(\s+dey)?$/i.test(raw.trim())) {
          c.line('[sudo] password for recruiter: ********', 't-d');
          c.parts([{ t: 'Access granted. Write to ', c: 't-g' }, link(cfg.email, 'mailto:' + cfg.email)]);
          setTimeout(() => P.confetti.burst(innerWidth / 2, innerHeight * 0.6, 90), 500);
        } else c.line('Nice try. Nothing here needs root.', 't-d');
      }
    },
    { name: 'rm', hidden: true, desc: 'no', run(c) { c.line("rm: permission denied. It's a portfolio, not a sandbox.", 't-d'); } },
    { name: 'exit', hidden: true, desc: 'no', run(c) { c.line("There's nowhere to go. It's a webpage.", 't-d'); } },
    { name: 'clear', aliases: ['cls'], desc: 'wipe the screen', run(c) { c.clear(); } }
  ];
})();
