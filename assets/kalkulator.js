/* Kalkulator konta futures: wielkość pozycji i szanse na zaliczenie. Dane kont: assets/firms.js. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  };
  var fmt = function (n, d) { return Number(n).toLocaleString("pl-PL", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0, useGrouping: "always" }); };
  var usd = function (n) { return "$" + fmt(n, n % 1 ? 2 : 0).replace(/\s/g, "\u00a0"); };
  var kSize = function (r) { return fmt(r / 1000) + "K"; };
  var slug = function (n) { return n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  var odmiana = function (n, jeden, kilka, wiele) {
    return n === 1 ? jeden : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? kilka : wiele;
  };

  // pkt: wartość w USD jednej jednostki stopa na kontrakcie mini (mikro = 1/10); specyfikacje CME Group
  var INSTR = [
    { id: "NQ", mikro: "MNQ", n: "Nasdaq 100", pkt: 20, j: "punkty", krok: 0.25, stop: 40 },
    { id: "ES", mikro: "MES", n: "S&P 500", pkt: 50, j: "punkty", krok: 0.25, stop: 10 },
    { id: "YM", mikro: "MYM", n: "Dow Jones", pkt: 5, j: "punkty", krok: 1, stop: 80 },
    { id: "RTY", mikro: "M2K", n: "Russell 2000", pkt: 50, j: "punkty", krok: 0.1, stop: 8 },
    { id: "GC", mikro: "MGC", n: "złoto", pkt: 100, j: "USD na uncji", krok: 0.1, stop: 10 },
    { id: "CL", mikro: "MCL", n: "ropa WTI", pkt: 1000, j: "USD na baryłce", krok: 0.01, stop: 0.4 },
    { id: "6E", mikro: "M6E", n: "EUR/USD", pkt: 12.5, j: "pipsy", krok: 0.5, stop: 20 },
    { id: "6B", mikro: "M6B", n: "GBP/USD", pkt: 6.25, j: "pipsy", krok: 1, stop: 20 },
    { id: "6A", mikro: "M6A", n: "AUD/USD", pkt: 10, j: "pipsy", krok: 0.5, stop: 15 }
  ];
  var firmy = (window.EC_FIRMS || []).filter(function (f) {
    return f.plany.some(function (p) { return p.konta.some(function (a) { return a.kontr; }); });
  });
  var st = { f: firmy[0], p: firmy[0].plany[0], a: null, sort: "nazwa", wszystkie: false, otwarte: {} };
  var ryzykoReczne = false, wyniki = [], bieg = 0, czeka;

  function blisko(p, r) { return p.konta.reduce(function (b, a) { return Math.abs(a.r - r) < Math.abs(b.r - r) ? a : b; }); }
  function liczba(id) { var v = parseFloat(String($(id).value).replace(",", ".")); return isFinite(v) && v > 0 ? v : 0; }
  function instr() { return INSTR.filter(function (i) { return i.id === $("kInstr").value; })[0]; }
  function cena(a) { return a.promo != null ? a.promo : a.cena; }

  /* ---------- Ograniczenia konta ---------- */
  function pole(f, p, k) { return p[k] || f[k] || ""; }
  // "40% / brak" -> [ewaluacja, funded]
  function konsystencja(p) {
    var t = (p.kons || "").split(" / ");
    if (t.length < 2) return ["", "firma nie podaje"];
    return t.map(function (x) { return x.replace(" dziennie", "").replace("Brak", "brak"); });
  }
  function najlepszyDzien(x) { return /%/.test(x) ? "najlepszy dzień to max " + x + " zysku" : x; }
  function skrotOgr(p, a, bezDnia) { // najważniejsze, widoczne od razu
    var k = konsystencja(p), min = parseInt(p.minDni, 10) || 0, out = [];
    if (typeof a.cel === "number") {
      if (/%/.test(k[0])) out.push("Konsystencja " + k[0]);
      if (typeof a.dzien === "number" && !bezDnia) out.push("Limit dzienny " + usd(a.dzien));
      if (p.limitDni) out.push(p.limitDni + " dni na zaliczenie");
      if (min > 1) out.push("Min. " + min + " " + odmiana(min, "dzień", "dni", "dni"));
    }
    if (p.tylkoMikro) out.push("Tylko mikro");
    if (/%/.test(k[1])) out.push("W funded konsystencja " + k[1]);
    return out.length ? '<ul class="kogr-s">' + out.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "";
  }
  function listaOgr(f, p, a) {
    var k = konsystencja(p), min = p.minDni, ew = typeof a.cel === "number";
    var dzien = typeof a.dzien === "number" ? usd(a.dzien) : a.dzien || "brak";
    var minTxt = /^0 \(/.test(min) ? min.replace(/^0 \((.*)\)$/, "brak, $1") : min === "0" ? "brak"
      : /^\d+$/.test(min) ? min + " " + odmiana(+min, "dzień", "dni", "dni")
      : /z zyskiem/.test(min) ? min + " (liczymy jako dni handlu)" : min;
    var blok = function (tytul, r) {
      return "<div><h3>" + tytul + "</h3><dl>" + r.filter(function (x) { return x[1]; }).map(function (x) {
        return "<div><dt>" + x[0] + "</dt><dd>" + esc(x[1]) + "</dd></div>";
      }).join("") + "</dl></div>";
    };
    var reszta = [
      ["Konsystencja w funded", najlepszyDzien(k[1])],
      ["Wypłata", pole(f, p, "wyplata")],
      ["Newsy", pole(f, p, "newsy")],
      ["Trzymanie przez noc", pole(f, p, "noc")],
      ["Limit kontraktów", p.tylkoMikro ? a.kontr * 10 + " mikro, bez mini" : a.kontr + " mini albo " + a.kontr * 10 + " mikro"],
      ["Brak aktywności", pole(f, p, "nieakt")],
      ["Czas trzymania", pole(f, p, "inne")]
    ];
    return '<div class="kogr' + (ew ? "" : " jedna") + '">' + (ew ? blok("Uwzględnione w szansie", [
      ["Drawdown", usd(a.dd) + ", " + p.ddOpis.replace("Trailing", "trailing").replace("Statyczny", "statyczny")],
      ["Limit dzienny", dzien],
      ["Konsystencja w ewaluacji", najlepszyDzien(k[0])],
      ["Minimum dni", minTxt],
      ["Limit czasu", p.limitDni ? p.limitDni + " dni kalendarzowych" : p.limitDni === 0 ? "brak" : "firma nie podaje"]
    ]) + blok("Poza szansą, weź pod uwagę", reszta) : blok("Zasady konta", [["Limit dzienny", dzien]].concat(reszta))) +
      (p.uwaga ? '<p class="uwaga">' + esc(p.uwaga) + "</p>" : "") + "</div>";
  }

  /* ---------- 1. Konto ---------- */
  function seg(id, items, active) {
    $(id).innerHTML = items.map(function (x) {
      return '<button type="button" data-v="' + esc(x[0]) + '" aria-pressed="' + (String(x[0]) === String(active)) + '">' + esc(x[1]) + "</button>";
    }).join("");
  }
  function ustaw(f, p, r) {
    st.f = f; st.p = p; st.a = blisko(p, r || (st.a ? st.a.r : 50000));
    $("kFirma").value = f.nazwa;
    seg("kPlan", f.plany.map(function (x) { return [x.nazwa, x.nazwa]; }), p.nazwa);
    seg("kRozmiar", p.konta.map(function (x) { return [x.r, kSize(x.r)]; }), st.a.r);
    var a = st.a, dzien = typeof a.dzien === "number" ? usd(a.dzien) : a.dzien || "brak";
    var fakty = [
      ["Cel zysku", typeof a.cel === "number" ? usd(a.cel) : "bez ewaluacji", ""],
      ["Max drawdown", usd(a.dd), p.ddOpis],
      ["Limit dzienny", dzien, ""],
      ["Limit kontraktów", p.tylkoMikro ? a.kontr * 10 + " mikro" : a.kontr + " mini", p.tylkoMikro ? "tylko mikro" : "albo " + a.kontr * 10 + " mikro"],
      ["Cena", a.cena == null ? "u firmy" : usd(cena(a)), a.cena == null ? "" : a.promo != null ? "z kodem " + (p.promoKod || f.kod) + (p.promoMies ? ", pierwszy miesiąc" : "") : p.abonament ? "miesięcznie" : "katalogowa"]
    ];
    $("kFakty").innerHTML = fakty.map(function (x) {
      return "<div><dt>" + x[0] + "</dt><dd>" + esc(x[1]) + (x[2] ? "<small>" + esc(x[2]) + "</small>" : "") + "</dd></div>";
    }).join("");
    $("kOgrSkrot").innerHTML = skrotOgr(p, a, true);
    $("kOgrLista").innerHTML = listaOgr(f, p, a);
    var q = "firma=" + encodeURIComponent(f.nazwa) + "&plan=" + encodeURIComponent(p.nazwa) + "&r=" + a.r;
    $("kLinki").innerHTML = '<a href="../?' + q + '">Zobacz konto w porównywarce</a><a href="../opinie/' + slug(f.nazwa) + '.html">Pełne reguły ' + esc(f.nazwa) + "</a>";
    if (!ryzykoReczne) $("kRyzyko").value = Math.round(a.dd / 10 / 5) * 5; // na start 10% drawdownu
    try { history.replaceState(null, "", "?" + q + location.hash); } catch (e) { /* plik otwarty z dysku */ }
    licz();
  }

  /* ---------- 2. Pozycja ---------- */
  function pozycja() {
    var i = instr(), stop = liczba("kStop"), ryzyko = liczba("kRyzyko"), naMikro = i.pkt / 10 * stop;
    if (!naMikro || !ryzyko) return null;
    var chce = Math.floor(ryzyko / naMikro + 1e-9), max = st.a.kontr * 10, n = Math.min(chce, max);
    return { i: i, naMikro: naMikro, ryzyko: ryzyko, n: n, limit: chce > max, realne: n * naMikro };
  }
  // ile strat z rzędu mieści się przed progiem (dojście do progu = złamanie reguły)
  function straty(prog, ryzyko) { return Math.max(0, Math.ceil(prog / ryzyko - 1e-9) - 1); }
  function wiersz(nazwa, wartosc, opis) {
    return "<div><dt>" + nazwa + "</dt><dd>" + wartosc + (opis ? "<small>" + opis + "</small>" : "") + "</dd></div>";
  }
  function pokazPozycje(x) {
    var a = st.a, i = instr();
    $("kStopJ").textContent = i.j;
    if (!x) {
      $("kWynik").textContent = "–"; $("kWynikOpis").textContent = "Podaj stop i ryzyko większe od zera.";
      $("kWiersze").innerHTML = ""; $("kUwaga").hidden = true; return;
    }
    if (!x.n) {
      $("kWynik").textContent = "Brak pozycji";
      $("kWynikOpis").textContent = "Jeden " + i.mikro + " przy tym stopie ryzykuje " + usd(x.naMikro) + ". Zmniejsz stop albo zwiększ ryzyko.";
      $("kWiersze").innerHTML = ""; $("kUwaga").hidden = true; return;
    }
    var mini = st.p.tylkoMikro ? 0 : Math.floor(x.n / 10), reszta = x.n - mini * 10;
    $("kWynik").textContent = x.n + " " + i.mikro;
    $("kWynikOpis").textContent = "Ryzyko " + usd(x.realne) + ", czyli " + fmt(x.realne / a.dd * 100, 1) + "% drawdownu." +
      (mini ? " To samo co " + mini + " " + i.id + (reszta ? " i " + reszta + " " + i.mikro : "") + "." : "");
    var wd = straty(a.dd, x.realne), rows = [];
    var strat = function (n) { return n + " " + odmiana(n, "strata", "straty", "strat") + " z rzędu"; };
    if (typeof a.dzien === "number") {
      var d = straty(a.dzien, x.realne);
      rows.push(wiersz("Limit dzienny " + usd(a.dzien), d < wd ? "wytrzyma " + strat(d) : "nie ogranicza", d < wd ? "kolejna tego samego dnia go przekroczy" : "wcześniej skończy się drawdown"));
    }
    rows.push(wiersz("Drawdown " + usd(a.dd), "wytrzyma " + strat(wd), "kolejna zamyka konto"));
    if (typeof a.cel === "number") {
      var rr = liczba("kRR") || 2, w = Math.ceil(a.cel / (x.realne * rr) - 1e-9);
      rows.push(wiersz("Cel zysku " + usd(a.cel), w + " " + odmiana(w, "zysk", "zyski", "zysków") + " po " + usd(x.realne * rr), "przy zysku " + fmt(rr, rr % 1 ? 1 : 0) + " razy większym od ryzyka"));
    }
    $("kWiersze").innerHTML = rows.join("");
    var u = x.limit ? "Pozycję ograniczył limit konta: " + (st.p.tylkoMikro ? "" : a.kontr + " mini albo ") + a.kontr * 10 + " mikro."
      : typeof a.dzien === "number" && x.realne >= a.dzien ? "Jedna strata wyczerpuje cały limit dzienny. Zejdź z ryzykiem poniżej " + usd(a.dzien) + "."
      : wd < 5 ? "To agresywne ryzyko. Bezpieczniejszy start to 5–10% drawdownu na transakcję." : "";
    $("kUwaga").hidden = !u; $("kUwaga").textContent = u;
  }

  /* ---------- 3. Szanse: symulacja Monte Carlo ---------- */
  function los(ziarno) { // mulberry32: stałe ziarno, więc te same dane dają zawsze ten sam wynik
    return function () {
      ziarno = ziarno + 0x6D2B79F5 | 0;
      var t = Math.imul(ziarno ^ ziarno >>> 15, 1 | ziarno);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // Wynik: p (szansa), transakcje i dni do zaliczenia, koszt (średnio do zaliczenia, null bez ceny)
  function symuluj(p, a, ryzyko, wr, rr, naDzien) {
    var proby = ryzyko / a.dd < 0.04 ? 2500 : 10000, rnd = los(20261222);
    var trailing = p.dd === "trailing", eod = trailing && !/intraday|RT/.test(p.ddOpis);
    var limit = typeof a.dzien === "number" ? a.dzien : Infinity;
    var kons = /^\s*(\d+)%/.exec(p.kons || ""); kons = kons ? kons[1] / 100 : 0;
    var minDni = parseInt(p.minDni, 10) || 0;
    var maxDni = p.limitDni ? Math.floor(p.limitDni * 5 / 7) : Infinity; // dni kalendarzowe -> dni handlu
    var zal = 0, tr = 0, dni = 0, oplaty = 0, poCzasie = 0, c = cena(a);
    for (var s = 0; s < proby; s++) {
      var saldo = 0, prog = -a.dd, najlepszy = 0, t = 0, d = 0, koniec = false;
      while (!koniec && t < 3000 && d < maxDni) {
        var dzis = 0; d++;
        for (var k = 0; k < naDzien && !koniec; k++) {
          if (dzis - ryzyko <= -limit) break; // kolejna strata złamałaby limit dzienny, więc koniec na dziś
          t++;
          var w = rnd() < wr ? ryzyko * rr : -ryzyko;
          saldo += w; dzis += w;
          if (saldo <= prog) koniec = true;
          else if (trailing && !eod) prog = Math.max(prog, Math.min(saldo - a.dd, 0));
          if (!koniec && saldo >= a.cel && d >= minDni && (!kons || Math.max(najlepszy, dzis) <= kons * saldo)) { koniec = true; zal++; tr += t; dni += d; }
        }
        najlepszy = Math.max(najlepszy, dzis);
        if (eod) prog = Math.max(prog, Math.min(saldo - a.dd, 0));
      }
      if (!koniec && d >= maxDni) poCzasie++;
      oplaty += p.abonament ? c + (p.promoMies ? a.cena : c) * (Math.ceil(d / 21) - 1) : c;
    }
    return { p: zal / proby, poCzasie: poCzasie / proby, tr: zal ? tr / zal : 0, dni: zal ? dni / zal : 0,
      koszt: c != null && zal ? oplaty / zal + window.EC_aktywacja(p, a) : null };
  }
  // Gdy jedna strata wyczerpuje limit dzienny, takim ryzykiem nie da się handlować.
  // Liczymy wtedy dla 90% limitu, a strona pokazuje obniżone ryzyko i powód.
  function szanse(p, a, ryzyko, wr, rr, naDzien) {
    var r = typeof a.dzien === "number" && ryzyko >= a.dzien - 0.01 ? Math.floor(a.dzien * 0.9 / 10) * 10 : ryzyko;
    var w = symuluj(p, a, r, wr, rr, naDzien);
    w.ryzyko = r; w.obnizone = r < ryzyko;
    return w;
  }
  function kosztTxt(w, a) {
    if (a.cena == null) return "cena u firmy";
    return w.koszt == null ? "–" : usd(Math.round(w.koszt));
  }
  function szansaTxt(x) { return x > 0 && x < 0.01 ? "poniżej 1%" : fmt(x * 100) + "%"; }

  function pokazSzanse(x) {
    var a = st.a, p = st.p, moj = ++bieg;
    var wr = Math.min(liczba("kWR"), 99) / 100, rr = liczba("kRR"), naDzien = Math.max(1, Math.min(20, Math.round(liczba("kDzien")) || 1));
    var ryzyko = x && x.n ? x.realne : liczba("kRyzyko"), edge = wr * rr - (1 - wr);
    var ok = wr > 0 && rr > 0 && ryzyko > 0;
    $("kSzansaDla").textContent = [st.f.nazwa, p.nazwa, kSize(a.r)].join(" ") + (ryzyko ? ", ryzyko " + usd(ryzyko) + " na transakcję" : "");
    var ew = typeof a.cel === "number";
    var w = ok && ew ? szanse(p, a, ryzyko, wr, rr, naDzien) : null;
    $("kSzansa").textContent = w ? szansaTxt(w.p) : "–";
    $("kKoszt").textContent = w ? kosztTxt(w, a) : "–";
    $("kProby").textContent = w && w.p ? "średnio " + fmt(1 / w.p, 1) + " " + (Math.round(10 / w.p) === 10 ? "próba" : "próby") + (window.EC_aktywacja(p, a) ? ", w tym aktywacja " + usd(window.EC_aktywacja(p, a)) : "") : "";
    $("kCzas").textContent = w && w.p ? Math.round(w.tr) + " " + odmiana(Math.round(w.tr), "transakcja", "transakcje", "transakcji") : "–";
    $("kCzasOpis").textContent = w && w.p ? "około " + Math.max(1, Math.round(w.dni)) + " " + odmiana(Math.max(1, Math.round(w.dni)), "dzień", "dni", "dni") + " handlu" : "";
    $("kEdge").textContent = !ok ? "Podaj win rate, R:R i ryzyko większe od zera."
      : !ew ? "To konto jest od razu funded, więc nie ma ewaluacji do zaliczenia. Porównanie poniżej pokazuje konta z ewaluacją."
      : w.obnizone ? "Strata " + usd(ryzyko) + " wyczerpałaby cały limit dzienny " + usd(a.dzien) + ". Dlatego wynik liczymy dla ryzyka " + usd(w.ryzyko) + "."
      : edge <= 0 ? "Przy takim win rate i R:R system średnio traci (" + fmt(edge, 2) + " R na transakcję). Zaliczenie to wtedy kwestia szczęścia."
      : "Twój system zarabia średnio " + fmt(edge, 2) + " R na transakcję, czyli około " + usd(Math.round(edge * ryzyko)) + ".";
    if (w && w.poCzasie >= 0.05) $("kEdge").textContent += " W " + fmt(w.poCzasie * 100) + "% prób zabrakło czasu, bo na zaliczenie jest " + p.limitDni + " dni. Więcej transakcji dziennie albo większe ryzyko skraca czas, ale większe ryzyko szybciej zamyka konto.";
    $("kRanking").hidden = !ok;
    if (!ok) return;

    // te same założenia dla innych firm: ryzyko to zawsze ten sam procent drawdownu
    var pct = ryzyko / a.dd, lista = [];
    firmy.forEach(function (f) { f.plany.forEach(function (q) { q.konta.forEach(function (b) {
      if (b.kontr && b.r === a.r && typeof b.cel === "number") lista.push({ f: f, p: q, a: b });
    }); }); });
    $("kRankOpis").textContent = "Konta " + kSize(a.r) + " przy ryzyku " + fmt(pct * 100, 1) + "% drawdownu na transakcję, win rate " + fmt(wr * 100) + "% i R:R " + fmt(rr, rr % 1 ? 1 : 0) + ".";
    wyniki = [];
    (function dalej() { // po kilka kont naraz, żeby strona nie przycinała
      if (moj !== bieg) return;
      lista.splice(0, 4).forEach(function (k) { k.w = szanse(k.p, k.a, k.a.dd * pct, wr, rr, naDzien); wyniki.push(k); });
      if (lista.length) setTimeout(dalej, 0); else ranking();
    })();
  }
  function ranking() {
    var koszt = function (k) { return k.w.koszt == null ? Infinity : k.w.koszt; };
    var l = wyniki.slice().sort(function (x, y) {
      if (st.sort === "nazwa") return (x.f.nazwa + " " + x.p.nazwa).localeCompare(y.f.nazwa + " " + y.p.nazwa, "pl");
      var s = y.w.p - x.w.p, c = koszt(x) === koszt(y) ? 0 : koszt(x) - koszt(y);
      return st.sort === "koszt" ? c || s : s || c;
    });
    var moje = l.filter(function (k) { return k.a === st.a; })[0];
    var widac = st.wszystkie ? l : l.slice(0, 6);
    if (moje && widac.indexOf(moje) < 0) widac = widac.concat([moje]);
    $("kLista").innerHTML = widac.map(function (k) {
      var id = [k.f.nazwa, k.p.nazwa, k.a.r].join("|"), otw = !!st.otwarte[id];
      return '<tr class="' + (k === moje ? "moje" : "") + '"><td class="nr">' + (st.sort === "nazwa" ? "" : l.indexOf(k) + 1) + '</td><th scope="row"><button type="button" data-k="' + esc(id) + '">' +
        esc(k.f.nazwa + " " + k.p.nazwa) + (k === moje ? ' <span class="twoje">wybrane</span>' : "") + "</button><small>cel " + usd(k.a.cel) + ", drawdown " + usd(k.a.dd) + " " + (k.p.dd === "statyczny" ? "statyczny" : k.p.ddOpis.replace("Trailing", "trailing")) + "</small>" +
        (k.w.obnizone ? '<small class="obn">ryzyko obniżone do ' + usd(k.w.ryzyko) + ", bo limit dzienny to " + usd(k.a.dzien) + "</small>" : "") + skrotOgr(k.p, k.a) +
        '<button type="button" class="kogr-b" data-o="' + esc(id) + '" aria-expanded="' + otw + '">Wszystkie ograniczenia</button></th>' +
        '<td class="sz"><b>' + szansaTxt(k.w.p) + '</b><span class="pasek"><i style="width:' + (k.w.p * 100).toFixed(1) + '%"></i></span></td><td class="ko">' + kosztTxt(k.w, k.a) + (window.EC_aktywacja(k.p, k.a) ? "<small>z aktywacją " + usd(window.EC_aktywacja(k.p, k.a)) + "</small>" : "") + "</td></tr>" +
        '<tr class="kogr-w' + (k === moje ? " moje" : "") + '"' + (otw ? "" : " hidden") + '><td colspan="4">' + listaOgr(k.f, k.p, k.a) + "</td></tr>";
    }).join("");
    $("kWszystkie").hidden = l.length <= 6;
    $("kWszystkie").textContent = st.wszystkie ? "Pokaż mniej" : "Pokaż wszystkie (" + l.length + ")";
    seg("kSort", [["nazwa", "Alfabetycznie"], ["szansa", "Według szansy"], ["koszt", "Według kosztu"]], st.sort);
  }

  function licz() {
    var x = pozycja();
    pokazPozycje(x);
    clearTimeout(czeka);
    czeka = setTimeout(function () { pokazSzanse(x); }, 150);
  }

  /* ---------- Zdarzenia i start ---------- */
  function znajdz(n) { return firmy.filter(function (f) { return f.nazwa === n; })[0]; }
  function planPo(f, n) { return f.plany.filter(function (p) { return p.nazwa === n; })[0] || f.plany[0]; }
  function nowyInstr() { var i = instr(); $("kStop").value = i.stop; $("kStop").step = i.krok; licz(); }
  $("kFirma").innerHTML = firmy.map(function (f) { return "<option>" + esc(f.nazwa) + "</option>"; }).join("");
  $("kInstr").innerHTML = INSTR.map(function (i) { return '<option value="' + i.id + '">' + i.id + " / " + i.mikro + " · " + esc(i.n) + "</option>"; }).join("");
  $("kStop").step = INSTR[0].krok;
  $("kFirma").addEventListener("change", function () { var f = znajdz(this.value); ustaw(f, f.plany[0]); });
  $("kPlan").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    ustaw(st.f, planPo(st.f, b.dataset.v)); $("kPlan").querySelector('[aria-pressed="true"]').focus();
  });
  $("kRozmiar").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    ustaw(st.f, st.p, +b.dataset.v); $("kRozmiar").querySelector('[aria-pressed="true"]').focus();
  });
  $("kInstr").addEventListener("change", nowyInstr);
  $("kRyzyko").addEventListener("input", function () { ryzykoReczne = true; });
  ["kStop", "kRyzyko", "kWR", "kRR", "kDzien"].forEach(function (id) { $(id).addEventListener("input", licz); });
  $("kSort").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    st.sort = b.dataset.v; ranking(); $("kSort").querySelector('[aria-pressed="true"]').focus();
  });
  $("kWszystkie").addEventListener("click", function () { st.wszystkie = !st.wszystkie; ranking(); });
  $("kLista").addEventListener("click", function (e) {
    var o = e.target.closest("button[data-o]");
    if (o) {
      var otw = st.otwarte[o.dataset.o] = !st.otwarte[o.dataset.o];
      o.setAttribute("aria-expanded", otw); o.closest("tr").nextElementSibling.hidden = !otw;
      return;
    }
    var b = e.target.closest("button[data-k]"); if (!b) return;
    var t = b.dataset.k.split("|"), f = znajdz(t[0]), pct = liczba("kRyzyko") / st.a.dd, p = planPo(f, t[1]);
    // to samo ryzyko względem drawdownu, żeby wynik zgadzał się z listą
    if (ryzykoReczne) $("kRyzyko").value = Math.round(blisko(p, +t[2]).dd * pct);
    ustaw(f, p, +t[2]);
    $("konto").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  var par = new URLSearchParams(location.search), f0 = znajdz(par.get("firma")) || firmy[0];
  ustaw(f0, planPo(f0, par.get("plan")), +par.get("r") || 50000);
})();
