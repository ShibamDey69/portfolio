/* One-line toast messages */
(function () {
  const P = window.Portfolio;
  let el, timer;
  P.toast = (msg, ms = 2200) => {
    el = el || document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.remove('show'), ms);
  };
})();
