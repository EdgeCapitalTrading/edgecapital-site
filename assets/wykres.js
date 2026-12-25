/* Wykres na stronie głównej: losowa, uproszczona symulacja konta między limitem straty a celem zysku.
   Założenia mają średnio wynik zerowy (40% trafień, zysk 1,5 raza większy od ryzyka), żeby nie sugerować zarobku. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var cv = $("wPlotno");
  if (!cv || !window.EC_FIRMS) return;
  var x = cv.getContext("2d"), hero = cv.parentNode;
  var spokoj = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DNI = 60, NA_DZIEN = 3, TRAFIENIA = 0.4, ZYSK = 1.5, PROBY = 1000;
  // konta 50K do wyboru: [firma, plan]
  var WYBOR = [["Apex", "EOD"], ["Phidias", "Express to Live"], ["Lucid", "LucidFlex"], ["FTMO Futures", "Growth"], ["Tradeify", "Growth Gauntlet"], ["FundedNext Futures", "Rapid Daily"]];

  var usd = function (n) { var d = n % 1 ? 2 : 0, p = Number(n).toFixed(d).split("."); return "$" + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + (d ? "," + p[1] : ""); };
  var konta = WYBOR.map(function (w) {
    var k = null;
    window.EC_FIRMS.forEach(function (f) {
      if (f.nazwa === w[0]) f.plany.forEach(function (p) {
        if (p.nazwa === w[1]) p.konta.forEach(function (a) { if (a.r === 50000 && typeof a.cel === "number" && typeof a.dd === "number" && a.cena != null) k = { f: f, p: p, a: a }; });
      });
    });
    return k;
  }).filter(Boolean);
  if (!konta.length) return;

  var o = konta[0], ziarno = Math.random() * 1e9 | 0, bieg, t0 = 0, raf = 0, W = 0, H = 0, lewa = 0, gora = 0, dol = 0;
  var statyczny = function () { return o.p.dd === "statyczny"; };
  var wDniu = function () { return /intraday/i.test(o.p.ddOpis); };
  // generator liczb losowych z ziarnem (mulberry32)
  function los(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function przebieg(z, ryzyko) {
    var r = los(z), s = 0, szczyt = 0, limit = -o.a.dd, p = [{ s: s, l: limit }], wynik = "";
    for (var i = 1; i <= DNI * NA_DZIEN && !wynik; i++) {
      s += r() < TRAFIENIA ? ryzyko * ZYSK : -ryzyko;
      if (s <= limit) { s = limit; wynik = "strata"; } else if (s >= o.a.cel) { s = o.a.cel; wynik = "cel"; }
      p.push({ s: s, l: limit });
      if (!wynik && !statyczny() && (wDniu() || i % NA_DZIEN === 0)) { szczyt = Math.max(szczyt, s); limit = Math.max(limit, szczyt - o.a.dd); }
    }
    return { p: p, wynik: wynik };
  }

  function rysuj(krok) {
    var P = bieg.p, n = P.length - 1, i = Math.min(n, krok), tel = W < 820;
    var g = tel ? gora : H * 0.17, Y = function (v) { return g + (o.a.cel - v) / (o.a.cel + o.a.dd) * (dol - g); };
    var x0 = tel ? 0 : lewa, zakres = Math.max(24, i * 1.02), X = function (j) { return x0 + (W * (tel ? 0.82 : 0.86) - x0) * j / zakres; };
    var f = Math.floor(i), A = P[f], B = P[Math.min(n, f + 1)], s = A.s + (B.s - A.s) * (i - f), xx = X(i), j;
    x.clearRect(0, 0, W, H);
    x.fillStyle = "#fff"; x.fillRect(x0, Y(o.a.cel) - 3, W - x0, 3);
    x.beginPath(); x.moveTo(0, H); x.lineTo(0, Y(P[0].l));
    for (j = 1; j <= f; j++) { x.lineTo(X(j), Y(P[j - 1].l)); x.lineTo(X(j), Y(P[j].l)); }
    x.lineTo(W, Y(A.l)); x.lineTo(W, H); x.fillStyle = "#24497d"; x.fill();
    x.beginPath(); for (j = 0; j <= f; j++) x.lineTo(X(j), Y(P[j].s)); x.lineTo(xx, Y(s));
    x.strokeStyle = "#fff"; x.lineWidth = tel ? 4 : 6; x.lineJoin = x.lineCap = "round"; x.stroke();
    x.beginPath(); x.arc(xx, Y(s), tel ? 9 : 13, 0, 7); x.fillStyle = i < n || !bieg.wynik ? "#0b1f3a" : bieg.wynik === "cel" ? "#34d399" : "#ff7a6b"; x.fill(); x.lineWidth = 4; x.stroke();
    x.font = '600 15px "Instrument Sans",sans-serif'; x.fillStyle = "#fff"; x.textAlign = "right";
    x.fillText("Cel zysku " + usd(o.a.cel), W - 18, Y(o.a.cel) - 12); x.fillText("Limit straty", W - 18, Y(A.l) + 24);
    var koniec = i >= n, d = Math.max(1, Math.ceil(i / NA_DZIEN)), akt = window.EC_aktywacja(o.p, o.a), cena = usd(o.a.promo != null ? o.a.promo : o.a.cena);
    $("wStan").textContent = koniec && bieg.wynik === "cel" ? "Zaliczone w " + d + ". dniu" : koniec && bieg.wynik === "strata" ? "Konto stracone w " + d + ". dniu" : (s < 0 ? "−" : "+") + usd(Math.abs(Math.round(s)));
    $("wOpis").textContent = koniec && bieg.wynik ? "Koszt podejścia: " + cena + (bieg.wynik === "cel" && akt ? " i " + usd(akt) + " aktywacji" : "") : "Dzień " + d + ", do limitu zostało " + usd(Math.max(0, Math.round(s - A.l)));
    return koniec;
  }
  function klatka(t) { raf = 0; if (!t0) t0 = t; if (!rysuj((t - t0) / 130)) raf = requestAnimationFrame(klatka); }

  function start() {
    var ryzyko = +$("wRyzyko").value, ok = 0;
    bieg = przebieg(ziarno, ryzyko);
    for (var i = 0; i < PROBY; i++) ok += przebieg(i * 7919 + 1, ryzyko).wynik === "cel";
    $("wSzanse").textContent = "Przy tych ustawieniach cel osiąga około " + Math.round(ok / PROBY * 100) + " na 100 symulacji.";
    $("wRyzykoT").textContent = "Ryzyko na transakcję: " + usd(ryzyko);
    $("wKonto").textContent = o.f.nazwa + " " + o.p.nazwa + ", 50K";
    $("wLimit").textContent = (statyczny() ? "Limit stoi w miejscu: " : wDniu() ? "Limit podnosi się w trakcie dnia: " : "Limit podnosi się na koniec dnia: ") + usd(o.a.dd);
    Array.prototype.forEach.call($("wFirmy").children, function (b, i) { b.setAttribute("aria-pressed", String(konta[i] === o)); });
    cancelAnimationFrame(raf); raf = 0; t0 = 0;
    if (spokoj) rysuj(1e4); else raf = requestAnimationFrame(klatka);
  }

  // wykres zaczyna się za tekstem i kończy nad stanem konta, żeby linia nigdy nie weszła na litery
  function rozmiar() {
    var r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), z = document.createRange(), lead = hero.querySelector(".lead").getBoundingClientRect();
    W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
    z.selectNodeContents(hero.querySelector("h1"));
    lewa = Math.min(W * 0.62, Math.max(z.getBoundingClientRect().right, lead.right) - r.left + Math.max(40, W * 0.045));
    gora = lead.bottom - r.top + 52;
    dol = hero.querySelector(".w-stan").getBoundingClientRect().top - r.top - (W < 820 ? 34 : 14);
    if (bieg && !raf) rysuj(1e4);
  }

  $("wFirmy").innerHTML = konta.map(function (k) { return '<button type="button" aria-label="' + k.f.nazwa + '"><img class="flogo" src="' + k.f.logo + '" alt="" width="42" height="42"></button>'; }).join("");
  $("wFirmy").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; o = konta[Array.prototype.indexOf.call($("wFirmy").children, b)]; start(); });
  $("wRyzyko").addEventListener("input", start);
  $("wLosuj").addEventListener("click", function () { ziarno = Math.random() * 1e9 | 0; start(); });
  $("wWarunki").addEventListener("click", function () { window.EC_pokaz([o.f.nazwa, o.p.nazwa, o.a.r].join("|")); });
  if ("ResizeObserver" in window) new ResizeObserver(rozmiar).observe(cv); else window.addEventListener("resize", rozmiar);
  rozmiar(); start();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rozmiar);
})();
