/* Sezonowy śnieg w sekcji hero i czapka Mikołaja na logo. Oba wyłączają się same od 15 stycznia 2027 (KONIEC). */
(function () {
  "use strict";
  var KONIEC = new Date("2027-01-15T00:00:00+01:00");
  if (new Date() >= KONIEC) return;
  // czapka Mikołaja na logo (statyczna, więc działa też przy ograniczonym ruchu)
  document.documentElement.classList.add("swieta");
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var hero = document.querySelector(".hero");
  if (!hero || !window.requestAnimationFrame) return;

  var cv = document.createElement("canvas");
  cv.className = "snow";
  cv.setAttribute("aria-hidden", "true");
  hero.insertBefore(cv, hero.firstChild);
  var ctx = cv.getContext("2d"), w = 0, h = 0, dpr = 1, flakes = [], raf = 0, last = 0;

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(70, w / 18));
    while (flakes.length < n) flakes.push(flake(true));
    flakes.length = n;
  }
  function flake(anyY) {
    var r = 0.8 + Math.random() * 1.8;
    return { x: Math.random() * w, y: anyY ? Math.random() * h : -5, r: r, vy: 12 + r * 10, sway: Math.random() * 6.28, a: 0.25 + Math.random() * 0.45 };
  }
  function tick(t) {
    var dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt; f.sway += dt * 0.8; f.x += Math.sin(f.sway) * 0.25;
      if (f.y > h + 5) flakes[i] = f = flake(false);
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fillStyle = "#fff"; ctx.fill();
    }
    raf = requestAnimationFrame(tick);
  }
  function start() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  size(); start();
  window.addEventListener("resize", size);
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  // nie animuj, gdy hero jest poza ekranem
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { e[0].isIntersecting ? start() : stop(); }).observe(hero);
})();
