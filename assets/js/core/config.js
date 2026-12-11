/* Site data lives here so the terminal, palette and footer all read the same facts.
   Edit this file to change what the site says about you. */
(function () {
  const P = (window.Portfolio = window.Portfolio || {});

  P.state = { repos: null };

  P.config = {
    name: 'Shibam Dey',
    user: 'ShibamDey69',
    github: 'https://github.com/ShibamDey69',
    email: 'shibamdey269@gmail.com',
    location: 'Kolkata, West Bengal',
    timezone: 'Asia/Kolkata',
    school: 'IEM Kolkata, class of 2029',

    sections: [
      { id: 'work',    label: 'Work' },
      { id: 'stack',   label: 'Stack' },
      { id: 'record',  label: 'Track record' },
      { id: 'contact', label: 'Contact' }
    ],

    themes: [
      { id: 'lilac',  label: 'Lilac',  color: '#D9D2FF' },
      { id: 'sunset', label: 'Sunset', color: '#FFCFA3' },
      { id: 'mint',   label: 'Mint',   color: '#B7F1D6' },
      { id: 'night',  label: 'Night',  color: '#150F3B' }
    ],

    channels: ['plasma', 'fire', 'tunnel', 'life', 'rain'],

    projects: [
      {
        id: 'anif', repo: 'anif', name: 'anif',
        blurb: 'video player for your terminal',
        detail: 'Draws every frame as true-color ANSI art and plays the audio in sync. Node.js first, then rewritten in C.',
        stack: ['C', 'ffmpeg', 'ALSA']
      },
      {
        id: 'whatsapp-bot', repo: 'WhatsApp-Bot', name: 'WhatsApp bot',
        blurb: '50+ command bot (archived)',
        detail: '50+ commands for anime, stickers and automation. Puppeteer handles messages, FFMPEG handles media, Bun runs it.',
        stack: ['Node.js', 'Puppeteer', 'FFMPEG', 'Bun']
      },
      {
        id: 'sticker-maker', repo: 'Sticker-Maker', name: 'Sticker Maker',
        blurb: 'npm: media to WhatsApp stickers',
        detail: 'Turns images and videos into WhatsApp stickers with your own pack and author info. Ships its own ffmpeg.',
        stack: ['TypeScript', 'FFMPEG', 'npm']
      },
      {
        id: 'fun-overlay', repo: 'fun_overlay', name: 'fun_overlay',
        blurb: 'GIF overlay for Wayland',
        detail: 'A draggable, transparent animated GIF that floats over your desktop on Wayland compositors like Hyprland.',
        stack: ['Python', 'GTK', 'Wayland']
      }
    ],

    skills: {
      langs:   ['JavaScript', 'TypeScript', 'Python', 'C', 'SQL'],
      backend: ['Node.js', 'Bun', 'Fastify', 'Express', 'WebSocket', 'JWT'],
      data:    ['PostgreSQL', 'MongoDB', 'DynamoDB', 'Redis', 'Drizzle'],
      tools:   ['Git', 'Docker', 'Linux', 'FFMPEG', 'Puppeteer']
    }
  };
})();
