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

  function renderFirms() {
    var idx = Array.prototype.map.call(document.querySelectorAll('input[name="idx"]:checked'), function (i) { return i.value; });
    var list = firms.filter(function (f) {
      if (idx.length && !idx.every(function (i) { return f.indeksy.indexOf(i) >= 0; })) return false;
      if ($("fStatic").checked && f.dd !== "statyczny") return false;
      if ($("fNoCons").checked && f.konsystencjaFunded) return false;
      if ($("fFast").checked && !f.szybkaWyplata) return false;
      return true;
    });
    var sort = $("sort").value;
    if (sort === "price") list.sort(function (a, b) { return (a.cena == null ? 1e9 : a.cena) - (b.cena == null ? 1e9 : b.cena); });
    if (sort === "name") list.sort(function (a, b) { return a.nazwa.localeCompare(b.nazwa, "pl"); });

    $("count").textContent = "Pasujące firmy: " + list.length + " z " + firms.length;
    $("firms").innerHTML = list.length ? list.map(card).join("") :
      '<p class="muted">Żadna firma nie spełnia wszystkich filtrów. Odznacz któryś z nich.</p>';
  }

  function card(f) {
    var badges = [];
    badges.push('<span class="badge">' + esc(f.typ) + "</span>");
    badges.push('<span class="badge ' + (f.dd === "statyczny" ? "good" : "warn") + '">DD ' + esc(f.dd) + "</span>");
    badges.push('<span class="badge ' + (f.konsystencjaFunded ? "warn" : "good") + '">' + (f.konsystencjaFunded ? "Konsystencja w funded" : "Bez konsystencji w funded") + "</span>");
    if (f.szybkaWyplata) badges.push('<span class="badge good">Szybka wypłata</span>');
    if (f.indeksy.indexOf("DAX") >= 0) badges.push('<span class="badge good">DAX</span>');

    var price = f.cena != null
      ? "$" + fmt(f.cena) + "<small>challenge 50K</small>"
      : '<small>cena: sprawdź u firmy</small>';
    var code = f.kod
      ? '<button type="button" data-code="' + esc(f.kod) + '" title="Kliknij, aby skopiować">' + esc(f.kod) + "</button>" +
        (f.rabat ? '<span class="small muted">' + esc(f.rabat) + "</span>" : "")
      : '<span class="soon">Kod rabatowy wkrótce</span>';
    var link = f.link
      ? '<a class="btn primary sm" href="' + esc(f.link) + '" target="_blank" rel="sponsored noopener">Przejdź do ' + esc(f.nazwa) + "</a>"
      : "";

    return '<article class="card">' +
      '<div class="ctop"><div><h3>' + esc(f.nazwa) + '</h3><div class="plan">' + esc(f.plan) + '</div></div><div class="price">' + price + "</div></div>" +
      '<div class="badges">' + badges.join("") + "</div>" +
      '<dl class="spec">' +
        "<dt>Instrumenty</dt><dd>" + esc(f.instrumenty) + "</dd>" +
        "<dt>Cel zysku</dt><dd>" + esc(f.cel) + "</dd>" +
        "<dt>Drawdown</dt><dd>" + esc(f.drawdown) + "</dd>" +
        "<dt>Min. dni</dt><dd>" + esc(f.minDni) + "</dd>" +
        "<dt>Konsystencja</dt><dd>" + esc(f.konsystencja) + " <span class='muted small'>(ewal. / funded)</span></dd>" +
        "<dt>Wypłata</dt><dd>" + esc(f.wyplata) + "</dd>" +
        "<dt>Metoda</dt><dd>" + esc(f.metoda) + "</dd>" +
      "</dl>" +
      '<p class="pm"><span class="p">+</span> ' + esc(f.plusy) + '<br><span class="m">−</span> ' + esc(f.minusy) + "</p>" +
      '<div class="code"><div>' + code + "</div>" + link + "</div>" +
      "</article>";
  }

  document.querySelector(".filters").addEventListener("change", renderFirms);
  $("firms").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-code]");
    if (!b) return;
    var c = b.getAttribute("data-code");
    var done = function () { b.textContent = "Skopiowano"; setTimeout(function () { b.textContent = c; }, 1400); };
    if (navigator.clipboard) navigator.clipboard.writeText(c).then(done, done); else done();
  });
  renderFirms();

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
