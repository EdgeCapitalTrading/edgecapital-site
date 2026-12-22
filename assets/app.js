(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var fmt = function (n, d) {
    return Number(n).toLocaleString("pl-PL", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  };

  $("year").textContent = new Date().getFullYear();
  $("updated").textContent = window.EC_UPDATED || "";

  /* ---------- Porównywarka ---------- */
  var firms = window.EC_FIRMS || [];
  var kat = "futures";
  var pick = {}; // wybór w karcie: { nazwaFirmy: { p: indeks planu, r: rozmiar konta } }
  var KAT_INFO = {
    futures: "Kontrakty terminowe z giełd CME (indeksy, surowce, metale, waluty, obligacje) oraz perpy na indeksy. Kwoty celu i drawdownu w USD.",
    cfd: "Kontrakty CFD i perpy na forex, indeksy, akcje, surowce, metale i krypto, zależnie od firmy. Cel i drawdown podawane w % konta, kwoty przeliczamy dla wybranego rozmiaru."
  };

  var usd = function (n) {
    var d = n % 1 ? 2 : 0, parts = Number(n).toFixed(d).split(".");
    return "$" + parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + (d ? "," + parts[1] : "");
  };
  // ceny firm z waluta: "EUR" pokazujemy w euro, a do porównań przeliczamy na USD
  var kwota = function (f, n) { return f.waluta === "EUR" ? usd(n).replace("$", "€") : usd(n); };
  // cena do zapłaty: promocyjna (konto.promo), a bez promocji katalogowa
  var cenaTeraz = function (a) { return a.promo != null ? a.promo : a.cena; };
  var cenaTxt = function (f, a) { return kwota(f, cenaTeraz(a)); };
  var rabatPct = function (a) { return Math.round((1 - a.promo / a.cena) * 100); };
  var cenaUsd = function (f, a) { return a.cena == null ? null : cenaTeraz(a) * (f.waluta === "EUR" ? window.EC_EURUSD : 1); };
  var dataPl = function (d) { var t = String(d).split("-"); return t.length === 3 ? t[2] + "." + t[1] + "." + t[0] : d; };
  var kSize = function (r) { return r >= 1000 ? fmt(r / 1000, r % 1000 ? 1 : 0) + "K" : String(r); };

  function planOk(p) {
    if ($("fStatic").checked && p.dd !== "statyczny") return false;
    if ($("fNoCons").checked && p.konsFunded) return false;
    if ($("fFast").checked && !p.szybka) return false;
    if ($("fScale").checked && !p.skalowanie) return false;
    return true;
  }

  function state(f, plans) {
    var s = pick[f.nazwa] || (pick[f.nazwa] = {});
    var p = plans.indexOf(f.plany[s.p]) >= 0 ? f.plany[s.p] : plans[0];
    s.p = f.plany.indexOf(p);
    var acc = null;
    p.konta.forEach(function (a) { if (a.r === s.r) acc = a; });
    if (!acc) { // domyślnie konto najbliższe 50K
      acc = p.konta.reduce(function (b, a) { return Math.abs(a.r - 50000) < Math.abs(b.r - 50000) ? a : b; });
      s.r = acc.r;
    }
    return { plan: p, acc: acc };
  }

  // wartości konta: tekst główny i dopisek dla każdego wiersza
  function values(p, a) {
    if (p.celPct) {
      var ddp = a.ddPct != null ? a.ddPct : p.ddPct, dzp = a.dzienPct != null ? a.dzienPct : p.dzienPct;
      var two = p.celPct.length > 1;
      return {
        cel: p.celPct.map(function (x, i) { return (two ? "Faza " + (i + 1) + ": " : "") + usd(a.r * x / 100); }).join("\n") || "bez ewaluacji",
        celSub: !p.celPct.length ? "" : two ? p.celPct.map(function (x) { return x + "%"; }).join(" i ") + " konta" : p.celPct[0] + "% konta",
        dd: usd(a.r * ddp / 100), ddSub: ddp + "% · " + p.ddOpis,
        dzien: dzp ? usd(a.r * dzp / 100) : "brak", dzienSub: dzp ? dzp + "% konta" : ""
      };
    }
    var t = function (v) { return v == null ? "brak" : typeof v === "number" ? usd(v) : v; };
    return {
      cel: t(a.cel), celSub: typeof a.cel === "number" ? fmt(a.cel / a.r * 100, 1) + "% konta" : "",
      dd: a.dd == null ? "brak danych" : t(a.dd), ddSub: p.ddOpis + (typeof a.dd === "number" ? " · " + fmt(a.dd / a.r * 100, 1) + "%" : ""),
      dzien: t(a.dzien), dzienSub: ""
    };
  }

  var RYNKI = ["Indeksy", "Forex", "Surowce", "Metale", "Krypto", "Akcje", "Obligacje"];

  // filtr rynków: tylko te, które są u firm z wybranej zakładki
  function renderMarkets() {
    var on = {};
    Array.prototype.forEach.call(document.querySelectorAll('input[name="rynek"]:checked'), function (i) { on[i.value] = 1; });
    var have = {};
    firms.forEach(function (f) { if (f.kat === kat) f.rynki.forEach(function (r) { have[r] = 1; }); });
    $("fRynki").innerHTML = RYNKI.filter(function (r) { return have[r]; }).map(function (r) {
      return '<label class="chip"><input type="checkbox" name="rynek" value="' + r + '"' + (on[r] ? " checked" : "") + "> " + r + "</label>";
    }).join("");
  }

  // cechy, które nadają charakter kontu (pokazywane nad regułami)
  function cechy(f, p, a) {
    var out = [];
    if (p.dd === "statyczny") out.push("Statyczny drawdown");
    if (!p.konsFunded && p.kons && !/brak danych/i.test(p.kons)) out.push("Bez konsystencji w funded");
    if (p.szybka) out.push("Szybka wypłata");
    if (p.skalowanie) out.push("Skalowanie konta");
    if (/^0/.test(p.minDni)) out.push("Bez minimum dni");
    var noDaily = p.celPct ? !(a.dzienPct != null ? a.dzienPct : p.dzienPct) : a.dzien == null;
    if (noDaily) out.push("Bez limitu dziennego");
    return out.concat(p.cechy || [], f.cechy || []);
  }

  // drawdown konta w USD (null, gdy nieznany) i koszt za 1 000 USD drawdownu
  function ddKwota(p, a) {
    if (p.celPct) return a.r * (a.ddPct != null ? a.ddPct : p.ddPct) / 100;
    return typeof a.dd === "number" ? a.dd : null;
  }
  function per1k(f, p, a) {
    var d = ddKwota(p, a), c = cenaUsd(f, a);
    return c != null && d ? c / d * 1000 : null;
  }
  // cel zysku jako % maksymalnego drawdownu, osobno dla każdej fazy (null = bez ewaluacji lub brak danych)
  function celDd(p, a) {
    var d = ddKwota(p, a), fazy;
    if (!d) return null;
    if (p.celPct) fazy = p.celPct.map(function (x) { return a.r * x / 100 / d * 100; });
    else fazy = typeof a.cel === "number" ? [a.cel / d * 100] : [];
    if (!fazy.length) return null;
    var suma = fazy.reduce(function (x, y) { return x + y; }, 0);
    return { fazy: fazy, suma: suma, txt: fazy.map(function (x) { return Math.round(x) + "%"; }).join(" + ") };
  }
  function celDdTxt(r) { return r.txt + (r.fazy.length > 1 ? " (razem " + Math.round(r.suma) + "%)" : ""); }

  function renderFirms() {
    var idx = Array.prototype.map.call(document.querySelectorAll('input[name="rynek"]:checked'), function (i) { return i.value; });
    ["futures", "cfd"].forEach(function (k) {
      $("tab-" + k).setAttribute("aria-selected", String(k === kat));
      $("tc-" + k).textContent = firms.filter(function (f) { return f.kat === k; }).length;
    });
    $("katInfo").textContent = KAT_INFO[kat];

    var all = firms.filter(function (f) { return f.kat === kat; });
    var list = [];
    all.forEach(function (f) {
      if (idx.length && !idx.every(function (i) { return f.rynki.indexOf(i) >= 0; })) return;
      var plans = f.plany.filter(planOk);
      if (plans.length) list.push({ f: f, plans: plans, st: state(f, plans) });
    });
    var sort = $("sort").value;
    if (sort === "price") list.sort(function (a, b) {
      var x = cenaUsd(a.f, a.st.acc), y = cenaUsd(b.f, b.st.acc);
      return (x == null ? 1e9 : x) - (y == null ? 1e9 : y);
    });
    if (sort === "dd") list.sort(function (a, b) {
      var x = per1k(a.f, a.st.plan, a.st.acc), y = per1k(b.f, b.st.plan, b.st.acc);
      return (x == null ? 1e9 : x) - (y == null ? 1e9 : y);
    });
    if (sort === "celdd") list.sort(function (a, b) {
      var x = celDd(a.st.plan, a.st.acc), y = celDd(b.st.plan, b.st.acc);
      return (x ? x.suma : 1e9) - (y ? y.suma : 1e9);
    });
    if (sort === "name") list.sort(function (a, b) { return a.f.nazwa.localeCompare(b.f.nazwa, "pl"); });

    $("count").textContent = "Pasujące firmy: " + list.length + " z " + all.length;
    $("firms").innerHTML = list.length ? list.map(card).join("") :
      '<p class="muted">Żadna firma nie spełnia wszystkich filtrów. Odznacz któryś z nich.</p>';
  }

  function seg(cls, items, active, label) {
    return '<div class="seg ' + cls + '" role="group" aria-label="' + label + '">' + items.map(function (it) {
      return '<button type="button" data-v="' + esc(it.v) + '" aria-pressed="' + (it.v === active) + '">' + esc(it.t) + (it.rabat ? ' <span class="promo">−' + it.rabat + "%</span>" : "") + "</button>";
    }).join("") + "</div>";
  }

  // zielone pole promocji: nagłówek, kod do skopiowania, warunki i koniec
  function promoBox(tytul, p) {
    var opis = [p.promoWar, window.EC_promoDo(p.promoDo)].filter(Boolean).join(" ");
    return '<div class="promobox"><b>' + esc(tytul) + "</b>" +
      (p.promoKod ? '<span class="pk">Kod <code>' + esc(p.promoKod) + '</code><button type="button" class="copy" data-code="' + esc(p.promoKod) + '" aria-label="Kopiuj kod ' + esc(p.promoKod) + '">Kopiuj</button></span>' : "") +
      (opis ? "<span>" + esc(opis) + "</span>" : "") + "</div>";
  }

  function logo(f) {
    if (f.logo) return '<img class="flogo" src="' + esc(f.logo) + '" alt="Logo ' + esc(f.nazwa) + '" width="40" height="40" loading="lazy">';
    var ini = f.nazwa.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase();
    return '<span class="flogo mono" aria-hidden="true">' + esc(ini) + "</span>";
  }

  function card(x) {
    var f = x.f, p = x.st.plan, a = x.st.acc, v = values(p, a);

    var plans = x.plans.length > 1
      ? seg("plans", x.plans.map(function (q) { return { v: String(f.plany.indexOf(q)), t: q.nazwa }; }), String(f.plany.indexOf(p)), "Rodzaj konta")
      : '<p class="oneplan">' + esc(p.nazwa) + "</p>";
    var wszystkie = p.konta.every(function (q) { return q.promo != null; }); // rabat na każdy rozmiar: bez znaczków
    var sizes = seg("sizes", p.konta.map(function (q) { return { v: String(q.r), t: kSize(q.r), rabat: q.promo != null && !wszystkie ? rabatPct(q) : 0 }; }), String(a.r), "Wielkość konta");

    // wiersze od najważniejszego do najmniej ważnego
    var rows = [
      ["Cel zysku", v.cel, v.celSub, ""],
      ["Max drawdown", v.dd, v.ddSub, p.dd === "statyczny" ? "good" : ""],
      ["Limit dzienny", v.dzien, v.dzienSub, ""],
      ["Min. dni", p.minDni, "", ""],
      ["Konsystencja", p.kons, "ewaluacja / funded", p.konsFunded ? "" : "good"],
      ["Wypłata", p.wyplata || f.wyplata, "", p.szybka ? "good" : ""]
    ];
    if (p.split) rows.push(["Podział zysku", p.split, "", ""]);
    var rule = '<dl class="rules">' + rows.map(function (r) {
      return '<div class="' + r[3] + '"><dt>' + r[0] + "</dt><dd>" + esc(r[1]) + (r[2] ? "<small>" + esc(r[2]) + "</small>" : "") + "</dd></div>";
    }).join("") + "</dl>";

    var code = f.kod
      ? '<div class="codebox"><span class="cl">Kod rabatowy' + (f.rabat ? " · " + esc(f.rabat) : "") + "</span>" +
        "<code>" + esc(f.kod) + '</code><button type="button" class="copy" data-code="' + esc(f.kod) + '" aria-label="Kopiuj kod ' + esc(f.kod) + '">Kopiuj</button></div>'
      : f.bezKodu || f.promoInfo || (a.promo != null && p.promoKod) ? "" : '<div class="codebox empty"><span class="cl">Kod rabatowy</span><span class="soon">wkrótce</span></div>';
    var link = f.link
      ? '<a class="btn primary buy" href="' + esc(f.link) + '" target="_blank" rel="sponsored noopener">Przejdź do ' + esc(f.nazwa.split(" ")[0]) + "</a>"
      : "";
    var price = '<div class="price"><span class="pl">Cena konta ' + kSize(a.r) + "</span><b>" +
      (a.cena != null ? cenaTxt(f, a) : "u firmy") + "</b>" +
      (a.promo != null ? "<small><s>" + kwota(f, a.cena) + '</s></small><span class="promo">−' + rabatPct(a) + "%</span>"
        : a.cena != null ? "<small>" + (p.abonament ? "miesięcznie, " : "") + (f.bezKodu ? "katalogowa" : "katalogowa, przed rabatem") + "</small>" : "") + "</div>";
    if (a.promo != null) price += promoBox("Oszczędzasz " + kwota(f, a.cena - a.promo), p);
    else if (f.promoInfo) price += promoBox(f.promoInfo, p);
    else p.konta.forEach(function (q) {
      if (q.promo != null) price += '<button type="button" class="promobox" data-promo="' + q.r + '"><b>Promocja: konto ' + kSize(q.r) + " za " + cenaTxt(f, q) + "</b><span><s>" + kwota(f, q.cena) + "</s> −" + rabatPct(q) + "% · zobacz warunki</span></button>";
    });
    var k = per1k(f, p, a);
    var per = k != null ? '<p class="per"><b>' + usd(Math.round(k)) + "</b> za każde 1 000 USD drawdownu" + (p.abonament ? " (miesięcznie)" : "") + "</p>" : "";
    var cd = celDd(p, a);
    if (cd) per += '<p class="per" title="Ile procent maksymalnego drawdownu musisz zarobić, żeby zaliczyć ewaluację. Im mniej, tym łatwiej.">Cel zysku: <b>' + cd.txt + "</b> drawdownu" + (cd.fazy.length > 1 ? " (faza 1 + faza 2, razem " + Math.round(cd.suma) + "%)" : "") + "</p>";
    var key = f.nazwa + "|" + x.st.plan.nazwa + "|" + a.r, inCmp = cmpHas(key);
    var cmpBtn = '<button type="button" class="cmpbtn" data-cmp="' + esc(key) + '" aria-pressed="' + inCmp + '">' +
      (inCmp ? "W porównaniu" : "Porównaj") + "</button>";
    var feats = cechy(f, p, a);
    var kv = function (r) {
      return '<dl class="kv">' + r.map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + esc(x[1]) + "</dd></div>"; }).join("") + "</dl>";
    };

    return '<article class="card" data-firm="' + esc(f.nazwa) + '">' +
      '<div class="ctop"><div><h3>' + esc(f.nazwa) + '</h3><p class="plan">' + esc(f.typ) + "</p></div>" + logo(f) + "</div>" +
      '<p class="rynki">' + f.rynki.map(esc).join(" · ") + "</p>" +
      plans + sizes +
      (feats.length ? '<ul class="feats" aria-label="Cechy konta">' + feats.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" : "") +
      rule +
      (p.uwaga ? '<p class="uwaga">' + esc(p.uwaga) + "</p>" : "") +
      "<details><summary>Więcej o firmie</summary>" +
        kv([["Metody wypłaty", f.metoda], ["Instrumenty", f.instrumenty]]) +
        '<p class="pm"><span class="p">+</span> ' + esc(f.plusy) + '<br><span class="m">−</span> ' + esc(f.minusy) + "</p>" +
        '<a class="oplink" href="opinie/' + f.nazwa.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + '.html">' + esc(f.nazwa) + " opinie: pełne reguły i wypłaty →</a>" +
        (f.trustpilot ? '<a class="oplink tplink" href="' + esc(f.trustpilot) + '" target="_blank" rel="noopener nofollow">Opinie klientów na Trustpilot ↗</a>' : "") +
      "</details>" +
      '<div class="buybox">' + price + per + code + link + cmpBtn +
        '<a class="addacc" href="konta/?firma=' + encodeURIComponent(f.nazwa) + "&plan=" + encodeURIComponent(p.nazwa) + "&r=" + a.r + '">Mam to konto, dodaj do menedżera</a>' +
      "</div>" +
      (f.zweryfikowano ? '<p class="verified">Dane zweryfikowane ' + esc(dataPl(f.zweryfikowano)) + "</p>" : "") +
      (f.link || f.kod ? '<p class="disc">Link partnerski: przy zakupie Edge Capital może dostać prowizję. Handel futures i CFD wiąże się z wysokim ryzykiem utraty środków.</p>' : "") +
      "</article>";
  }

  document.querySelector(".filters").addEventListener("change", renderFirms);
  document.querySelector(".tabs").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-kat]");
    if (!b || b.dataset.kat === kat) return;
    kat = b.dataset.kat;
    renderMarkets();
    renderFirms();
  });
  document.querySelector(".tabs").addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    kat = kat === "futures" ? "cfd" : "futures";
    renderMarkets();
    renderFirms();
    $("tab-" + kat).focus();
  });
  $("firms").addEventListener("click", function (e) {
    var cb = e.target.closest("button[data-cmp]");
    if (cb) { cmpToggle(cb.getAttribute("data-cmp")); return; }
    var c = e.target.closest("button[data-code]");
    if (c) {
      var code = c.getAttribute("data-code");
      var done = function () { c.textContent = "Skopiowano ✓"; setTimeout(function () { c.textContent = "Kopiuj"; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, done); else done();
      return;
    }
    var pb = e.target.closest("button[data-promo]");
    var b = pb ? pb.closest(".card").querySelector('.sizes button[data-v="' + pb.dataset.promo + '"]') : e.target.closest(".seg button");
    if (!b) return;
    var name = b.closest(".card").getAttribute("data-firm");
    var s = pick[name] || (pick[name] = {});
    if (b.parentNode.classList.contains("plans")) s.p = +b.dataset.v; else s.r = +b.dataset.v;
    var sel = b.parentNode.classList.contains("plans") ? ".plans" : ".sizes";
    renderFirms();
    var again = document.querySelector('.card[data-firm="' + name.replace(/"/g, '\\"') + '"] ' + sel + ' button[aria-pressed="true"]');
    if (again) again.focus();
  });
  /* ---------- Porównanie kont obok siebie ---------- */
  var cmp = []; // klucze "firma|plan|rozmiar", max 3
  function cmpHas(k) { return cmp.indexOf(k) >= 0; }
  function cmpFind(k) {
    var t = k.split("|"), f = null, p = null, a = null;
    firms.forEach(function (x) { if (x.nazwa === t[0]) f = x; });
    if (f) f.plany.forEach(function (q) { if (q.nazwa === t[1]) p = q; });
    if (p) p.konta.forEach(function (q) { if (String(q.r) === t[2]) a = q; });
    return a ? { f: f, p: p, a: a } : null;
  }
  function cmpToggle(k, noFocus) {
    var i = cmp.indexOf(k);
    if (i >= 0) cmp.splice(i, 1);
    else if (cmp.length >= 3) { $("cmpMsg").textContent = "Możesz porównać maksymalnie 3 konta. Usuń któreś, aby dodać nowe."; return; }
    else cmp.push(k);
    $("cmpMsg").textContent = "";
    renderFirms();
    renderCmpBar();
    var again = !noFocus && document.querySelector('button[data-cmp="' + k.replace(/"/g, '\\"') + '"]');
    if (again) again.focus();
  }
  function renderCmpBar() {
    $("cmpBar").hidden = !cmp.length;
    $("cmpList").textContent = cmp.map(function (k) { var t = k.split("|"); return t[0] + " " + t[1] + " " + kSize(+t[2]); }).join(" · ");
    $("cmpShow").disabled = cmp.length < 2;
    $("cmpShow").textContent = cmp.length < 2 ? "Dodaj jeszcze jedno konto" : "Porównaj (" + cmp.length + ")";
  }
  function renderCmpTable() {
    var cols = cmp.map(cmpFind).filter(Boolean);
    var rows = [
      ["Cena", function (c) { return c.a.cena != null ? cenaTxt(c.f, c.a) + (c.a.promo != null ? " (promocja, katalogowo " + kwota(c.f, c.a.cena) + ")" : "") + (c.p.abonament ? " / mies." : "") : "u firmy"; }],
      ["Koszt za 1 000 USD DD", function (c) { var k = per1k(c.f, c.p, c.a); return k != null ? usd(Math.round(k)) : "–"; }, true],
      ["Cel zysku / drawdown", function (c) { var r = celDd(c.p, c.a); return r ? celDdTxt(r) : "–"; }],
      ["Cel zysku", function (c) { return values(c.p, c.a).cel; }],
      ["Max drawdown", function (c) { var v = values(c.p, c.a); return v.dd + "\n" + v.ddSub; }],
      ["Limit dzienny", function (c) { return values(c.p, c.a).dzien; }],
      ["Min. dni", function (c) { return c.p.minDni; }],
      ["Konsystencja (ewaluacja / funded)", function (c) { return c.p.kons; }],
      ["Wypłata", function (c) { return c.p.wyplata || c.f.wyplata; }],
      ["Podział zysku", function (c) { return c.p.split || "–"; }],
      ["Metody wypłaty", function (c) { return c.f.metoda; }],
      ["Rynki", function (c) { return c.f.rynki.join(", "); }],
      ["Cechy konta", function (c) { return cechy(c.f, c.p, c.a).join("\n") || "–"; }]
    ];
    // najniższy koszt za 1 000 USD DD wyróżniony
    var best = null;
    cols.forEach(function (c) { var k = per1k(c.f, c.p, c.a); if (k != null && (best == null || k < best)) best = k; });
    $("cmpTable").innerHTML = "<thead><tr><th scope=\"col\"><span class=\"sr\">Parametr</span></th>" + cols.map(function (c) {
      return '<th scope="col">' + esc(c.f.nazwa) + "<small>" + esc(c.p.nazwa) + " · " + kSize(c.a.r) + "</small></th>";
    }).join("") + "</tr></thead><tbody>" + rows.map(function (r) {
      return '<tr><th scope="row">' + r[0] + "</th>" + cols.map(function (c) {
        var hi = r[2] && best != null && cols.length > 1 && per1k(c.f, c.p, c.a) === best;
        return "<td" + (hi ? ' class="best"' : "") + ">" + esc(r[1](c)) + "</td>";
      }).join("") + "</tr>";
    }).join("") + "</tbody>";
  }
  $("cmpShow").addEventListener("click", function () {
    renderCmpTable();
    var d = $("cmpDlg");
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  });
  $("cmpClose").addEventListener("click", function () { var d = $("cmpDlg"); if (d.close) d.close(); else d.removeAttribute("open"); });
  $("cmpClear").addEventListener("click", function () { cmp = []; $("cmpMsg").textContent = ""; renderFirms(); renderCmpBar(); });

  renderMarkets();
  renderFirms();
  renderCmpBar();

  /* ---------- Quiz „Znajdź firmę” ---------- */
  (function () {
    var box = $("quizBox"); if (!box) return;
    var Q = [
      { id: "kat", q: "Co chcesz handlować?", opts: [
        { v: "futures", t: "Futures", d: "ES, NQ i inne kontrakty z CME" },
        { v: "cfd", t: "CFD i krypto", d: "Forex, indeksy, akcje, surowce, krypto" },
        { v: "", t: "Bez znaczenia", d: "Pokaż oba rodzaje" } ] },
      { id: "size", q: "Jakiej wielkości konto Cię interesuje?", opts: [
        { v: 25000, t: "Do 25K" }, { v: 50000, t: "50K" }, { v: 100000, t: "100K" }, { v: 150000, t: "150K i więcej" } ] },
      { id: "budget", q: "Ile chcesz wydać na start?", opts: [
        { v: 150, t: "Do $150" }, { v: 350, t: "Do $350" }, { v: 600, t: "Do $600" }, { v: 1e9, t: "Bez limitu" } ] },
      { id: "prio", q: "Co jest dla Ciebie najważniejsze?", multi: 2, opts: [
        { v: "Statyczny drawdown", t: "Statyczny drawdown", d: "Granica straty nie podnosi się za zyskiem" },
        { v: "Bez konsystencji w funded", t: "Bez konsystencji w funded", d: "Jeden mocny dzień nie blokuje wypłaty" },
        { v: "Szybka wypłata", t: "Szybka wypłata", d: "Pieniądze w 1–2 dni" },
        { v: "Skalowanie konta", t: "Skalowanie", d: "Konto rośnie razem z wynikami" },
        { v: "Bez limitu dziennego", t: "Bez limitu dziennego", d: "Brak dziennej granicy straty" },
        { v: "cena", t: "Najniższy koszt", d: "Najtańszy drawdown za dolara" } ] }
    ];
    var ans = {}, step = 0;

    function render() {
      if (step >= Q.length) return result();
      var q = Q[step], sel = ans[q.id];
      box.innerHTML = '<p class="qstep">Pytanie ' + (step + 1) + " z " + Q.length + "</p>" +
        '<div class="qbar"><span style="width:' + (step / Q.length * 100) + '%"></span></div>' +
        "<h3>" + q.q + (q.multi ? ' <small>wybierz maks. ' + q.multi + "</small>" : "") + "</h3>" +
        '<div class="qopts">' + q.opts.map(function (o) {
          var on = q.multi ? (sel || []).indexOf(o.v) >= 0 : sel === o.v;
          return '<button type="button" class="qopt" data-v="' + esc(String(o.v)) + '" aria-pressed="' + on + '"><b>' + esc(o.t) + "</b>" +
            (o.d ? "<span>" + esc(o.d) + "</span>" : "") + "</button>";
        }).join("") + "</div>" +
        '<div class="qnav">' + (step ? '<button type="button" class="btn link" data-nav="back">← Wstecz</button>' : "<span></span>") +
        (q.multi ? '<button type="button" class="btn primary" data-nav="next">' + ((sel || []).length ? "Pokaż wyniki" : "Pomiń i pokaż wyniki") + "</button>" : "") + "</div>";
    }

    function score() {
      var prio = ans.prio || [], rows = [];
      firms.forEach(function (f) {
        if (ans.kat && f.kat !== ans.kat) return;
        var best = null;
        f.plany.forEach(function (p) {
          var a = p.konta.reduce(function (b, x) { return Math.abs(Math.log(x.r / ans.size)) < Math.abs(Math.log(b.r / ans.size)) ? x : b; });
          if (a.cena != null && cenaUsd(f, a) > ans.budget) return;
          var c = cechy(f, p, a), k = per1k(f, p, a), sc = 0;
          var hit = prio.filter(function (x) { return x !== "cena" && c.indexOf(x) >= 0; });
          var miss = prio.filter(function (x) { return x !== "cena" && c.indexOf(x) < 0; });
          sc += hit.length * 4 - miss.length * 2;
          sc -= Math.abs(Math.log(a.r / ans.size)) * 3;
          if (a.cena == null) sc -= 1.5;
          if (k != null) sc += (prio.indexOf("cena") >= 0 ? 5 : 1.5) * Math.max(0, 1 - k / 200);
          sc += c.length * 0.3;
          var r = { f: f, p: p, a: a, k: k, c: c, hit: hit, miss: miss, sc: sc };
          if (!best || r.sc > best.sc) best = r;
        });
        if (best) rows.push(best);
      });
      return rows.sort(function (x, y) { return y.sc - x.sc; }).slice(0, 3);
    }

    function result() {
      var top = score();
      box.innerHTML = '<p class="qstep">Twoje dopasowanie</p><div class="qbar"><span style="width:100%"></span></div>' +
        (top.length ? '<ol class="qres">' + top.map(function (r, i) {
          var key = r.f.nazwa + "|" + r.p.nazwa + "|" + r.a.r;
          return "<li><div class=\"qrh\"><span class=\"qn\">" + (i + 1) + "</span><div><h3>" + esc(r.f.nazwa) + "</h3><p>" + esc(r.p.nazwa) + " · " + kSize(r.a.r) +
            " · " + (r.a.cena != null ? cenaTxt(r.f, r.a) + (r.a.promo != null ? " w promocji" : "") + (r.p.abonament ? " / mies." : "") : "cena u firmy") +
            (r.k != null ? " · " + usd(Math.round(r.k)) + " za 1 000 USD DD" : "") + "</p></div></div>" +
            '<ul class="qwhy">' + r.hit.map(function (h) { return '<li class="ok">' + esc(h) + "</li>"; }).join("") +
            r.miss.map(function (h) { return '<li class="no">' + esc(h) + "</li>"; }).join("") +
            r.c.filter(function (x) { return r.hit.indexOf(x) < 0; }).slice(0, 3).map(function (h) { return '<li class="ok">' + esc(h) + "</li>"; }).join("") + "</ul>" +
            '<div class="qact"><button type="button" class="btn primary sm" data-show="' + esc(key) + '">Zobacz w porównywarce</button>' +
            '<button type="button" class="btn link" data-qcmp="' + esc(key) + '">' + (cmpHas(key) ? "✓ W porównaniu" : "+ Dodaj do porównania") + "</button></div></li>";
        }).join("") + "</ol>" : '<p class="muted">Żadne konto nie mieści się w tym budżecie. Zwiększ budżet albo wybierz mniejsze konto.</p>') +
        '<div class="qnav"><button type="button" class="btn link" data-nav="back">← Zmień odpowiedzi</button><button type="button" class="btn link" data-nav="reset">Zacznij od nowa</button></div>' +
        '<p class="small muted qdisc">Dopasowanie liczymy na podstawie reguł z porównywarki i cen z porównywarki. To nie jest rekomendacja inwestycyjna.</p>';
    }

    box.addEventListener("click", function (e) {
      var o = e.target.closest(".qopt"), n = e.target.closest("[data-nav]"), sh = e.target.closest("[data-show]"), qc = e.target.closest("[data-qcmp]");
      if (o) {
        var q = Q[step], raw = o.getAttribute("data-v"), v = typeof q.opts[0].v === "number" ? +raw : raw;
        if (q.multi) {
          var arr = ans[q.id] || (ans[q.id] = []), i = arr.indexOf(v);
          if (i >= 0) arr.splice(i, 1); else { if (arr.length >= q.multi) arr.shift(); arr.push(v); }
          render();
          var again = box.querySelector('.qopt[data-v="' + raw + '"]'); if (again) again.focus();
        } else { ans[q.id] = v; step++; render(); var first = box.querySelector(".qopt, .qres button"); if (first) first.focus(); }
        return;
      }
      if (n) {
        var a = n.getAttribute("data-nav");
        if (a === "back") step = Math.max(0, Math.min(step, Q.length) - 1);
        else if (a === "reset") { ans = {}; step = 0; }
        else step++;
        render();
        var f0 = box.querySelector(".qopt, .qres button"); if (f0) f0.focus();
        return;
      }
      if (qc) { cmpToggle(qc.getAttribute("data-qcmp"), true); result(); return; }
      if (sh) {
        var t = sh.getAttribute("data-show").split("|"), fm = null;
        firms.forEach(function (x) { if (x.nazwa === t[0]) fm = x; });
        if (!fm) return;
        var pi = -1; fm.plany.forEach(function (p, i) { if (p.nazwa === t[1]) pi = i; });
        // wyczyść filtry, które mogłyby ukryć wynik
        Array.prototype.forEach.call(document.querySelectorAll(".filters input[type=checkbox]"), function (c) { c.checked = false; });
        kat = fm.kat; pick[fm.nazwa] = { p: pi, r: +t[2] };
        renderMarkets(); renderFirms();
        var card = document.querySelector('.card[data-firm="' + fm.nazwa.replace(/"/g, '\\"') + '"]');
        if (card) {
          card.scrollIntoView({ behavior: "smooth", block: "start" });
          card.classList.add("hl"); setTimeout(function () { card.classList.remove("hl"); }, 2200);
          var h = card.querySelector("h3"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
        }
      }
    });
    render();
  })();

  /* ---------- Alerty o promocjach (newsletter) ---------- */
  (function () {
    var form = $("nlForm"); if (!form) return;
    var cfg = (window.EC_CONFIG && window.EC_CONFIG.newsletter) || {};
    var msg = $("nlMsg");
    if (!cfg.action) {
      msg.textContent = "Zapisy ruszą wkrótce.";
      form.querySelector("button").disabled = true;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!cfg.action) return;
      var email = $("nlEmail").value.trim();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = new URLSearchParams();
      if (cfg.provider === "mailerlite") {
        data.append("fields[email]", email); data.append("ml-submit", "1"); data.append("anticsrf", "true");
      } else { // Brevo
        data.append("EMAIL", email); data.append("OPT_IN", "1"); data.append("email_address_check", ""); data.append("locale", "pl");
      }
      var btn = form.querySelector("button");
      btn.disabled = true; msg.textContent = "Zapisuję…";
      fetch(cfg.action, { method: "POST", mode: "no-cors", body: data }).then(function () {
        form.reset();
        msg.textContent = "Dzięki! Sprawdź skrzynkę i potwierdź zapis w mailu od nas.";
      }, function () {
        msg.textContent = "Nie udało się zapisać. Spróbuj ponownie za chwilę.";
      }).then(function () { btn.disabled = false; });
    });
  })();

  /* ---------- Kalkulator pozycji ---------- */
  // pv: wartość 1 punktu na 1 kontrakt; cur: waluta instrumentu; step: minimalna wielkość
  var INSTR = {
    NQ: [
      { n: "NQ (E-mini Nasdaq)", pv: 20, cur: "USD", step: 1 },
      { n: "MNQ (Micro Nasdaq)", pv: 2, cur: "USD", step: 1 },
      { n: "CFD US100", pv: "cfd", cur: "USD", step: "cfd" }
    ],
    ES: [
      { n: "ES (E-mini S&P)", pv: 50, cur: "USD", step: 1 },
      { n: "MES (Micro S&P)", pv: 5, cur: "USD", step: 1 },
      { n: "CFD US500", pv: "cfd", cur: "USD", step: "cfd" }
    ],
    DAX: [
      { n: "FDAX", pv: 25, cur: "EUR", step: 1 },
      { n: "FDXM (Mini-DAX)", pv: 5, cur: "EUR", step: 1 },
      { n: "FDXS (Micro-DAX)", pv: 1, cur: "EUR", step: 1 },
      { n: "CFD DE40", pv: "cfd", cur: "EUR", step: "cfd" }
    ]
  };
  var num = function (id) { var v = parseFloat($(id).value); return isFinite(v) ? v : 0; };

  function toAcc(amount, from, acc) {
    var eurusd = num("fxEurUsd") || 1, usdpln = num("fxUsdPln") || 1;
    var usd = from === "USD" ? amount : from === "EUR" ? amount * eurusd : amount / usdpln;
    return acc === "USD" ? usd : acc === "EUR" ? usd / eurusd : usd * usdpln;
  }

  function calcPos() {
    var acc = $("pCur").value, cap = num("pCap"), risk = num("pRisk"), stop = num("pStop"), tgt = num("pTarget");
    var riskAmt = $("pRiskMode").value === "pct" ? cap * risk / 100 : risk;
    $("rAmount").textContent = fmt(riskAmt, 2) + " " + acc + (cap > 0 ? "  (" + fmt(riskAmt / cap * 100, 2) + "%)" : "");
    var warn = [];
    if ($("pRiskMode").value === "pct" && risk > 3) warn.push("Ryzyko powyżej 3% na transakcję szybko zjada drawdown konta prop.");
    var rows = INSTR[$("pIndex").value].map(function (i) {
      var pv = i.pv === "cfd" ? num("cfdPt") : i.pv;
      var step = i.step === "cfd" ? (num("cfdStep") || 0.01) : i.step;
      var perPtAcc = toAcc(pv, i.cur, acc);
      var lossPerUnit = perPtAcc * stop;
      var size = 0;
      if (lossPerUnit > 0) size = Math.floor((riskAmt / lossPerUnit) / step + 1e-9) * step;
      var dec = step < 1 ? (String(step).split(".")[1] || "").length : 0;
      var real = size * lossPerUnit, prof = size * perPtAcc * tgt;
      var unit = i.step === "cfd" ? " lot" : (size === 1 ? " kontrakt" : " kontr.");
      return '<tr class="' + (size > 0 ? "" : "zero") + '"><td>' + esc(i.n) + "</td><td>" + fmt(pv, 2) + " " + i.cur +
        '</td><td class="pos">' + fmt(size, dec) + unit + "</td><td>" + fmt(real, 2) + " " + acc + "</td><td>" +
        (tgt > 0 ? fmt(prof, 2) + " " + acc : "–") + "</td></tr>";
    });
    $("rBody").innerHTML = rows.join("");
    if (stop <= 0) warn.push("Podaj stop w punktach.");
    if (tgt > 0 && stop > 0) warn.push("R:R tej transakcji: 1 : " + fmt(tgt / stop, 2));
    $("rWarn").hidden = !warn.length;
    $("rWarn").textContent = warn.join(" ");
  }
  $("posForm").addEventListener("input", calcPos);
  $("posForm").addEventListener("change", calcPos);
  calcPos();

  /* ---------- Monte Carlo challenge'u ---------- */
  function simulate() {
    var price = num("mPrice"), target = num("mTarget"), dd = num("mDD"), trailing = $("mDDType").value === "trailing";
    var wr = Math.min(Math.max(num("mWR"), 0), 100) / 100, rr = num("mRR"), risk = num("mRisk"), maxT = Math.max(1, Math.round(num("mMax")));
    var N = 10000, pass = 0, tradesSum = 0;
    for (var s = 0; s < N; s++) {
      var eq = 0, peak = 0, floor = -dd;
      for (var t = 1; t <= maxT; t++) {
        eq += Math.random() < wr ? risk * rr : -risk;
        if (trailing && eq > peak) { peak = eq; floor = Math.min(peak - dd, 0) ; }
        if (eq >= target) { pass++; tradesSum += t; break; }
        if (eq <= floor) break;
      }
    }
    // trailing zwykle zatrzymuje się na saldzie początkowym (floor max 0)
    var p = pass / N;
    $("mPass").textContent = fmt(p * 100, 1) + "%";
    $("mCost").textContent = p > 0 ? "$" + fmt(price / p) : "brak szans";
    $("mTrades").textContent = pass ? fmt(tradesSum / pass, 0) : "–";
    var ev = p * (num("mPPay") / 100) * num("mPay") - price;
    $("mEV").textContent = (ev >= 0 ? "+$" : "−$") + fmt(Math.abs(ev));
    $("mEV").style.color = ev >= 0 ? "var(--accent)" : "var(--bad)";
    var edge = wr * rr - (1 - wr);
    $("mEdge").textContent = "Oczekiwanie systemu: " + (edge >= 0 ? "+" : "") + fmt(edge, 2) + " R na transakcję" +
      (edge <= 0 ? ". Przy ujemnym oczekiwaniu każdy challenge to w praktyce loteria." : ".");
  }
  $("mcForm").addEventListener("submit", function (e) { e.preventDefault(); simulate(); });
  simulate();
})();
