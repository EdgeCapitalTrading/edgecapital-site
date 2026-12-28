/* Wykres na stronie głównej: losowa, uproszczona symulacja konta między limitem straty a celem zysku.
   Założenia mają średnio wynik zerowy (40% trafień, zysk 1,5 raza większy od ryzyka), żeby nie sugerować zarobku. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var cv = $("wPlotno");
  if (!cv || !window.EC_FIRMS) return;
  var x = cv.getContext("2d"), hero = cv.parentNode;
  var spokoj = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DNI = 100, NA_DZIEN = 3, TRAFIENIA = 0.4, ZYSK = 1.5, PROBY = 1000;
  // firmy do wyboru: [firma, plan]; do tego dochodzą firmy z działającą promocją na koncie 50K
  var WYBOR = [["Apex", "EOD"], ["Phidias", "Express to Live"], ["Lucid", "LucidFlex"], ["FTMO Futures", "Growth"], ["Tradeify", "Growth Gauntlet"], ["FundedNext Futures", "Rapid Daily"]];
  var ROZMIARY = [50000], MAX_FIRM = 12;

  var usd = function (n) { var d = n % 1 ? 2 : 0, p = Number(n).toFixed(d).split("."); return "$" + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + (d ? "," + p[1] : ""); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  // cena w walucie firmy (FTMO podaje ceny w euro)
  var kwota = function (f, n) { return f.waluta === "EUR" ? usd(n).replace("$", "€") : usd(n); };
  // reguła konsystencji: piszemy tylko tam, gdzie jest; gdy firma jej nie podaje, mówimy to wprost
  function konsTxt(k) {
    if (!k || /^brak danych/i.test(k)) return "Konsystencja: brak danych";
    if (/nie podaje/i.test(k)) return "Konsystencja: firma nie podaje";
    var m = k.split(" / "), jest = function (t) { return t && t !== "–" && !/^brak/i.test(t); };
    if (m.length < 2) return jest(k) ? "Konsystencja " + k : "";
    var e = jest(m[0]) ? m[0] : "", fu = jest(m[1]) ? m[1] : "";
    if (e && fu) return e === fu ? "Konsystencja " + e + " w ewaluacji i funded" : "Konsystencja " + e + " w ewaluacji, " + fu + " w funded";
    if (e) return "Konsystencja " + e + " w ewaluacji";
    if (fu) return "Konsystencja " + fu + " w funded";
    return "";
  }
  var kSize = function (r) { return r / 1000 + "K"; };
  var doUsd = function (f, n) { return f.waluta === "EUR" ? n * (window.EC_EURUSD || 1) : n; };
  // rynki: futures (CME), forex i CFD, perps (kontrakty bezterminowe)
  // plan pokazywany przy firmie zamiast najtańszego: FTMO 2-Step ma statyczny drawdown i zwrot opłaty
  var PLAN_FIRMY = { "FTMO": "2-Step" };
  var RYNKI = [["futures", "Futures"], ["cfd", "Forex i CFD"], ["perps", "Perps"]];
  var rynekPlanu = function (f, p) { return p.rynek || rynekFirmy(f); };
  var rynekFirmy = function (f) { return /Futures/.test(f.typ) ? "futures" : /CFD/.test(f.typ) ? "cfd" : /bezterminow/i.test(f.typ) ? "perps" : ""; };
  // konto do symulacji: futures mają cel i drawdown w USD, CFD i perps w % (bierzemy pierwszą fazę)
  function konto(p, a) {
    if (a.cena == null) return null;
    if (typeof a.cel === "number" && typeof a.dd === "number") return a.cele ? a : (a.cele = [a.cel], a);
    if (!p.celPct || !p.celPct.length || typeof p.ddPct !== "number") return null;
    var k = {}; for (var c in a) k[c] = a[c];
    k.cele = p.celPct.map(function (c) { return a.r * c / 100; }); k.cel = k.cele[0]; k.dd = a.r * p.ddPct / 100;
    if (typeof p.dzienPct === "number") k.dzien = a.r * p.dzienPct / 100;
    return k;
  }
  // koszt za 1 000 USD drawdownu: cena po rabacie (albo zwykła) i opłata aktywacyjna
  var koszt = function (k) { return (doUsd(k.f, k.a.promo != null ? k.a.promo : k.a.cena) + window.EC_aktywacja(k.p, k.a)) / k.a.dd * 1000; };
  var wynikPromo = function (k) { return k.a.promo == null ? null : koszt(k); };

  function listaKont(r, rynek) {
    var l = [], naj = null;
    if (rynek === "futures") WYBOR.forEach(function (w) {
      window.EC_FIRMS.forEach(function (f) {
        if (f.nazwa === w[0]) f.plany.forEach(function (p) { if (p.nazwa === w[1]) p.konta.forEach(function (a) { var k = a.r === r && konto(p, a); if (k) l.push({ f: f, p: p, a: k }); }); });
      });
    });
    // pozostałe firmy z rynku: plan z promocją o najniższym koszcie, a bez promocji (CFD, perps) po prostu najtańszy na 1 000 USD drawdownu
    window.EC_FIRMS.forEach(function (f) {
      if (!f.plany.some(function (p) { return rynekPlanu(f, p) === rynek; }) || !f.link || !f.logo || l.some(function (k) { return k.f === f; })) return;
      var b = null, bw = 0;
      f.plany.forEach(function (p) { if (rynekPlanu(f, p) === rynek && (!PLAN_FIRMY[f.nazwa] || PLAN_FIRMY[f.nazwa] === p.nazwa)) p.konta.forEach(function (a) {
        var ka = a.r === r && konto(p, a); if (!ka) return;
        var k = { f: f, p: p, a: ka }, w = rynek === "futures" ? wynikPromo(k) : koszt(k);
        if (w != null && (!b || w < bw)) { b = k; bw = w; }
      }); });
      if (b) l.push(b);
    });
    // futures: najlepsza promocja; CFD i perps: najniższy koszt za 1 000 USD drawdownu, z promocją albo bez
    var tani = null;
    if (rynek === "futures") l.forEach(function (k) { var w = wynikPromo(k); if (w != null && (!naj || w < wynikPromo(naj))) naj = k; });
    if (!naj) l.forEach(function (k) { if (!tani || koszt(k) < koszt(tani)) tani = k; });
    if (tani && tani.a.promo != null) { naj = tani; tani = null; }
    var pierwszy = naj || tani;
    if (pierwszy) { l.splice(l.indexOf(pierwszy), 1); l.unshift(pierwszy); }
    return { l: l.slice(0, MAX_FIRM), naj: naj, tani: tani };
  }

  // rozmiar konta na rynku: futures 50K, CFD 100K (tam drawdown wychodzi najtaniej), perps 50K
  var ROZMIAR = { futures: 50000, cfd: 100000, perps: 50000 };
  var rynek = "futures", rozm = ROZMIAR[rynek], lista = listaKont(rozm, rynek), konta = lista.l;
  if (!konta.length) return;

  var o = konta[0], ziarno = Math.random() * 1e9 | 0, bieg, t0 = 0, raf = 0, W = 0, H = 0, lewa = 0, gora = 0, dol = 0, tekst = 0;
  var statyczny = function () { return o.p.dd === "statyczny"; };
  var wDniu = function () { return /intraday/i.test(o.p.ddOpis); };
  // generator liczb losowych z ziarnem (mulberry32)
  function los(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // kolejne fazy: po celu fazy 1 saldo i limit startują od nowa z celem fazy 2
  function przebieg(z, ryzyko) {
    var r = los(z), cele = o.a.cele, fz = 0, s = 0, szczyt = 0, limit = -o.a.dd, p = [{ s: s, l: limit, f: 0 }], wynik = "";
    for (var i = 1; i <= DNI * NA_DZIEN && !wynik; i++) {
      s += r() < TRAFIENIA ? ryzyko * ZYSK : -ryzyko;
      if (s <= limit) { s = limit; wynik = "strata"; } else if (s >= cele[fz]) { s = cele[fz]; if (fz === cele.length - 1) wynik = "cel"; }
      p.push({ s: s, l: limit, f: fz });
      if (!wynik && s >= cele[fz]) { fz++; s = 0; szczyt = 0; limit = -o.a.dd; p.push({ s: 0, l: limit, f: fz, start: 1 }); continue; }
      if (!wynik && !statyczny() && (wDniu() || i % NA_DZIEN === 0)) { szczyt = Math.max(szczyt, s); limit = Math.max(limit, szczyt - o.a.dd); }
    }
    return { p: p, wynik: wynik };
  }

  function rysuj(krok) {
    var W0 = bieg.p, n0 = W0.length - 1, i0 = Math.min(n0, krok), fz = W0[Math.floor(i0)].f, st = 0;
    while (W0[st].f !== fz) st++;
    var P = W0.slice(st).filter(function (q) { return q.f === fz; }), n = P.length - 1, i = Math.min(n, i0 - st), tel = W < 820, cel = o.a.cele[fz];
    var g = tel ? gora : H * 0.17, Y = function (v) { return g + (cel - v) / (cel + o.a.dd) * (dol - g); };
    var x0 = tel ? 0 : lewa, zakres = Math.max(24, i * 1.02), X = function (j) { return x0 + (W * (tel ? 0.82 : 0.86) - x0) * j / zakres; };
    var f = Math.floor(i), A = P[f], B = P[Math.min(n, f + 1)], s = A.s + (B.s - A.s) * (i - f), xx = X(i), j, fazy = o.a.cele.length, zal = i >= n && st + n < n0; // zal: faza zaliczona, dalej jest kolejna
    x.clearRect(0, 0, W, H);
    x.fillStyle = "#fff"; x.fillRect(x0, Y(cel) - 3, W - x0, 3);
    x.beginPath(); x.moveTo(0, H); var y0 = tel ? Y(P[0].l) : Math.max(Y(P[0].l), tekst); x.lineTo(0, y0); if (!tel) { x.lineTo(x0, y0); x.lineTo(x0, Y(P[0].l)); }
    for (j = 1; j <= f; j++) { x.lineTo(X(j), Y(P[j - 1].l)); x.lineTo(X(j), Y(P[j].l)); }
    x.lineTo(W, Y(A.l)); x.lineTo(W, H); x.fillStyle = "#24497d"; x.fill();
    x.beginPath(); for (j = 0; j <= f; j++) x.lineTo(X(j), Y(P[j].s)); x.lineTo(xx, Y(s));
    x.strokeStyle = "#fff"; x.lineWidth = tel ? 4 : 6; x.lineJoin = x.lineCap = "round"; x.stroke();
    x.beginPath(); x.arc(xx, Y(s), tel ? 9 : 13, 0, 7); x.fillStyle = i < n ? "#0b1f3a" : zal || bieg.wynik === "cel" ? "#34d399" : bieg.wynik ? "#ff7a6b" : "#0b1f3a"; x.fill(); x.lineWidth = 4; x.stroke();
    x.font = '600 15px "Instrument Sans",sans-serif'; x.fillStyle = "#fff"; x.textAlign = "right";
    x.fillText((fazy > 1 ? "Faza " + (fz + 1) + ": cel " : "Cel zysku ") + usd(cel), W - 18, Y(cel) - 12); x.fillText("Limit straty", W - 18, Y(A.l) + 24);
    var koniec = i0 >= n0, d = Math.max(1, Math.ceil((i0 - fz) / NA_DZIEN)), akt = window.EC_aktywacja(o.p, o.a), cena = kwota(o.f, o.a.promo != null ? o.a.promo : o.a.cena);
    $("wStan").textContent = koniec && bieg.wynik === "cel" ? "Zaliczone w " + d + ". dniu" : koniec && bieg.wynik === "strata" ? "Konto stracone w " + d + ". dniu" : (Math.round(s) < 0 ? "−" : "+") + usd(Math.abs(Math.round(s)));
    $("wOpis").textContent = koniec && bieg.wynik ? "Koszt podejścia: " + cena + (bieg.wynik === "cel" && akt ? " i " + usd(akt) + " aktywacji" : "") : (fazy > 1 ? "Faza " + (fz + 1) + ", dzień " : "Dzień ") + d + ", do limitu zostało " + usd(Math.max(0, Math.round(s - A.l)));
    if (zal) { $("wStan").textContent = "Faza " + (fz + 1) + " zaliczona"; $("wOpis").textContent = "w " + d + ". dniu, teraz faza " + (fz + 2); }
    return koniec;
  }
  // po zaliczonej fazie wykres zatrzymuje się na chwilę z zielonym kółkiem
  function klatka(t) {
    raf = 0; if (!t0) t0 = t;
    var k = (t - t0) / 90, P = bieg.p, PAUZA = 10;
    for (var j = 1; j < P.length; j++) if (P[j].start) { if (k <= j - 1) break; k = k < j - 1 + PAUZA ? j - 1 : k - PAUZA; }
    if (!rysuj(k)) raf = requestAnimationFrame(klatka);
  }

  function start() {
    ziarno = Math.random() * 1e9 | 0; // każda zmiana (firma, rynek, ryzyko, ponowne uruchomienie) to nowe losowanie
    var suw = $("wRyzyko"), mx = o.a.dzien ? Math.max(50, Math.floor(o.a.dzien / NA_DZIEN / 50) * 50) : 600;
    suw.max = mx; if (+suw.value > mx) suw.value = mx;
    var ryzyko = +suw.value, ok = 0;
    bieg = przebieg(ziarno, ryzyko);
    for (var i = 0; i < PROBY; i++) ok += przebieg(i * 7919 + 1, ryzyko).wynik === "cel";
    $("wSzanse").textContent = "Przy tych ustawieniach cel osiąga około " + Math.round(ok / PROBY * 100) + " na 100 symulacji.";
    $("wRyzykoT").textContent = "Ryzyko na transakcję: " + usd(ryzyko);
    $("wKonto").textContent = o.f.nazwa + " " + o.p.nazwa.replace(/ \(\d-Step\)/, "") + ", " + kSize(o.a.r) + (o.a.cele.length > 1 ? ", " + o.a.cele.length + " fazy" : "");
    $("wKonto").title = $("wKonto").textContent;
    promo();
    $("wKons").textContent = konsTxt(o.p.kons);
    $("wLimit").textContent = "Drawdown " + usd(o.a.dd) + ", " + (statyczny() ? "statyczny" : wDniu() ? "trailing w trakcie dnia" : "trailing na koniec dnia");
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
    gora = lead.bottom - r.top + 52; tekst = lead.bottom - r.top + 20;
    dol = hero.querySelector(".w-stan").getBoundingClientRect().top - r.top - (W < 820 ? 34 : 14);
    if (bieg && !raf) rysuj(1e4);
  }

  // promocja wybranej firmy: cena po rabacie i „Sprawdź” do naszej strony firmy (tam kod, warunki i zakup)
  function promo() {
    var f = o.f, a = o.a;
    $("wDok").setAttribute("data-firm", f.nazwa);
    $("wPromo").innerHTML = (o === lista.naj ? '<span class="w-naj">Najlepsza promocja teraz</span> ' : o === lista.tani ? '<span class="w-naj">Najniższy koszt teraz</span> ' : "") +
      (a.promo != null ? "<b>" + kwota(f, a.promo) + "</b> <s>" + kwota(f, a.cena) + "</s>" : "<b>" + kwota(f, a.cena) + "</b>") + (o.p.abonament ? " / mies." : "");
    $("wSprawdz").href = "opinie/" + f.nazwa.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".html";
  }
  function przyciski() {
    $("wFirmy").innerHTML = konta.map(function (k) { return '<button type="button" aria-label="' + esc(k.f.nazwa) + (k === lista.naj ? ", najlepsza promocja teraz" : "") + '"' + (k === lista.naj ? ' class="naj"' : "") + '><img class="flogo" src="' + esc(k.f.logo) + '" alt="" width="42" height="42"></button>'; }).join("");
    strony();
  }
  // kropki zamiast paska przewijania: jedna kropka na każdą stronę logotypów, które mieszczą się w pasku
  var fl = $("wFirmy"), ws = $("wStrony"), naStr = 1, ileStr = 1;
  function strony() {
    var b = fl.children[0]; if (!b) return;
    var krok = b.getBoundingClientRect().width + 6;
    // najwyżej 4 logotypy na stronę; szerokość paska stała na każdym rynku, żeby opis konta nie przesuwał się,
    // gdy firm jest mniej, i tylko na całe logotypy, bez uciętych na brzegu
    var dok = $("wDok"), cs = getComputedStyle(dok), wolne = dok.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    naStr = Math.max(1, Math.min(4, Math.floor(wolne / krok)));
    fl.style.maxWidth = fl.style.width = (naStr * krok) + "px";
    ileStr = Math.ceil(fl.children.length / naStr);
    ws.innerHTML = ileStr > 1 ? Array.apply(null, { length: ileStr }).map(function (_, i) { return '<button type="button" aria-label="Strona ' + (i + 1) + ' z ' + ileStr + '"></button>'; }).join("") : "";
    kropka();
  }
  function kropka() {
    var krok = fl.children[0] ? fl.children[0].getBoundingClientRect().width + 6 : 1;
    var s = Math.min(ileStr - 1, Math.round(fl.scrollLeft / (krok * naStr)));
    if (fl.scrollLeft + fl.clientWidth >= fl.scrollWidth - 2) s = ileStr - 1;
    Array.prototype.forEach.call(ws.children, function (d, i) { d.setAttribute("aria-current", String(i === s)); });
  }
  ws.addEventListener("click", function (e) {
    var d = e.target.closest("button"); if (!d) return;
    var i = Array.prototype.indexOf.call(ws.children, d), c = fl.children[i * naStr];
    fl.scrollTo({ left: c ? c.offsetLeft - fl.children[0].offsetLeft : 0, behavior: "smooth" });
  });
  fl.addEventListener("scroll", kropka, { passive: true });
  window.addEventListener("resize", strony);
  przyciski();
  $("wRynki").innerHTML = RYNKI.map(function (m) { return '<button type="button" data-r="' + m[0] + '"' + (m[0] === "perps" ? ' title="Perps, czyli kontrakty bezterminowe (perpetual futures)"' : "") + ">" + m[1] + "</button>"; }).join("");
  var rynkiPrzyciski = function () { Array.prototype.forEach.call($("wRynki").children, function (b) { b.setAttribute("aria-pressed", String(b.dataset.r === rynek)); b.hidden = !listaKont(ROZMIAR[b.dataset.r], b.dataset.r).l.length; }); };
  rynkiPrzyciski();
  $("wRynki").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || b.dataset.r === rynek) return;
    rynek = b.dataset.r; rozm = ROZMIAR[rynek]; lista = listaKont(rozm, rynek); konta = lista.l; o = konta[0];
    rynkiPrzyciski(); przyciski(); start();
  });
  $("wFirmy").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; o = konta[Array.prototype.indexOf.call($("wFirmy").children, b)]; start(); });

  $("wRyzyko").addEventListener("input", start);
  $("wLosuj").addEventListener("click", start);
  if ("ResizeObserver" in window) new ResizeObserver(rozmiar).observe(cv); else window.addEventListener("resize", rozmiar);
  rozmiar(); start();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rozmiar);
})();
