/* The terminal engine: input handling, ghost autocomplete, history, animated output,
   inline videos. Commands live in commands.js and register themselves here. */
(function () {
  const P = window.Portfolio;
  const { $, $$, sleep, rand, reduce } = P.utils;

  const PROMPT = 'shibam@neko:~$';

  const distance = (a, b) => {           // small edit distance for "did you mean"
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  const commonPrefix = (list) => list.reduce((p, s) => { let i = 0; while (i < p.length && p[i].toLowerCase() === s[i]?.toLowerCase()) i++; return p.slice(0, i); }, list[0] || '');

  class Terminal {
    constructor() {
      this.out = $('#termOut');
      this.form = $('#termForm');
      this.input = $('#termInput');
      this.gTyped = $('#termGhost i');
      this.gRest = $('#termGhost b');
      this.tabBtn = $('#termTab');

      this.cmds = new Map();
      this.list = [];
      this.history = [];
      this.hIdx = 0;
      this.draft = '';
      this.suggestion = '';

      this.queue = [];
      this.draining = false;
      this.instant = false;
      this.chain = Promise.resolve();
      this.media = null;

      this.introRunning = false;
      this.aborted = false;

      this.ctx = this.makeCtx();
      this.bind();
    }

    /* ---------- registry ---------- */
    register(def) {
      this.list.push(def);
      this.cmds.set(def.name, def);
      (def.aliases || []).forEach((a) => this.cmds.set(a, def));
    }

    /* ---------- output helpers exposed to commands ---------- */
    makeCtx() {
      const t = this;
      return {
        term: t,
        line: (text, cls) => t.queue.push(t.node(cls, [text])),
        parts: (parts, cls) => t.queue.push(t.node(cls, parts)),
        blank: () => t.queue.push(t.node('', [''])),
        raw: (el) => t.queue.push(el),
        clear: () => t.clear(),
        video: (channel) => t.playVideo(channel)
      };
    }

    node(cls, parts) {
      const d = document.createElement('div');
      d.className = 'ln' + (cls ? ' ' + cls : '');
      (parts || []).forEach((p) => {
        if (typeof p === 'string') { d.append(p); return; }
        let n;
        if (p.href) {
          n = document.createElement('a'); n.href = p.href;
          if (!p.href.startsWith('mailto:')) { n.target = '_blank'; n.rel = 'noopener'; }
        } else if (p.cmd) {
          n = document.createElement('button'); n.type = 'button'; n.className = 'cmd'; n.dataset.cmd = p.cmd;
        } else n = document.createElement('span');
        n.textContent = p.t;
        if (p.c) p.c.split(' ').forEach((c) => n.classList.add(c));
        d.append(n);
      });
      return d;
    }

    scrollDown(fast) {
      this.out.scrollTo({ top: this.out.scrollHeight, behavior: fast || reduce ? 'auto' : 'smooth' });
    }

    async drain() {
      this.draining = true;
      while (this.queue.length) {
        const n = this.queue.shift();
        const fast = this.instant || reduce || (this.introRunning && this.aborted);
        this.out.insertBefore(n, this.form);
        if (!fast && n.classList.contains('ln')) n.classList.add('in');
        this.scrollDown(fast);
        if (!fast) await sleep(this.queue.length > 24 ? 6 : 17);
      }
      this.draining = false;
      this.instant = false;
    }

    clear() {
      this.stopMedia(true);
      this.queue.length = 0;
      $$('.ln, .tvbox', this.out).forEach((n) => n.remove());
    }

    /* ---------- running commands ---------- */
    exec(raw) {
      this.chain = this.chain.then(() => this.run(raw));
      return this.chain;
    }

    async run(raw) {
      this.stopMedia();
      this.queue.push(this.node('', [{ t: PROMPT, c: 't-p' }, ' ' + raw]));
      const tokens = raw.trim().split(/\s+/).filter(Boolean);
      if (tokens.length) {
        const name = tokens[0].toLowerCase(), def = this.cmds.get(name);
        if (def) {
          try { await def.run(this.ctx, tokens.slice(1), raw); }
          catch (e) { console.error(e); this.ctx.line('error: ' + (e && e.message ? e.message : e), 't-p'); }
        } else {
          this.ctx.parts([{ t: 'command not found: ', c: 't-p' }, name.slice(0, 40)]);
          const near = [...this.cmds.keys()].filter((k) => !this.cmds.get(k).hidden)
            .map((k) => [k, distance(name, k)]).sort((a, b) => a[1] - b[1])[0];
          if (near && near[1] <= 2) this.ctx.parts([{ t: 'did you mean ', c: 't-d' }, { t: near[0], cmd: near[0], c: 't-g' }, { t: '?', c: 't-d' }]);
          else this.ctx.parts([{ t: "Type ", c: 't-d' }, { t: 'help', cmd: 'help' }, { t: ' to see what works.', c: 't-d' }]);
        }
      }
      await this.drain();
    }

    /* Type text into the real input, then run it. Used by the quick buttons and the intro. */
    typeAndRun(text, { base = 26, jitter = 22 } = {}) {
      if (this.introRunning) this.abortIntro();
      this.chain = this.chain.then(async () => {
        const draft = this.input.value;
        this.input.value = ''; this.updateGhost();
        this.input.readOnly = true;
        await this.typeText(text, base, jitter);
        await sleep(140);
        this.input.value = ''; this.input.readOnly = false;
        this.remember(text);
        await this.run(text);
        this.input.value = draft; this.updateGhost();
      });
      return this.chain;
    }

    async typeText(text, base, jitter) {
      for (const ch of text) {
        if (this.aborted && this.introRunning) break;
        this.input.value += ch;
        this.updateGhost();
        if (reduce) continue;
        await sleep(base + rand(0, jitter) + (ch === ' ' ? 45 : 0));
      }
      this.input.value = text;
    }

    remember(v) {
      if (!v.trim()) return;
      if (this.history[this.history.length - 1] !== v) this.history.push(v);
      this.hIdx = this.history.length;
    }

    /* ---------- intro ---------- */
    abortIntro() { this.aborted = true; this.input.readOnly = false; }

    intro() {
      this.chain = this.chain.then(async () => {
        this.introRunning = true;
        this.input.readOnly = true;
        await sleep(reduce ? 0 : 250);
        for (const step of ['whoami', 'cat now.txt']) {
          if (!this.aborted) await this.typeText(step, 48, 38);
          this.input.value = ''; this.updateGhost();
          await this.run(step);
          if (!this.aborted) await sleep(360);
        }
        this.ctx.parts([
          { t: 'Tab completes, ↑ recalls. Try ', c: 't-d' }, { t: 'anif fire', cmd: 'anif fire' },
          { t: ' or ', c: 't-d' }, { t: 'fetch', cmd: 'fetch' }, { t: '.', c: 't-d' }
        ]);
        await this.drain();
        this.introRunning = false; this.aborted = false; this.input.readOnly = false;
        this.input.value = ''; this.updateGhost();
      });
      return this.chain;
    }

    /* ---------- inline video ---------- */
    playVideo(channel) {
      this.stopMedia();
      const canvas = document.createElement('canvas');
      canvas.width = 60; canvas.height = 20;
      const cap = document.createElement('div');
      cap.className = 'tv-cap';
      const l = document.createElement('span'), r = document.createElement('span');
      l.textContent = '▶ anif · ' + channel; r.textContent = 'Ctrl+C to stop';
      cap.append(l, r);
      const box = document.createElement('div');
      box.className = 'tvbox'; box.append(cap, canvas);

      const player = new P.demos.Player(canvas, { fps: 20, channel });
      player.play();
      const timer = setTimeout(() => this.stopMedia(), 20000);
      this.media = { player, l, r, timer };
      this.queue.push(box);
    }

    stopMedia(silent) {
      if (!this.media) return;
      const { player, l, r, timer } = this.media;
      clearTimeout(timer); player.destroy();
      if (!silent) { l.textContent = '■ stopped'; r.textContent = ''; }
      this.media = null;
    }

    /* ---------- completion ---------- */
    candidates(value) {
      const trailing = /\s$/.test(value);
      const parts = value.trimStart().split(/\s+/);
      const visible = (k) => !this.cmds.get(k).hidden;
      if (parts.length <= 1 && !trailing) {
        const t = (parts[0] || '').toLowerCase();
        return [...this.cmds.keys()].filter((k) => k.startsWith(t) && visible(k)).sort();
      }
      const def = this.cmds.get(parts[0].toLowerCase());
      if (!def || !def.complete) return [];
      const done = trailing ? parts.slice(1) : parts.slice(1, -1);
      const prefix = trailing ? '' : parts[parts.length - 1].toLowerCase();
      return (def.complete(done) || []).filter((o) => o.startsWith(prefix)).map((o) => [parts[0], ...done, o].join(' '));
    }

    suggest(v) {
      if (!v) return '';
      const low = v.toLowerCase();
      const h = [...this.history].reverse().find((x) => x.toLowerCase().startsWith(low) && x.length > v.length);
      if (h) return h;
      return this.candidates(v).find((x) => x.toLowerCase().startsWith(low) && x.length > v.length) || '';
    }

    updateGhost() {
      const v = this.input.value;
      this.suggestion = this.introRunning && !this.aborted ? '' : this.suggest(v);
      this.gTyped.textContent = v;
      this.gRest.textContent = this.suggestion ? this.suggestion.slice(v.length) : '';
      this.tabBtn.hidden = !this.suggestion;
    }

    setValue(v) {
      this.input.value = v;
      this.input.setSelectionRange(v.length, v.length);
      this.updateGhost();
    }

    onTab() {
      const v = this.input.value;
      const c = this.candidates(v);
      if (this.suggestion && !c.includes(this.suggestion)) return this.setValue(this.suggestion);
      if (c.length === 1) return this.setValue(c[0]);
      if (c.length > 1) {
        const cp = commonPrefix(c);
        if (cp.length > v.length) return this.setValue(cp);
        this.ctx.parts(c.flatMap((x, i) => [{ t: x, cmd: x, c: 't-y' }, i < c.length - 1 ? '   ' : '']));
        if (!this.draining) this.drain();
        if (this.suggestion) this.setValue(this.suggestion);
      }
    }

    /* ---------- events ---------- */
    bind() {
      this.form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (this.introRunning) this.abortIntro();
        const v = this.input.value;
        this.input.value = ''; this.updateGhost();
        this.remember(v);
        if (this.draining) this.instant = true;   // finish the previous output at once
        this.exec(v);
      });

      this.input.addEventListener('input', () => this.updateGhost());
      this.input.addEventListener('focus', () => { if (this.introRunning) this.abortIntro(); });

      this.input.addEventListener('keydown', (e) => {
        const k = e.key, mod = e.ctrlKey || e.metaKey;
        if (k === 'Tab') { e.preventDefault(); this.onTab(); }
        else if (k === 'ArrowRight' && this.suggestion && this.input.selectionStart === this.input.value.length) { e.preventDefault(); this.setValue(this.suggestion); }
        else if (k === 'ArrowUp' && this.history.length) {
          e.preventDefault();
          if (this.hIdx === this.history.length) this.draft = this.input.value;
          this.hIdx = Math.max(0, this.hIdx - 1);
          this.setValue(this.history[this.hIdx]);
        } else if (k === 'ArrowDown' && this.history.length) {
          e.preventDefault();
          this.hIdx = Math.min(this.history.length, this.hIdx + 1);
          this.setValue(this.hIdx === this.history.length ? this.draft : this.history[this.hIdx]);
        } else if (mod && k.toLowerCase() === 'l') { e.preventDefault(); this.clear(); }
        else if (mod && k.toLowerCase() === 'u') { e.preventDefault(); this.setValue(''); }
        else if (mod && k.toLowerCase() === 'c' && this.input.selectionStart === this.input.selectionEnd) {
          e.preventDefault();
          if (this.media) this.stopMedia();
          else if (this.input.value) { this.ctx.parts([{ t: PROMPT, c: 't-p' }, ' ' + this.input.value + '^C']); this.setValue(''); if (!this.draining) this.drain(); }
        } else if (k === 'Escape') this.stopMedia();
      });

      this.tabBtn.addEventListener('click', () => { this.onTab(); this.input.focus({ preventScroll: true }); });

      this.out.addEventListener('click', (e) => {
        const b = e.target.closest('button.cmd');
        if (b) { this.typeAndRun(b.dataset.cmd); return; }
        if (e.target.closest('a')) return;
        if (!getSelection().toString()) this.input.focus({ preventScroll: true });
      });

      $('#cmds').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-cmd]');
        if (b) this.typeAndRun(b.dataset.cmd);
      });
    }
  }

  P.terminal = {
    instance: null,
    init() {
      const t = new Terminal();
      (P.commands || []).forEach((c) => t.register(c));
      this.instance = t;
      t.updateGhost();
    },
    run(cmd) { return this.instance && this.instance.typeAndRun(cmd); },
    intro() { return this.instance && this.instance.intro(); },
    focus() { if (this.instance) this.instance.input.focus({ preventScroll: true }); }
  };
})();
