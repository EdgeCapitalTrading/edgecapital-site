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
  // firmy do wyboru: [firma, plan]; do tego dochodzą firmy z działającą promocją na danym rozmiarze konta
  var WYBOR = [["Apex", "EOD"], ["Phidias", "Express to Live"], ["Lucid", "LucidFlex"], ["FTMO Futures", "Growth"], ["Tradeify", "Growth Gauntlet"], ["FundedNext Futures", "Rapid Daily"]];
  var ROZMIARY = [50000, 100000], MAX_FIRM = 6;

  var usd = function (n) { var d = n % 1 ? 2 : 0, p = Number(n).toFixed(d).split("."); return "$" + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + (d ? "," + p[1] : ""); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var kSize = function (r) { return r / 1000 + "K"; };
  var doUsd = function (f, n) { return f.waluta === "EUR" ? n * (window.EC_EURUSD || 1) : n; };
  // kryterium najlepszej promocji: najniższy koszt za 1 000 USD drawdownu, z ceną po rabacie i opłatą aktywacyjną
  var wynikPromo = function (k) { return k.a.promo == null ? null : (doUsd(k.f, k.a.promo) + window.EC_aktywacja(k.p, k.a)) / k.a.dd * 1000; };
  var pasuje = function (p, a, r) { return a.r === r && typeof a.cel === "number" && typeof a.dd === "number" && a.cena != null && !p.abonament; };

  function listaKont(r) {
    var l = [], naj = null;
    WYBOR.forEach(function (w) {
      window.EC_FIRMS.forEach(function (f) {
        if (f.nazwa === w[0]) f.plany.forEach(function (p) { if (p.nazwa === w[1]) p.konta.forEach(function (a) { if (pasuje(p, a, r)) l.push({ f: f, p: p, a: a }); }); });
      });
    });
    // inne firmy z promocją: najkorzystniejszy plan danej firmy
    window.EC_FIRMS.forEach(function (f) {
      if (!f.link || !f.logo || l.some(function (k) { return k.f === f; })) return;
      var b = null;
      f.plany.forEach(function (p) { p.konta.forEach(function (a) { if (!pasuje(p, a, r)) return; var k = { f: f, p: p, a: a }, w = wynikPromo(k); if (w != null && (!b || w < b.w)) { b = k; b.w = w; } }); });
      if (b) l.push(b);
    });
    l.forEach(function (k) { var w = wynikPromo(k); if (w != null && (!naj || w < wynikPromo(naj))) naj = k; });
    if (naj) { l.splice(l.indexOf(naj), 1); l.unshift(naj); }
    l = l.slice(0, MAX_FIRM);
    return { l: l, naj: naj };
  }

  var rozm = ROZMIARY[0], lista = listaKont(rozm), konta = lista.l;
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
    $("wKonto").textContent = o.f.nazwa + " " + o.p.nazwa + ", " + kSize(o.a.r);
    promo();
    $("wLimit").textContent = (statyczny() ? "Limit stoi w miejscu: " : wDniu() ? "Limit podnosi się w trakcie dnia: " : "Limit podnosi się na koniec dnia: ") + usd(o.a.dd);
    Array.prototype.forEach.call($("wFirmy").children, function (b, i) { b.setAttribute("aria-pressed", String(konta[i] === o)); });
    Array.prototype.forEach.call($("wRozm").children, function (b) { b.setAttribute("aria-pressed", String(+b.dataset.r === rozm)); });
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

  // promocja wybranej firmy: cena po rabacie, kod i przycisk „Sprawdź” do firmy
  function promo() {
    var f = o.f, p = o.p, a = o.a, kod = p.promoKod || f.kod, el = $("wPromo");
    $("wDok").setAttribute("data-firm", f.nazwa);
    el.innerHTML = (o === lista.naj ? '<span class="w-naj">Najlepsza promocja teraz</span>' : "") +
      (a.promo != null ? "<b>" + usd(a.promo) + "</b> <s>" + usd(a.cena) + "</s>" : "<b>" + usd(a.cena) + "</b>") +
      (kod ? ' · kod <code>' + esc(kod) + '</code> <button type="button" class="w-kopiuj" data-code="' + esc(kod) + '">Kopiuj</button>' : "") +
      (a.promo != null && p.promoDo ? ' <span class="w-do">do ' + esc(new Date(p.promoDo).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "long" })) + "</span>" : "");
    var b = $("wSprawdz");
    if (f.link) {
      b.hidden = false; b.href = f.link; b.rel = (f.partner ? "sponsored " : "") + "noopener";
      if (kod) b.setAttribute("data-schowek", kod); else b.removeAttribute("data-schowek");
    } else b.hidden = true;
  }
  function przyciski() {
    $("wFirmy").innerHTML = konta.map(function (k) { return '<button type="button" aria-label="' + esc(k.f.nazwa) + (k === lista.naj ? ", najlepsza promocja teraz" : "") + '"' + (k === lista.naj ? ' class="naj"' : "") + '><img class="flogo" src="' + esc(k.f.logo) + '" alt="" width="42" height="42"></button>'; }).join("");
  }
  przyciski();
  $("wRozm").innerHTML = ROZMIARY.map(function (r) { return '<button type="button" data-r="' + r + '">' + kSize(r) + "</button>"; }).join("");
  $("wRozm").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || +b.dataset.r === rozm) return;
    var firma = o.f; rozm = +b.dataset.r; lista = listaKont(rozm); konta = lista.l;
    o = konta.filter(function (k) { return k.f === firma; })[0] || konta[0];
    przyciski(); start();
  });
  $("wFirmy").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; o = konta[Array.prototype.indexOf.call($("wFirmy").children, b)]; start(); });
  $("wPromo").addEventListener("click", function (e) {
    var c = e.target.closest("button[data-code]"); if (!c) return;
    var done = function () { c.textContent = "Skopiowano ✓"; setTimeout(function () { c.textContent = "Kopiuj"; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(c.getAttribute("data-code")).then(done, done); else done();
  });
  $("wRyzyko").addEventListener("input", start);
  $("wLosuj").addEventListener("click", function () { ziarno = Math.random() * 1e9 | 0; start(); });
  $("wWarunki").addEventListener("click", function () { window.EC_pokaz([o.f.nazwa, o.p.nazwa, o.a.r].join("|")); });
  if ("ResizeObserver" in window) new ResizeObserver(rozmiar).observe(cv); else window.addEventListener("resize", rozmiar);
  rozmiar(); start();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rozmiar);
})();
