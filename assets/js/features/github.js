/* Pulls public repo data from GitHub (one request, cached for 30 minutes) and fills in
   star counts, last-push dates, the repo count and the language bar. Fails quietly. */
(function () {
  const P = window.Portfolio;
  const { $, $$, session } = P.utils;

  const KEY = 'pf-repos-v2';
  const LANG_COLORS = { JavaScript: 'var(--yellow)', TypeScript: 'var(--blue)', Python: 'var(--mint)', C: 'var(--orange)', HTML: 'var(--pink)', CSS: '#B7A8FF', Shell: '#FFFFFF' };
  const FALLBACK = ['var(--pink)', '#B7A8FF', '#FFFFFF', 'var(--mint)', 'var(--orange)'];

  const load = async () => {
    try {
      const c = JSON.parse(session.get(KEY) || 'null');
      if (c && Date.now() - c.t < 30 * 60 * 1000) return c.d;
    } catch { /* ignore bad cache */ }
    const r = await fetch(`https://api.github.com/users/${P.config.user}/repos?per_page=100&sort=pushed`);
    if (!r.ok) throw new Error('github ' + r.status);
    const d = (await r.json()).map((x) => ({ n: x.name.toLowerCase(), name: x.name, s: x.stargazers_count, f: x.forks_count, p: x.pushed_at, fork: x.fork, lang: x.language }));
    session.set(KEY, JSON.stringify({ t: Date.now(), d }));
    return d;
  };

  const paintCards = (repos) => {
    const fmt = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' });
    $$('.card[data-repo]').forEach((card) => {
      const hit = repos.find((x) => x.n === card.dataset.repo.toLowerCase());
      if (!hit) {
        if (card.dataset.guess) {     // repo name I could not confirm: fall back to your repo list
          $$('a[href*="/' + P.config.user + '/"]', card).forEach((a) => { a.href = P.config.github + '?tab=repositories'; });
          $('.repo', card).textContent = P.config.user;
        }
        return;
      }
      const meta = $('[data-meta]', card);
      const bits = [];
      if (hit.s > 0) bits.push('★ ' + hit.s);
      if (hit.f > 0) bits.push('⑂ ' + hit.f);
      if (bits.length) { meta.textContent = ''; bits.forEach((b) => { const s = document.createElement('span'); s.textContent = b; meta.append(s); }); meta.hidden = false; }
      const pushed = $('[data-pushed]', card);
      if (pushed && hit.p) pushed.textContent = 'last push ' + fmt.format(new Date(hit.p));
    });
  };

  const paintLanguages = (repos) => {
    const box = $('#langMix');
    if (!box) return;
    const counts = {};
    repos.filter((r) => !r.fork && r.lang).forEach((r) => { counts[r.lang] = (counts[r.lang] || 0) + 1; });
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((s, e) => s + e[1], 0);
    if (!total) return;

    const bar = $('#langBar'), legend = $('#langLegend');
    bar.textContent = ''; legend.textContent = '';
    let fb = 0;
    entries.forEach(([lang, n]) => {
      const color = LANG_COLORS[lang] || FALLBACK[fb++ % FALLBACK.length];
      const seg = document.createElement('i'); seg.style.setProperty('--c', color); seg.title = `${lang}: ${n}`;
      bar.append(seg);
      const li = document.createElement('li'); li.style.setProperty('--c', color); li.textContent = `${lang} ${n}`;
      legend.append(li);
      requestAnimationFrame(() => requestAnimationFrame(() => { seg.style.width = (n / total * 100) + '%'; }));
    });
    bar.setAttribute('aria-label', 'Languages across public repos: ' + entries.map((e) => `${e[0]} ${e[1]}`).join(', '));
    box.hidden = false;
  };

  P.github = {
    async init() {
      try {
        const repos = await load();
        if (!Array.isArray(repos) || !repos.length) return;
        P.state.repos = repos;
        $('#repoCount').textContent = repos.length;
        paintCards(repos);
        paintLanguages(repos);
        P.bus.emit('repos', repos);
      } catch { /* offline, rate-limited, blocked: the static page is still fine */ }
    }
  };
})();
