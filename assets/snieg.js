/* Sezonowy śnieg w sekcji hero, granatowe płatki w tle strony głównej i czapka Mikołaja na logo. Oba wyłączają się same od 15 stycznia 2027 (KONIEC). */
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

  // granatowe płatki tylko na pustych marginesach po bokach treści (szerokość treści: 1120 px); bez marginesów (telefon) nie ma płatków
  var bg = document.createElement("canvas");
  bg.className = "snow-bg";
  bg.setAttribute("aria-hidden", "true");
  document.body.insertBefore(bg, document.body.firstChild);
  document.documentElement.classList.add("snieg-tlo");
  var bx = bg.getContext("2d"), bw = 0, bh = 0, bd = 1, pl = [], braf = 0, blast = 0, mg = 0;
  var TRESC = 1120, MIN_MG = 40;
  function bsize() {
    bd = Math.min(window.devicePixelRatio || 1, 2);
    bw = window.innerWidth; bh = window.innerHeight;
    mg = (bw - TRESC) / 2 - 16; // wolne miejsce po każdej stronie, z zapasem
    bg.width = bw * bd; bg.height = bh * bd;
    bx.setTransform(bd, 0, 0, bd, 0, 0);
    var n = mg < MIN_MG ? 0 : Math.round(Math.min(28, mg / 14));
    pl = [];
    while (pl.length < n) pl.push(platek(true));
    if (n) bstart(); else { bstop(); bx.clearRect(0, 0, bw, bh); }
  }
  function platek(anyY) {
    var r = 4 + Math.random() * 6, lewo = Math.random() < 0.5, x = 12 + Math.random() * (mg - 24);
    return { x: lewo ? x : bw - x, lo: lewo ? 10 : bw - mg + 10, hi: lewo ? mg - 10 : bw - 10, y: anyY ? Math.random() * bh : -12, r: r, vy: 10 + r * 2.2, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 0.6, sway: Math.random() * 6.28, a: 0.07 + Math.random() * 0.1 };
  }
  function rysuj(p) {
    bx.save(); bx.translate(p.x, p.y); bx.rotate(p.rot); bx.globalAlpha = p.a;
    bx.strokeStyle = "#0B1F3A"; bx.lineWidth = Math.max(1, p.r / 6); bx.lineCap = "round";
    bx.beginPath();
    for (var k = 0; k < 6; k++) {
      var c = Math.cos(k * 1.0472), s = Math.sin(k * 1.0472), b = p.r * 0.55, g = p.r * 0.28;
      bx.moveTo(0, 0); bx.lineTo(c * p.r, s * p.r);
      // małe gałązki na ramionach
      var bxp = c * b, byp = s * b;
      bx.moveTo(bxp, byp); bx.lineTo(bxp + Math.cos(k * 1.0472 + 0.8) * g, byp + Math.sin(k * 1.0472 + 0.8) * g);
      bx.moveTo(bxp, byp); bx.lineTo(bxp + Math.cos(k * 1.0472 - 0.8) * g, byp + Math.sin(k * 1.0472 - 0.8) * g);
    }
    bx.stroke(); bx.restore();
  }
  function btick(t) {
    var dt = Math.min(0.05, (t - (blast || t)) / 1000); blast = t;
    bx.clearRect(0, 0, bw, bh);
    for (var i = 0; i < pl.length; i++) {
      var p = pl[i];
      p.y += p.vy * dt; p.rot += p.vr * dt; p.sway += dt * 0.6; p.x = Math.max(p.lo, Math.min(p.hi, p.x + Math.sin(p.sway) * 0.3));
      if (p.y > bh + 12) pl[i] = p = platek(false);
      rysuj(p);
    }
    braf = requestAnimationFrame(btick);
  }
  function bstart() { if (!braf) { blast = 0; braf = requestAnimationFrame(btick); } }
  function bstop() { cancelAnimationFrame(braf); braf = 0; }
  bsize();
  window.addEventListener("resize", bsize);
  document.addEventListener("visibilitychange", function () { document.hidden || !pl.length ? bstop() : bstart(); });
})();
