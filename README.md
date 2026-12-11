# Shibam Dey · portfolio

One-page neubrutalist portfolio. Plain HTML, CSS and JavaScript. No framework, no build step.

## Run it

Open `index.html` in a browser. Everything works from disk.
To serve it locally instead: `npx serve .` (or `python3 -m http.server`).

## Deploy

Push this folder to a GitHub repo and turn on GitHub Pages (Settings > Pages > deploy from branch, root).
Netlify and Vercel work too: drag the folder in, no settings needed.

## Structure

```
index.html
assets/
├─ favicon.svg
├─ css/
│  ├─ tokens.css        colors, type, shadows, themes (change the look here)
│  ├─ base.css          reset, typography, focus, shared section styles
│  ├─ components.css    buttons, tags, kbd, toast
│  ├─ layout.css        sticky nav
│  ├─ sections/         hero, work, stack, record, contact, footer
│  └─ features/         terminal, marquee, palette, neko, boot, canvasfx
└─ js/
   ├─ main.js           boot order
   ├─ core/             config (your data), utils, toast, theme, scroll
   └─ features/         terminal, commands, demos, player, neko, palette,
                        fire, confetti, marquee, hero, nav, footer,
                        github, preloader
```

Scripts are plain `<script defer>` files that attach to one `window.Portfolio` object, so the site
runs by double-clicking `index.html` (ES modules would need a server).

## Change the content

- Facts the terminal, palette and footer use: `assets/js/core/config.js`
- Page copy and project cards: `index.html`
- Colors and themes: `assets/css/tokens.css` (add a `:root[data-theme="..."]` block, then list it in `config.js`)
- Terminal commands: `assets/js/features/commands.js` (one object per command)
- Pixel "video" channels: `assets/js/features/demos.js` (each channel is one function that fills a pixel buffer)

## What's in it

- **Terminal** with ghost autocomplete (Tab or →), history (↑ ↓), Ctrl+L, Ctrl+C, clickable output and inline pixel videos (`anif fire`)
- **Command palette**: Ctrl/Cmd + K
- **anif player** with five channels: plasma, fire, tunnel, life, rain
- **Neko**: a pixel cat that chases the pointer and naps (footer toggle, or `neko` in the terminal)
- **Four themes** (lilac, sunset, mint, night), saved in localStorage
- **Footer flames** that light up as you reach the bottom and lean toward the pointer
- **Live data**: GitHub stars, last push, repo count and language mix, plus a Kolkata clock
- Scroll-reactive marquee, boot screen (first visit per session), letters that hop away from the pointer, confetti, Konami code
- Respects `prefers-reduced-motion`; keyboard and screen-reader friendly

## Notes

- GitHub numbers come from the public API (60 requests/hour per visitor IP, cached for 30 minutes). If the request fails, the page just hides those numbers.
- The anif card links to `github.com/ShibamDey69/anif`. If the repo has a different name, change it in `index.html`
  (`data-repo`, the `href`, and the label) and in `config.js`.
- Libraries: [Lenis](https://github.com/darkroomengineering/lenis) for smooth scroll (loaded from jsDelivr), Google Fonts (Bricolage Grotesque, Martian Mono). Both are optional; the page falls back gracefully.
