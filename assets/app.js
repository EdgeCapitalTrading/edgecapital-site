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
    cfd: "Kontrakty CFD u brokera firmy (forex, indeksy, surowce, metale, krypto). Cel i drawdown podawane w % konta, kwoty przeliczamy dla wybranego rozmiaru."
  };

  var usd = function (n) {
    var d = n % 1 ? 2 : 0, parts = Number(n).toFixed(d).split(".");
    return "$" + parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + (d ? "," + parts[1] : "");
  };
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
        cel: p.celPct.map(function (x, i) { return (two ? "Faza " + (i + 1) + ": " : "") + usd(a.r * x / 100); }).join("\n"),
        celSub: two ? p.celPct.map(function (x) { return x + "%"; }).join(" i ") + " konta" : p.celPct[0] + "% konta",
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
  function per1k(p, a) {
    var d = ddKwota(p, a);
    return a.cena != null && d ? a.cena / d * 1000 : null;
  }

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
      var x = a.st.acc.cena, y = b.st.acc.cena;
      return (x == null ? 1e9 : x) - (y == null ? 1e9 : y);
    });
    if (sort === "dd") list.sort(function (a, b) {
      var x = per1k(a.st.plan, a.st.acc), y = per1k(b.st.plan, b.st.acc);
      return (x == null ? 1e9 : x) - (y == null ? 1e9 : y);
    });
    if (sort === "name") list.sort(function (a, b) { return a.f.nazwa.localeCompare(b.f.nazwa, "pl"); });

    $("count").textContent = "Pasujące firmy: " + list.length + " z " + all.length;
    $("firms").innerHTML = list.length ? list.map(card).join("") :
      '<p class="muted">Żadna firma nie spełnia wszystkich filtrów. Odznacz któryś z nich.</p>';
  }

  function seg(cls, items, active, label) {
    return '<div class="seg ' + cls + '" role="group" aria-label="' + label + '">' + items.map(function (it) {
      return '<button type="button" data-v="' + esc(it.v) + '" aria-pressed="' + (it.v === active) + '">' + esc(it.t) + "</button>";
    }).join("") + "</div>";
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
    var sizes = seg("sizes", p.konta.map(function (q) { return { v: String(q.r), t: kSize(q.r) }; }), String(a.r), "Wielkość konta");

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
      ? '<button type="button" class="codebtn" data-code="' + esc(f.kod) + '" title="Kliknij, aby skopiować">' + esc(f.kod) + "</button>" +
        (f.rabat ? ' <span class="small muted">' + esc(f.rabat) + "</span>" : "")
      : '<span class="soon">Kod rabatowy wkrótce</span>';
    var link = f.link
      ? '<a class="btn primary buy" href="' + esc(f.link) + '" target="_blank" rel="sponsored noopener">Przejdź do ' + esc(f.nazwa.split(" ")[0]) + "</a>"
      : "";
    var price = '<div class="price"><span class="pl">Cena konta ' + kSize(a.r) + "</span><b>" +
      (a.cena != null ? usd(a.cena) : "u firmy") + "</b>" +
      (a.cena != null ? "<small>" + (p.abonament ? "miesięcznie, " : "") + "katalogowa, przed rabatem</small>" : "") + "</div>";
    var k = per1k(p, a);
    var per = k != null ? '<p class="per"><b>' + usd(Math.round(k)) + "</b> za każde 1 000 USD drawdownu" + (p.abonament ? " (miesięcznie)" : "") + "</p>" : "";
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
      "</details>" +
      '<div class="buybox">' + price + per + '<div class="code">' + code + "</div>" + link + cmpBtn + "</div>" +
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
      var done = function () { c.textContent = "Skopiowano"; setTimeout(function () { c.textContent = code; }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, done); else done();
      return;
    }
    var b = e.target.closest(".seg button");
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
  function cmpToggle(k) {
    var i = cmp.indexOf(k);
    if (i >= 0) cmp.splice(i, 1);
    else if (cmp.length >= 3) { $("cmpMsg").textContent = "Możesz porównać maksymalnie 3 konta. Usuń któreś, aby dodać nowe."; return; }
    else cmp.push(k);
    $("cmpMsg").textContent = "";
    renderFirms();
    renderCmpBar();
    var again = document.querySelector('button[data-cmp="' + k.replace(/"/g, '\\"') + '"]');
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
      ["Cena", function (c) { return c.a.cena != null ? usd(c.a.cena) + (c.p.abonament ? " / mies." : "") : "u firmy"; }],
      ["Koszt za 1 000 USD DD", function (c) { var k = per1k(c.p, c.a); return k != null ? usd(Math.round(k)) : "–"; }, true],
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
    cols.forEach(function (c) { var k = per1k(c.p, c.a); if (k != null && (best == null || k < best)) best = k; });
    $("cmpTable").innerHTML = "<thead><tr><th scope=\"col\"><span class=\"sr\">Parametr</span></th>" + cols.map(function (c) {
      return '<th scope="col">' + esc(c.f.nazwa) + "<small>" + esc(c.p.nazwa) + " · " + kSize(c.a.r) + "</small></th>";
    }).join("") + "</tr></thead><tbody>" + rows.map(function (r) {
      return '<tr><th scope="row">' + r[0] + "</th>" + cols.map(function (c) {
        var hi = r[2] && best != null && cols.length > 1 && per1k(c.p, c.a) === best;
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
