/*
  EdgeJournal – dziennik tradingowy działający w całości w przeglądarce.
  Dane: localStorage "ec_journal_v1" (transakcje, konta lokalne, ustawienia).
  Konta prop: menedżer kont przez window.ECKonta (assets/konta-store.js), tylko odczyt.
  Transakcja wskazuje konto polem kontoId = konto.id.
  Kursy NBP: cache w localStorage "ec_nbp_usd".
*/
(function () {
  "use strict";

  var KEY = "ec_journal_v1";
  var KEY_NBP = "ec_nbp_usd";
  var FIRMS = window.EC_FIRMS || [];

  var DEFAULT_SETUPS = ["Breakout", "Pullback do VWAP", "Odbicie od poziomu", "Otwarcie (ORB)", "Fałszywe wybicie", "Trend continuation"];
  var DEFAULT_ERRORS = ["Za duża pozycja", "Brak stopa", "Przesunięty stop", "Wejście przed sygnałem", "Revenge trade", "Overtrading", "Za wczesne wyjście", "Handel na newsach"];

  /* wartość punktu w USD dla kontraktów futures (do liczenia P&L z ceny) */
  var POINT = { ES: 50, MES: 5, NQ: 20, MNQ: 2, YM: 5, MYM: 0.5, RTY: 50, M2K: 5, CL: 1000, MCL: 100, QM: 500, GC: 100, MGC: 10, SI: 5000, SIL: 1000, NG: 10000, HG: 25000, ZB: 1000, ZN: 1000, "6E": 125000, M6E: 12500 };

  /* ---------- stan ---------- */
  var state = load();
  var view = { tab: "pulpit", account: "all", from: "", to: "", firm: "all", size: "all", calMonth: null, search: "", editId: null };

  function blank() {
    return { version: 1, trades: [], accounts: [], settings: { capital: 50000, setups: DEFAULT_SETUPS.slice(), errors: DEFAULT_ERRORS.slice() }, lastBackup: null };
  }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (d && d.version === 1) {
        var b = blank();
        d.settings = Object.assign(b.settings, d.settings || {});
        d.trades = d.trades || [];
        d.accounts = d.accounts || [];
        return d;
      }
    } catch (e) {}
    return blank();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { alertBox("Nie udało się zapisać danych w przeglądarce (brak miejsca albo tryb prywatny). Pobierz kopię zapasową."); }
    if (window.ECSync) window.ECSync.notifyLocalChange();
  }
  /* konta z menedżera kont (assets/konta-store.js, window.ECKonta) – tylko odczyt */
  function phaseStart(k) {
    var h = k.historia || [], last = h.length ? h[h.length - 1] : null;
    return last && last.status === k.status ? last.data : k.start;
  }
  function managerAccounts() {
    if (!window.ECKonta) return [];
    try {
      return window.ECKonta.lista().map(function (k) {
        return { id: k.id, nazwa: window.ECKonta.etykieta(k), firma: k.firma, plan: k.plan, r: k.rozmiar, kat: k.kat, status: k.status,
          start: phaseStart(k), reguly: k.reguly, aktywne: window.ECKonta.aktywne(k), zrodlo: "menedzer" };
      });
    } catch (e) { return []; }
  }
  function allAccounts() {
    /* state.accounts trzyma tylko konto przykładowe */
    return managerAccounts().concat(state.accounts);
  }
  function accById(id) {
    var list = allAccounts();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* ---------- narzędzia ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function uid() { return "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(iso) { return iso ? iso.slice(0, 10) : ""; }
  function todayKey() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  var nf0 = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 0 });
  var nf2 = new Intl.NumberFormat("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function usd(v, sign) { if (v == null || isNaN(v)) return "–"; var s = nf2.format(Math.abs(v)) + " USD"; return (v < 0 ? "−" : (sign && v > 0 ? "+" : "")) + s; }
  function usd0(v, sign) { if (v == null || isNaN(v)) return "–"; var s = nf0.format(Math.abs(Math.round(v))) + " USD"; return (v < 0 ? "−" : (sign && v > 0 ? "+" : "")) + s; }
  function pln(v) { if (v == null || isNaN(v)) return "–"; return (v < 0 ? "−" : "") + nf2.format(Math.abs(v)) + " zł"; }
  function pct(v) { return v == null || isNaN(v) ? "–" : nf0.format(v * 100) + "%"; }
  function num2(v) { return v == null || isNaN(v) ? "–" : nf2.format(v); }
  function cls(v) { return v > 0 ? "pos" : v < 0 ? "neg" : ""; }
  function fmtDate(iso) { if (!iso) return ""; return iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4) + (iso.length > 10 ? " " + iso.slice(11, 16) : ""); }
  function alertBox(msg) { var el = $("#ej-import-result"); if (el) el.innerHTML = '<p class="ej-warn">' + esc(msg) + "</p>"; }

  function rootSymbol(sym) {
    var s = String(sym || "").toUpperCase().trim().replace(/^\//, "");
    s = s.split(/[\s.:]/)[0];
    var m = s.match(/^([A-Z0-9]{1,4}?)([FGHJKMNQUVXZ])(\d{1,4})$/);
    if (m && POINT[m[1]] != null) return m[1];
    return s;
  }
  function pointValue(sym) { var r = rootSymbol(sym); return POINT[r] != null ? POINT[r] : null; }

  function calcPnl(t) {
    var pv = pointValue(t.instrument);
    if (pv == null || t.entry == null || t.exit == null || !t.qty) return null;
    var diff = (t.exit - t.entry) * (t.dir === "S" ? -1 : 1);
    return diff * pv * t.qty - (t.fees || 0);
  }
  function rMultiple(t) {
    if (t.entry == null || t.exit == null || t.sl == null) return null;
    var risk = Math.abs(t.entry - t.sl);
    if (!risk) return null;
    return (t.exit - t.entry) * (t.dir === "S" ? -1 : 1) / risk;
  }
  function closeKey(t) { return dayKey(t.close || t.open); }
  function session(t) {
    var h = parseInt((t.open || "").slice(11, 13), 10), m = parseInt((t.open || "").slice(14, 16), 10);
    if (isNaN(h)) return "Brak godziny";
    var x = h * 60 + (m || 0);
    if (x < 540) return "Noc / Azja (do 9:00)";
    if (x < 930) return "Europa (9:00–15:30)";
    if (x < 1080) return "Otwarcie USA (15:30–18:00)";
    if (x < 1320) return "USA (18:00–22:00)";
    return "Po sesji (od 22:00)";
  }
  var WEEKDAYS = ["Niedziela", "Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota"];
  var MONTHS = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];

  /* ---------- filtr ---------- */
  function filtered() {
    var list = state.trades;
    if (view.account === "none") list = list.filter(function (t) { return !t.kontoId; });
    else if (view.account !== "all") list = list.filter(function (t) { return t.kontoId === view.account; });
    if (view.from || view.to) list = list.filter(function (t) {
      var k = closeKey(t);
      return k && (!view.from || k >= view.from) && (!view.to || k <= view.to);
    });
    if (view.firm !== "all" || view.size !== "all") {
      var byId = {};
      allAccounts().forEach(function (a) { byId[a.id] = a; });
      list = list.filter(function (t) {
        var a = t.kontoId ? byId[t.kontoId] : null;
        if (!a) return false;
        if (view.firm !== "all" && a.firma !== view.firm) return false;
        if (view.size !== "all" && String(a.r) !== view.size) return false;
        return true;
      });
    }
    return list.slice().sort(function (a, b) { return (a.open || "") < (b.open || "") ? -1 : 1; });
  }

  /* ---------- statystyki ---------- */
  function stats(list) {
    var s = { n: list.length, wins: 0, losses: 0, be: 0, gw: 0, gl: 0, net: 0, fees: 0, maxW: 0, maxL: 0, rSum: 0, rN: 0, streakW: 0, streakL: 0, ddMax: 0 };
    var curW = 0, curL = 0, eq = 0, peak = 0;
    list.forEach(function (t) {
      var p = t.pnl || 0;
      s.net += p; s.fees += t.fees || 0;
      if (p > 0) { s.wins++; s.gw += p; curW++; curL = 0; if (p > s.maxW) s.maxW = p; }
      else if (p < 0) { s.losses++; s.gl += -p; curL++; curW = 0; if (p < s.maxL) s.maxL = p; }
      else { s.be++; }
      s.streakW = Math.max(s.streakW, curW); s.streakL = Math.max(s.streakL, curL);
      var r = rMultiple(t); if (r != null) { s.rSum += r; s.rN++; }
      eq += p; peak = Math.max(peak, eq); s.ddMax = Math.max(s.ddMax, peak - eq);
    });
    var decided = s.wins + s.losses;
    s.winRate = decided ? s.wins / decided : null;
    s.avgW = s.wins ? s.gw / s.wins : null;
    s.avgL = s.losses ? s.gl / s.losses : null;
    s.payoff = s.avgW != null && s.avgL ? s.avgW / s.avgL : null;
    s.pf = s.gl ? s.gw / s.gl : (s.gw ? Infinity : null);
    s.exp = s.n ? s.net / s.n : null;
    s.expR = s.rN ? s.rSum / s.rN : null;
    return s;
  }
  function byDay(list) {
    var m = {};
    list.forEach(function (t) { var k = closeKey(t); if (!k) return; (m[k] = m[k] || { pnl: 0, n: 0 }); m[k].pnl += t.pnl || 0; m[k].n++; });
    return m;
  }

  /* ---------- render: wspólne ---------- */
  function render() {
    renderAccountSelects();
    $("#ej-count").textContent = filtered().length;
    var empty = state.trades.length === 0;
    $("#ej-empty").hidden = !empty;
    $("#ej-dash").hidden = empty;
    if (view.tab === "pulpit" && !empty) renderDash();
    if (view.tab === "transakcje") renderTrades();
    if (view.tab === "analiza") renderAnalysis();
    if (view.tab === "challenge") renderChallenge();
    if (view.tab === "dane") renderData();
  }

  function accLabel(a) { return a.nazwa; }
  function renderAccountSelects() {
    var accs = allAccounts();
    var opts = accs.map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(accLabel(a)) + "</option>"; }).join("");
    var f = $("#ej-account-filter");
    var hasNone = state.trades.some(function (t) { return !t.kontoId; });
    f.innerHTML = '<option value="all">Wszystkie konta</option>' + opts + (hasNone && accs.length ? '<option value="none">Bez przypisanego konta</option>' : "");
    if (!$all("option", f).some(function (o) { return o.value === view.account; })) view.account = "all";
    f.value = view.account;
    var none = '<option value="">Bez konta</option>';
    var imp = $("#ej-import-account"), keep = imp.value;
    imp.innerHTML = none + opts; imp.value = keep && accById(keep) ? keep : (view.account !== "all" && view.account !== "none" ? view.account : "");
    $("#ej-tf-account").innerHTML = none + opts;
    var firms = [], sizes = [];
    accs.forEach(function (a) {
      if (a.firma && firms.indexOf(a.firma) < 0) firms.push(a.firma);
      if (a.r && sizes.indexOf(a.r) < 0) sizes.push(a.r);
    });
    firms.sort(); sizes.sort(function (a, b) { return a - b; });
    var ff = $("#ej-filter-firm"), fs = $("#ej-filter-size");
    if (ff) {
      ff.innerHTML = '<option value="all">Wszystkie firmy</option>' + firms.map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + "</option>"; }).join("");
      if (view.firm !== "all" && firms.indexOf(view.firm) < 0) view.firm = "all";
      ff.value = view.firm;
    }
    if (fs) {
      fs.innerHTML = '<option value="all">Każdy rozmiar</option>' + sizes.map(function (x) { return '<option value="' + x + '">' + usd0(x) + "</option>"; }).join("");
      if (view.size !== "all" && !sizes.some(function (x) { return String(x) === view.size; })) view.size = "all";
      fs.value = view.size;
    }
  }

  /* ---------- pulpit ---------- */
  function renderDash() {
    var list = filtered();
    var s = stats(list);
    var days = byDay(list), dk = Object.keys(days);
    var best = null, worst = null;
    dk.forEach(function (k) { var v = days[k].pnl; if (best == null || v > days[best].pnl) best = k; if (worst == null || v < days[worst].pnl) worst = k; });
    var kpis = [
      ["Wynik netto", '<span class="' + cls(s.net) + '">' + usd(s.net, true) + "</span>", s.n + " transakcji, " + dk.length + " dni"],
      ["Win rate", pct(s.winRate), s.wins + " zysków / " + s.losses + " strat"],
      ["Profit factor", s.pf === Infinity ? "∞" : num2(s.pf), "zyski brutto / straty brutto"],
      ["Expectancy", usd(s.exp, true), s.expR != null ? "średnio " + num2(s.expR) + " R na transakcję" : "dodaj SL, żeby liczyć R"],
      ["Średni zysk / strata", usd0(s.avgW) + " / " + usd0(s.avgL), "payoff " + num2(s.payoff)],
      ["Max drawdown", '<span class="neg">' + usd0(-s.ddMax) + "</span>", "od szczytu krzywej"],
      ["Najlepszy / najgorszy dzień", '<span class="pos">' + usd0(best ? days[best].pnl : null, true) + '</span> / <span class="neg">' + usd0(worst ? days[worst].pnl : null) + "</span>", best ? fmtDate(best) + " / " + fmtDate(worst) : ""],
      ["Serie", s.streakW + " zysków / " + s.streakL + " strat", "najdłuższe z rzędu"]
    ];
    $("#ej-kpis").innerHTML = kpis.map(function (k) { return '<div class="st"><dt>' + k[0] + "</dt><dd>" + k[1] + "<small>" + esc(k[2]) + "</small></dd></div>"; }).join("");
    var acc = view.account !== "all" && view.account !== "none" ? accById(view.account) : null;
    var start = acc && acc.r ? acc.r : Number(state.settings.capital) || 0;
    $("#ej-curve-note").textContent = "start " + usd0(start);
    $("#ej-curve").innerHTML = curveSvg(list, start, acc);
    if (!view.calMonth) { var last = dk.sort().pop() || todayKey(); view.calMonth = last.slice(0, 7); }
    renderCalendar(days);
    renderPln(list);
  }

  function curveSvg(list, start, acc) {
    if (!list.length) return '<p class="muted small">Brak transakcji.</p>';
    var W = 640, H = 220, L = 64, R = 12, T = 12, B = 26;
    var pts = [start], eq = start;
    list.forEach(function (t) { eq += t.pnl || 0; pts.push(eq); });
    var lines = [];
    var rules = acc ? accountRules(acc) : null;
    if (rules && rules.target != null) lines.push({ v: start + rules.target, c: "var(--accent)", t: "cel" });
    if (rules && rules.dd != null && rules.ddType === "statyczny") lines.push({ v: start - rules.dd, c: "var(--bad)", t: "drawdown" });
    var all = pts.concat(lines.map(function (l) { return l.v; }));
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
    if (hi === lo) { hi += 1; lo -= 1; }
    var padv = (hi - lo) * 0.08; lo -= padv; hi += padv;
    var X = function (i) { return L + (W - L - R) * (pts.length === 1 ? 0 : i / (pts.length - 1)); };
    var Y = function (v) { return T + (H - T - B) * (1 - (v - lo) / (hi - lo)); };
    var d = pts.map(function (v, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1); }).join("");
    var area = d + "L" + X(pts.length - 1).toFixed(1) + " " + (H - B) + "L" + L + " " + (H - B) + "Z";
    var ticks = [lo + (hi - lo) * 0.1, (lo + hi) / 2, hi - (hi - lo) * 0.1];
    var out = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Krzywa kapitału">';
    ticks.forEach(function (v) { out += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="ej-grid"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end" class="ej-tick">' + nf0.format(Math.round(v)) + "</text>"; });
    lines.forEach(function (l) { out += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(l.v) + '" y2="' + Y(l.v) + '" stroke="' + l.c + '" stroke-dasharray="4 4"/><text x="' + (W - R) + '" y="' + (Y(l.v) - 5) + '" text-anchor="end" class="ej-tick" fill="' + l.c + '">' + l.t + " " + nf0.format(l.v) + "</text>"; });
    out += '<path d="' + area + '" class="ej-area"/><path d="' + d + '" class="ej-line"/>';
    out += '<text x="' + L + '" y="' + (H - 6) + '" class="ej-tick">' + fmtDate(dayKey(list[0].open)) + '</text><text x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end" class="ej-tick">' + fmtDate(closeKey(list[list.length - 1])) + "</text>";
    return out + "</svg>";
  }

  function renderCalendar(days) {
    var y = parseInt(view.calMonth.slice(0, 4), 10), m = parseInt(view.calMonth.slice(5, 7), 10) - 1;
    $("#ej-cal-title").textContent = MONTHS[m] + " " + y;
    var first = new Date(y, m, 1), dim = new Date(y, m + 1, 0).getDate();
    var offset = (first.getDay() + 6) % 7;
    var html = '<div class="ej-cal"><div class="ej-cal-h">Pn</div><div class="ej-cal-h">Wt</div><div class="ej-cal-h">Śr</div><div class="ej-cal-h">Cz</div><div class="ej-cal-h">Pt</div><div class="ej-cal-h">Sb</div><div class="ej-cal-h">Nd</div><div class="ej-cal-h">Tydzień</div>';
    var cells = offset, week = 0, weekN = 0, monthSum = 0;
    for (var i = 0; i < offset; i++) html += '<div class="ej-cal-d ej-off"></div>';
    for (var d = 1; d <= dim; d++) {
      var k = y + "-" + pad(m + 1) + "-" + pad(d), v = days[k];
      html += '<div class="ej-cal-d ' + (v ? cls(v.pnl) : "") + '"><span class="ej-dn">' + d + "</span>" + (v ? "<b>" + usd0(v.pnl, true).replace(" USD", "") + "</b><small>" + v.n + " tr.</small>" : "") + "</div>";
      if (v) { week += v.pnl; weekN += v.n; monthSum += v.pnl; }
      cells++;
      if (cells % 7 === 0 || d === dim) {
        if (d === dim) while (cells % 7 !== 0) { html += '<div class="ej-cal-d ej-off"></div>'; cells++; }
        html += '<div class="ej-cal-d ej-cal-w ' + (weekN ? cls(week) : "") + '">' + (weekN ? "<b>" + usd0(week, true).replace(" USD", "") + "</b><small>" + weekN + " tr.</small>" : "") + "</div>";
        week = 0; weekN = 0;
      }
    }
    html += "</div><p class=\"small muted ej-cal-sum\">Miesiąc: <b class=\"" + cls(monthSum) + "\">" + usd(monthSum, true) + "</b></p>";
    $("#ej-cal").innerHTML = html;
  }

  /* ---------- PLN (NBP) ---------- */
  function nbpCache() { try { return JSON.parse(localStorage.getItem(KEY_NBP)) || {}; } catch (e) { return {}; } }
  function addDays(k, n) { var d = new Date(k + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function rateBefore(cache, k) {
    for (var i = 1; i <= 14; i++) { var p = addDays(k, -i); if (cache[p]) return { rate: cache[p], date: p }; }
    return null;
  }
  var nbpLoading = false;
  function ensureRates(keys, done) {
    var cache = nbpCache();
    var missing = keys.filter(function (k) { return !rateBefore(cache, k) && k <= todayKey(); });
    if (!missing.length || nbpLoading) return done(cache, null);
    missing.sort();
    var from = addDays(missing[0], -10), to = missing[missing.length - 1];
    if (to > todayKey()) to = todayKey();
    var chunks = [];
    for (var a = from; a <= to; a = addDays(a, 90)) { var b = addDays(a, 89); chunks.push([a, b > to ? to : b]); }
    nbpLoading = true;
    Promise.all(chunks.map(function (c) {
      return fetch("https://api.nbp.pl/api/exchangerates/rates/a/usd/" + c[0] + "/" + c[1] + "/?format=json")
        .then(function (r) { if (r.status === 404) return { rates: [] }; if (!r.ok) throw new Error(r.status); return r.json(); });
    })).then(function (res) {
      res.forEach(function (j) { (j.rates || []).forEach(function (x) { cache[x.effectiveDate] = x.mid; }); });
      try { localStorage.setItem(KEY_NBP, JSON.stringify(cache)); } catch (e) {}
      nbpLoading = false; done(cache, null);
    }).catch(function (e) { nbpLoading = false; done(cache, e); });
  }
  function renderPln(list) {
    var box = $("#ej-pln");
    var days = byDay(list), keys = Object.keys(days).sort();
    if (!keys.length) { box.innerHTML = ""; return; }
    box.innerHTML = '<p class="small muted">Pobieram kursy NBP…</p>';
    ensureRates(keys, function (cache, err) {
      var total = 0, missing = 0, byYear = {}, byMonth = {};
      keys.forEach(function (k) {
        var r = rateBefore(cache, k);
        if (!r) { missing++; return; }
        var v = days[k].pnl * r.rate; total += v;
        byYear[k.slice(0, 4)] = (byYear[k.slice(0, 4)] || 0) + v;
        byMonth[k.slice(0, 7)] = (byMonth[k.slice(0, 7)] || 0) + v;
      });
      var rows = Object.keys(byMonth).sort().reverse().slice(0, 12).map(function (mk) {
        return "<tr><td>" + MONTHS[parseInt(mk.slice(5, 7), 10) - 1] + " " + mk.slice(0, 4) + '</td><td class="n ' + cls(byMonth[mk]) + '">' + pln(byMonth[mk]) + "</td></tr>";
      }).join("");
      var years = Object.keys(byYear).sort().reverse().map(function (y) { return "<b>" + y + ":</b> <span class=\"" + cls(byYear[y]) + "\">" + pln(byYear[y]) + "</span>"; }).join(" · ");
      box.innerHTML = '<div class="ej-pln"><div><p class="ej-big ' + cls(total) + '">' + pln(total) + '</p><p class="small muted">' + years + "</p>" +
        (missing ? '<p class="small ej-warn">' + (err ? "Nie udało się pobrać kursów NBP (" + esc(err.message || "błąd sieci") + "). " : "") + "Bez kursu: " + missing + " dni.</p>" : "") +
        '<p class="small muted">Przeliczenie dzienne: wynik dnia × kurs średni USD z tabeli A NBP z poprzedniego dnia roboczego. To szacunek do własnych notatek, a nie rozliczenie PIT.</p></div>' +
        '<table class="ej-table ej-mini"><thead><tr><th>Miesiąc</th><th class="n">Wynik</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
    });
  }

  /* ---------- transakcje ---------- */
  function renderTrades() {
    var q = view.search.trim().toLowerCase();
    var list = filtered().reverse().filter(function (t) {
      if (!q) return true;
      return [t.instrument, t.setup, t.note, t.emocje, (t.bledy || []).join(" ")].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    var shown = list.slice(0, 500);
    $("#ej-trades tbody").innerHTML = shown.map(function (t) {
      var a = t.kontoId ? accById(t.kontoId) : null, r = rMultiple(t);
      return '<tr data-id="' + esc(t.id) + '" tabindex="0"><td>' + fmtDate(t.open) + "</td><td>" + esc(a ? a.nazwa : "–") + "</td><td><b>" + esc(t.instrument) + "</b></td><td>" + (t.dir === "S" ? "Short" : "Long") +
        '</td><td class="n">' + (t.qty != null ? nf2.format(t.qty).replace(/,00$/, "") : "") + '</td><td class="n">' + (t.entry != null ? t.entry : "") + '</td><td class="n">' + (t.exit != null ? t.exit : "") +
        '</td><td class="n ' + cls(t.pnl) + '">' + usd(t.pnl, true).replace(" USD", "") + '</td><td class="n">' + (r != null ? num2(r) : "") + "</td><td>" + esc(t.setup || "") + (t.bledy && t.bledy.length ? ' <span class="ej-tagerr" title="' + esc(t.bledy.join(", ")) + '">' + t.bledy.length + " bł.</span>" : "") +
        '</td><td><button class="btn link ej-edit" data-id="' + esc(t.id) + '">Edytuj</button></td></tr>';
    }).join("") || '<tr><td colspan="11" class="muted">Brak transakcji.</td></tr>';
    $("#ej-trades-note").textContent = list.length > 500 ? "Pokazujemy 500 najnowszych z " + list.length + " transakcji." : "";
  }

  /* ---------- analiza ---------- */
  function groupTable(title, list, keyFn, note) {
    var g = {};
    list.forEach(function (t) {
      var ks = keyFn(t); if (!Array.isArray(ks)) ks = [ks];
      ks.forEach(function (k) { if (k == null || k === "") return; (g[k] = g[k] || []).push(t); });
    });
    var rows = Object.keys(g).map(function (k) { return { k: k, s: stats(g[k]) }; }).sort(function (a, b) { return b.s.net - a.s.net; });
    if (!rows.length) return "";
    return '<div class="panel ej-card"><h3>' + esc(title) + "</h3>" + (note ? '<p class="small muted">' + esc(note) + "</p>" : "") +
      '<table class="ej-table ej-mini"><thead><tr><th></th><th class="n">Tr.</th><th class="n">Win rate</th><th class="n">Wynik</th><th class="n">Średnio</th><th class="n">PF</th></tr></thead><tbody>' +
      rows.map(function (r) { return "<tr><td>" + esc(r.k) + '</td><td class="n">' + r.s.n + '</td><td class="n">' + pct(r.s.winRate) + '</td><td class="n ' + cls(r.s.net) + '">' + usd0(r.s.net, true) + '</td><td class="n ' + cls(r.s.exp) + '">' + usd0(r.s.exp, true) + '</td><td class="n">' + (r.s.pf === Infinity ? "∞" : num2(r.s.pf)) + "</td></tr>"; }).join("") +
      "</tbody></table></div>";
  }
  function renderAnalysis() {
    var list = filtered();
    if (!list.length) { $("#ej-breakdowns").innerHTML = '<p class="muted">Brak transakcji do analizy.</p>'; return; }
    var errs = groupTable("Koszt błędów", list.filter(function (t) { return t.bledy && t.bledy.length; }), function (t) { return t.bledy; }, "Wynik transakcji oznaczonych danym błędem. Ujemna kwota to tyle, ile kosztował Cię ten błąd.");
    $("#ej-breakdowns").innerHTML = [
      groupTable("Setup", list, function (t) { return t.setup || "Bez setupu"; }),
      groupTable("Instrument", list, function (t) { return rootSymbol(t.instrument); }),
      groupTable("Sesja (czas polski)", list, session),
      groupTable("Dzień tygodnia", list, function (t) { return t.open ? WEEKDAYS[new Date(t.open.slice(0, 10) + "T12:00:00").getDay()] : null; }),
      groupTable("Godzina otwarcia", list, function (t) { var h = (t.open || "").slice(11, 13); return h ? h + ":00" : null; }),
      groupTable("Kierunek", list, function (t) { return t.dir === "S" ? "Short" : "Long"; }),
      groupTable("Emocje przed wejściem", list, function (t) { return t.emocje || null; }),
      groupTable("Pewność 1–5", list, function (t) { return t.pewnosc ? "Pewność " + t.pewnosc : null; }),
      groupTable("Zgodność z planem", list, function (t) { return t.plan === "tak" ? "Zgodnie z planem" : t.plan === "nie" ? "Poza planem" : null; }),
      errs
    ].join("");
  }

  /* ---------- prop challenge ---------- */
  function findFirm(a) {
    var f = FIRMS.filter(function (x) { return x.nazwa === a.firma; })[0];
    if (!f) return {};
    var p = (f.plany || []).filter(function (x) { return x.nazwa === a.plan; })[0] || null;
    var k = p ? (p.konta || []).filter(function (x) { return x.r === a.r; })[0] || null : null;
    return { f: f, p: p, k: k };
  }
  function firstPct(s) { var m = String(s || "").match(/(\d+)\s*%/); return m ? parseInt(m[1], 10) / 100 : null; }
  function accountRules(a) {
    var x = findFirm(a);
    var g = a.reguly || (window.ECKonta ? window.ECKonta.regulyZFirmy(a.firma, a.plan, a.r) : null);
    if (!g) return null;
    var funded = a.status === "funded", ph = a.status === "faza2" ? 1 : a.status === "faza1" ? 0 : -1;
    var cele = g.cele || [];
    var kp = String(g.kons || "").split("/");
    var md = parseInt(String(g.minDni || "").match(/\d+/), 10);
    return {
      ddType: g.ddTyp, ddOpis: g.ddOpis, dd: g.dd, daily: g.dzien,
      target: ph >= 0 && cele[ph] != null ? cele[ph] : null,
      kons: firstPct(funded ? kp[1] : kp[0]),
      minDays: funded || isNaN(md) ? null : md,
      firm: x.f || { nazwa: a.firma }, plan: x.p || {}
    };
  }
  function evaluate(a) {
    var rules = accountRules(a);
    var list = state.trades.filter(function (t) { return t.kontoId === a.id && (!a.start || closeKey(t) >= a.start); })
      .sort(function (x, y) { return (x.close || x.open) < (y.close || y.open) ? -1 : 1; });
    var start = a.r || 0, bal = start, peak = start, floor = null, breach = null, dailyBreach = null;
    var days = byDay(list), keys = Object.keys(days).sort();
    var intraday = rules && /intraday/i.test(rules.ddOpis || "");
    if (rules && rules.dd != null) floor = start - rules.dd;
    if (rules && rules.dd != null && rules.ddType === "trailing" && intraday) {
      list.forEach(function (t) {
        bal += t.pnl || 0;
        if (bal > peak) { peak = bal; floor = Math.min(start, peak - rules.dd); }
        if (bal <= floor && !breach) breach = closeKey(t);
      });
    } else {
      keys.forEach(function (k) {
        bal += days[k].pnl;
        if (rules && rules.dd != null) {
          if (bal <= floor && !breach) breach = k;
          if (rules.ddType === "trailing" && bal > peak) { peak = bal; floor = Math.min(start, peak - rules.dd); }
        }
      });
    }
    if (rules && rules.daily != null) keys.forEach(function (k) { if (-days[k].pnl >= rules.daily && !dailyBreach) dailyBreach = k; });
    var profit = bal - start, bestDay = 0;
    keys.forEach(function (k) { if (days[k].pnl > bestDay) bestDay = days[k].pnl; });
    var share = profit > 0 ? bestDay / profit : null;
    var today = days[todayKey()] ? days[todayKey()].pnl : 0;
    return { rules: rules, list: list, bal: bal, profit: profit, floor: floor, breach: breach, dailyBreach: dailyBreach, days: keys.length, bestDay: bestDay, share: share, today: today };
  }
  function meter(label, value, max, good, sub) {
    var w = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
    return '<div class="ej-meter"><div class="ej-meter-h"><span>' + label + "</span><b>" + sub + '</b></div><div class="ej-bar-bg"><div class="ej-bar-fg ' + (good ? "ok" : "bad") + '" style="width:' + (w * 100).toFixed(1) + '%"></div></div></div>';
  }
  function renderChallenge() {
    var box = $("#ej-challenge");
    var accs = allAccounts();
    if (!accs.length) {
      box.innerHTML = '<div class="panel ej-empty"><h3>Nie masz jeszcze konta prop w dzienniku</h3><p class="muted">Dodaj konto w <a href="../konta/">Moich kontach</a>: wybierasz firmę, plan i rozmiar z bazy porównywarki, a dziennik sam weźmie z niego reguły. Możesz też wczytać przykładowe dane z kontem Apex 50K.</p><div class="cta"><a class="btn primary" href="../konta/">Dodaj konto</a><button class="btn" data-action="demo">Wczytaj przykład</button><a class="btn link" href="../#propy">Najpierw wybierz firmę w porównywarce →</a></div></div>';
      return;
    }
    var show = view.account !== "all" && view.account !== "none" ? accs.filter(function (a) { return a.id === view.account; }) : accs;
    box.innerHTML = '<div class="ej-grid2">' + show.map(function (a) {
      var e = evaluate(a), r = e.rules;
      var head = '<div class="ej-card-h"><h3>' + esc(a.nazwa) + '</h3><span class="ej-pill">' + esc({ faza1: "Faza 1", faza2: "Faza 2", funded: "Funded", stracone: "Stracone", zakonczone: "Zakończone" }[a.status] || a.status) + "</span></div>" +
        '<p class="small muted">' + esc(a.firma + " " + a.plan + " · " + usd0(a.r)) + (a.start ? " · od " + fmtDate(a.start) : "") + (a.zrodlo === "menedzer" ? " · z menedżera kont" : "") + "</p>";
      if (!r) return '<div class="panel ej-card">' + head + '<p class="small ej-warn">Nie znaleźliśmy reguł tego planu w bazie porównywarki. Statystyki konta zobaczysz na pulpicie po wybraniu go z listy.</p></div>';
      var verdict, vcls;
      if (e.breach) { verdict = "Drawdown przekroczony " + fmtDate(e.breach) + ". Sprawdź status w panelu firmy."; vcls = "bad"; }
      else if (e.dailyBreach && /hard|twardy/i.test(r.plan.uwaga || "twardy")) { verdict = "Dzienny limit straty przekroczony " + fmtDate(e.dailyBreach) + "."; vcls = "bad"; }
      else if (r.target != null && e.profit >= r.target && (r.minDays == null || e.days >= r.minDays) && (r.kons == null || e.share == null || e.share <= r.kons)) { verdict = "Cel osiągnięty i reguły spełnione. Sprawdź zaliczenie w panelu firmy."; vcls = "ok"; }
      else { verdict = e.list.length ? "W trakcie" : "Brak transakcji przypisanych do tego konta."; vcls = ""; }
      var toDd = e.floor != null ? e.bal - e.floor : null;
      var out = head + '<p class="ej-verdict ' + vcls + '">' + esc(verdict) + "</p>";
      out += '<dl class="ej-kv"><div><dt>Saldo</dt><dd>' + usd0(e.bal) + '</dd></div><div><dt>Wynik</dt><dd class="' + cls(e.profit) + '">' + usd0(e.profit, true) + "</dd></div><div><dt>Transakcje / dni</dt><dd>" + e.list.length + " / " + e.days + "</dd></div></dl>";
      if (r.target != null) out += meter("Do celu " + usd0(r.target), Math.max(0, e.profit), r.target, true, e.profit >= r.target ? "osiągnięty" : "zostało " + usd0(r.target - e.profit));
      if (r.dd != null) out += meter("Bufor do drawdownu (" + esc(r.ddOpis || r.ddType) + ")", toDd, r.dd, toDd > r.dd * 0.3, toDd > 0 ? usd0(toDd) + " · granica " + usd0(e.floor) : "przekroczony");
      if (r.daily != null) out += meter("Limit dzienny " + usd0(r.daily) + ", dziś", Math.max(0, r.daily + Math.min(0, e.today)), r.daily, -e.today < r.daily * 0.7, "zostało " + usd0(r.daily + Math.min(0, e.today)));
      var notes = [];
      if (r.minDays != null) notes.push("Dni z transakcją: <b>" + e.days + " z min. " + r.minDays + "</b>" + (e.days >= r.minDays ? " ✓" : ""));
      if (r.kons != null) {
        var need = e.bestDay > 0 ? e.bestDay / r.kons : null;
        notes.push("Konsystencja ≤ " + pct(r.kons) + ": najlepszy dzień to <b>" + (e.share != null ? pct(e.share) : "–") + "</b> zysku" + (need && e.profit < need ? ", potrzebny zysk co najmniej " + usd0(need) : e.share != null ? " ✓" : ""));
      }
      if (e.dailyBreach) notes.push('<span class="ej-warn">Dzień ze stratą ponad limit dzienny: ' + fmtDate(e.dailyBreach) + "</span>");
      if (r.plan.uwaga) notes.push(esc(r.plan.uwaga));
      out += '<ul class="ej-notes small">' + notes.map(function (n) { return "<li>" + n + "</li>"; }).join("") + "</ul>";
      out += '<p class="small ej-links">' + (r.firm.link ? '<a href="' + esc(r.firm.link) + '" data-firm="' + esc(r.firm.nazwa) + '" target="_blank" rel="sponsored noopener">Panel ' + esc(r.firm.nazwa) + " ↗</a> · " : "") + '<a href="../#propy">Szukasz kolejnego konta? Porównaj firmy →</a></p>';
      return '<div class="panel ej-card">' + out + "</div>";
    }).join("") + "</div>" +
      '<p class="small muted">Drawdown trailing liczymy na zamknięciach dni (EOD) albo po każdej transakcji (intraday), bez niezrealizowanego wyniku w trakcie pozycji, i zatrzymujemy go na saldzie startowym. Firmy różnią się szczegółami, więc traktuj to jako ostrzeżenie, a nie werdykt.</p>';
  }

  /* ---------- import i dane ---------- */
  function renderData() {
    var mgr = managerAccounts();
    $("#ej-acc-src").innerHTML = mgr.length ? "Konta z menedżera kont (" + mgr.length + "). Dodajesz je i zmieniasz w <a href=\"../konta/\">Moich kontach</a>." : "Konta prop dodajesz w <a href=\"../konta/\">Moich kontach</a>: firma, plan, rozmiar, koszty i wypłaty. Pojawią się tu same, a dziennik przypisze do nich transakcje i włączy tryb challenge.";
    $("#ej-acclist").innerHTML = allAccounts().map(function (a) {
      var n = state.trades.filter(function (t) { return t.kontoId === a.id; }).length;
      return "<li><span><b>" + esc(a.nazwa) + '</b> <span class="small muted">' + esc(a.firma + " " + a.plan + " · " + usd0(a.r)) + " · " + n + " tr.</span></span>" +
        (a.zrodlo === "menedzer" ? '<a class="small" href="../konta/">Zmień</a>' : '<button class="btn link" data-delacc="' + esc(a.id) + '">Usuń przykład</button>') + "</li>";
    }).join("") || '<li class="muted small">Brak kont.</li>';
    $("#ej-set-capital").value = state.settings.capital;
    $("#ej-set-setups").value = state.settings.setups.join(", ");
    $("#ej-set-errors").value = state.settings.errors.join(", ");
    $("#ej-backup-note").textContent = state.lastBackup ? "Ostatnia kopia: " + fmtDate(state.lastBackup) : "Nie pobrano jeszcze kopii.";
  }
  /* CSV */
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, "");
    var firstLine = text.split(/\r?\n/)[0] || "";
    var delim = [",", ";", "\t"].map(function (d) { return [d, firstLine.split(d).length]; }).sort(function (a, b) { return b[1] - a[1]; })[0][0];
    var rows = [], row = [], cur = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === delim) { row.push(cur); cur = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
      else cur += c;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    rows = rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ""; }); });
    var head = (rows.shift() || []).map(function (h) { return h.trim(); });
    return { head: head, rows: rows };
  }
  function num(s) {
    if (s == null) return null;
    s = String(s).trim();
    if (!s) return null;
    var neg = /^\(.*\)$/.test(s.replace(/[$€£\s]/g, "")) || /^-|^\$\s*-|^−/.test(s) || /\$\(/.test(s);
    s = s.replace(/[^\d.,]/g, "");
    if (!s) return null;
    var lc = s.lastIndexOf(","), ld = s.lastIndexOf(".");
    if (lc >= 0 && ld >= 0) s = lc > ld ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    else if (lc >= 0) s = /,\d{1,2}$/.test(s) && s.split(",").length === 2 ? s.replace(",", ".") : s.replace(/,/g, "");
    var v = parseFloat(s);
    return isNaN(v) ? null : (neg ? -v : v);
  }
  function parseDate(s) {
    s = String(s || "").trim();
    if (!s) return null;
    var m, y, mo, d, h = 0, mi = 0, se = 0;
    var tm = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])?/);
    if (tm) { h = +tm[1]; mi = +tm[2]; se = +(tm[3] || 0); if (tm[4]) { var pm = /p/i.test(tm[4]); if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; } }
    if ((m = s.match(/^(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})/))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/))) { d = +m[1]; mo = +m[2]; y = +m[3]; }
    else if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/))) { mo = +m[1]; d = +m[2]; y = +m[3]; if (y < 100) y += 2000; if (mo > 12) { var t = mo; mo = d; d = t; } }
    else return null;
    return y + "-" + pad(mo) + "-" + pad(d) + "T" + pad(h) + ":" + pad(mi) + ":" + pad(se);
  }
  function col(head, names) {
    var low = head.map(function (h) { return h.toLowerCase(); });
    for (var i = 0; i < names.length; i++) { var j = low.indexOf(names[i].toLowerCase()); if (j >= 0) return j; }
    return -1;
  }
  function detect(csv) {
    var h = csv.head;
    if (col(h, ["buyPrice"]) >= 0 && col(h, ["sellPrice"]) >= 0 && col(h, ["boughtTimestamp"]) >= 0) return "tradovate";
    if (col(h, ["Market pos."]) >= 0 && col(h, ["Entry price"]) >= 0) return "ninjatrader";
    if (col(h, ["Symbol"]) >= 0 && col(h, ["Type", "Typ"]) >= 0 && col(h, ["Volume", "Size", "Wolumen"]) >= 0 &&
        col(h, ["Profit"]) >= 0 && (col(h, ["Position", "Ticket", "Pozycja"]) >= 0) &&
        (col(h, ["Commission", "Swap"]) >= 0) && (col(h, ["Price", "Cena"]) >= 0)) return "metatrader";
    return null;
  }
  function fromTradovate(csv) {
    var h = csv.head, c = {
      sym: col(h, ["symbol"]), qty: col(h, ["qty"]), bp: col(h, ["buyPrice"]), sp: col(h, ["sellPrice"]), pnl: col(h, ["pnl"]),
      bt: col(h, ["boughtTimestamp"]), st: col(h, ["soldTimestamp"])
    };
    return csv.rows.map(function (r) {
      var bt = parseDate(r[c.bt]), st = parseDate(r[c.st]);
      var long = !bt || !st || bt <= st;
      return { instrument: rootSymbol(r[c.sym]), dir: long ? "L" : "S", qty: num(r[c.qty]), entry: num(long ? r[c.bp] : r[c.sp]), exit: num(long ? r[c.sp] : r[c.bp]),
        open: long ? bt : st, close: long ? st : bt, pnl: num(r[c.pnl]), fees: 0 };
    });
  }
  function fromNinja(csv) {
    var h = csv.head, c = {
      sym: col(h, ["Instrument"]), pos: col(h, ["Market pos."]), qty: col(h, ["Qty", "Quantity"]), ep: col(h, ["Entry price"]), xp: col(h, ["Exit price"]),
      et: col(h, ["Entry time"]), xt: col(h, ["Exit time"]), pnl: col(h, ["Profit"]), com: col(h, ["Commission"])
    };
    return csv.rows.map(function (r) {
      return { instrument: rootSymbol(r[c.sym]), dir: /short/i.test(r[c.pos]) ? "S" : "L", qty: num(r[c.qty]), entry: num(r[c.ep]), exit: num(r[c.xp]),
        open: parseDate(r[c.et]), close: parseDate(r[c.xt]), pnl: num(r[c.pnl]), fees: c.com >= 0 ? Math.abs(num(r[c.com]) || 0) : 0 };
    });
  }
  /* MT5/MT4: eksport historii pozycji. Kolumny Time i Price występują dwa razy
     (otwarcie i zamknięcie) albo raz; wiersze balance/deposit/credit pomijamy. */
  function fromMetaTrader(csv) {
    var h = csv.head;
    var cols = function (names) {
      var out = [];
      h.forEach(function (x, i) { if (names.indexOf(x.toLowerCase()) >= 0) out.push(i); });
      return out;
    };
    var times = cols(["time", "open time", "czas", "czas otwarcia"]);
    var closeTimes = cols(["close time", "czas zamknięcia"]);
    var prices = cols(["price", "cena"]);
    var c = {
      sym: col(h, ["Symbol"]), type: col(h, ["Type", "Typ"]), vol: col(h, ["Volume", "Size", "Wolumen"]),
      sl: col(h, ["S/L", "SL", "Stop loss"]), com: col(h, ["Commission", "Prowizja"]),
      swap: col(h, ["Swap"]), profit: col(h, ["Profit"])
    };
    var openT = times[0], closeT = closeTimes.length ? closeTimes[0] : times[1];
    var entryP = prices[0], exitP = prices[1];
    /* ceny MT4/MT5 bywają z przecinkiem dziesiętnym (1,0500): num() uznałby go za separator tysięcy */
    var nmt = function (s) {
      s = String(s == null ? "" : s).trim().replace(/[\s ]/g, "");
      if (/^-?\d+,\d+$/.test(s)) s = s.replace(",", ".");
      return num(s);
    };
    var out = [];
    csv.rows.forEach(function (r) {
      var type = String(r[c.type] || "").trim().toLowerCase();
      if (/balance|deposit|credit|withdraw|transfer|wpłat|wypłat/.test(type)) return;
      if (type !== "buy" && type !== "sell") return;
      var profit = nmt(r[c.profit]), swap = c.swap >= 0 ? nmt(r[c.swap]) || 0 : 0, com = c.com >= 0 ? nmt(r[c.com]) || 0 : 0;
      out.push({
        instrument: String(r[c.sym] || "").trim().toUpperCase(),
        dir: type === "sell" ? "S" : "L",
        qty: nmt(r[c.vol]),
        entry: entryP != null ? nmt(r[entryP]) : null,
        exit: exitP != null ? nmt(r[exitP]) : null,
        sl: c.sl >= 0 ? nmt(r[c.sl]) : null,
        open: openT != null ? parseDate(r[openT]) : null,
        close: closeT != null ? parseDate(r[closeT]) : null,
        pnl: profit == null ? null : Math.round((profit + swap + com) * 100) / 100,
        fees: Math.abs(com)
      });
    });
    return out;
  }
  var MAP_FIELDS = [
    ["open", "Data otwarcia *", ["open time", "open", "entry time", "czas otwarcia", "otwarcie", "data otwarcia", "date", "data", "time"]],
    ["close", "Data zamknięcia", ["close time", "close", "exit time", "czas zamknięcia", "zamknięcie", "data zamknięcia"]],
    ["instrument", "Instrument *", ["symbol", "instrument", "market", "rynek"]],
    ["dir", "Kierunek", ["type", "typ", "side", "direction", "kierunek", "market pos."]],
    ["qty", "Ilość", ["volume", "wolumen", "qty", "quantity", "lots", "ilość"]],
    ["entry", "Cena wejścia", ["open price", "entry price", "cena otwarcia", "entry"]],
    ["exit", "Cena wyjścia", ["close price", "exit price", "cena zamknięcia", "exit"]],
    ["pnl", "Wynik (P&L) *", ["profit", "gross p/l", "net p/l", "p/l", "pnl", "zysk", "wynik", "profit/loss"]],
    ["fees", "Prowizje", ["commission", "prowizja", "fees", "opłaty"]]
  ];
  function showMapper(csv) {
    var m = $("#ej-mapper");
    var opts = '<option value="-1">—</option>' + csv.head.map(function (h, i) { return '<option value="' + i + '">' + esc(h) + "</option>"; }).join("");
    m.innerHTML = '<p class="small"><b>Nie rozpoznaliśmy formatu.</b> Wskaż, która kolumna co zawiera (* wymagane). Kwoty traktujemy jako USD.</p><div class="ej-fgrid">' +
      MAP_FIELDS.map(function (f) { return '<label class="ej-field"><span>' + f[1] + '</span><select data-map="' + f[0] + '">' + opts + "</select></label>"; }).join("") +
      '</div><div class="cta ej-cta-s"><button class="btn primary sm" id="ej-map-go">Importuj ' + csv.rows.length + " wierszy</button></div>";
    MAP_FIELDS.forEach(function (f) { var i = col(csv.head, f[2]); if (i >= 0) $('[data-map="' + f[0] + '"]', m).value = i; });
    m.hidden = false;
    $("#ej-map-go").onclick = function () {
      var c = {}; $all("[data-map]", m).forEach(function (s) { c[s.dataset.map] = parseInt(s.value, 10); });
      if (c.open < 0 || c.instrument < 0 || c.pnl < 0) { alertBox("Wskaż co najmniej datę otwarcia, instrument i wynik."); return; }
      var g = function (r, k) { return c[k] >= 0 ? r[c[k]] : null; };
      var trades = csv.rows.map(function (r) {
        var d = String(g(r, "dir") || "");
        return { instrument: rootSymbol(g(r, "instrument")), dir: /sell|short|sprzeda|^s$/i.test(d) ? "S" : "L", qty: num(g(r, "qty")), entry: num(g(r, "entry")), exit: num(g(r, "exit")),
          open: parseDate(g(r, "open")), close: parseDate(g(r, "close")), pnl: num(g(r, "pnl")), fees: Math.abs(num(g(r, "fees")) || 0) };
      });
      m.hidden = true;
      finishImport(trades, "własne mapowanie");
    };
  }
  function tradeKey(t) { return [t.open, t.instrument, t.qty, t.entry, t.exit, t.pnl].join("|"); }
  /* rozpoznanie firmy/konta z nazwy pliku i treści (numer konta, serwer, symbole) */
  var importHint = null;
  function guessAccount(fileName, text) {
    var hay = (fileName + "\n" + String(text || "").slice(0, 20000)).toLowerCase();
    var aliases = [
      ["FTMO", /ftmo|\.cash\b/], ["The5ers", /the ?5ers|5ers/], ["FundedNext", /fundednext/],
      ["Bulenox", /bulenox/], ["E8 Markets", /e8 ?markets/], ["E8 Futures", /e8 ?futures/],
      ["Tradeify", /tradeify/], ["Lucid", /lucid/], ["Phidias", /phidias/], ["Apex", /apex/],
      ["Vest Markets", /vest ?markets/], ["Breakout", /breakout/],
      ["MyFundedFutures", /my ?funded ?futures|mffu/], ["FundingPips", /funding ?pips/], ["Maven", /maven ?trading/]
    ];
    var firma = null;
    for (var i = 0; i < aliases.length; i++) if (aliases[i][1].test(hay)) { firma = aliases[i][0]; break; }
    if (!firma) {
      var accs = allAccounts();
      for (var j = 0; j < accs.length; j++) if (accs[j].firma && hay.indexOf(accs[j].firma.toLowerCase()) >= 0) { firma = accs[j].firma; break; }
    }
    var numer = (String(fileName).match(/\b(\d{6,})\b/) || hay.match(/(?:account|konto|login)[:\s#]*(\d{5,})/) || [])[1] || null;
    var serwer = (hay.match(/\b([a-z0-9]+(?:-[a-z0-9]+)*-(?:server|live|demo)\d*)\b/) || [])[1] || null;
    if (!firma && !numer && !serwer) return null;
    return { firma: firma, numer: numer, serwer: serwer };
  }
  function applyImportHint(hint) {
    importHint = hint;
    if (!hint || !hint.firma) return;
    var sel = $("#ej-import-account");
    if (sel.value) return; /* użytkownik wybrał konto ręcznie: nie zmieniamy */
    var match = allAccounts().filter(function (a) { return a.firma === hint.firma; });
    if (!match.length) return;
    var active = match.filter(function (a) { return a.aktywne; });
    sel.value = (active[0] || match[0]).id;
    hint.przypisano = (active[0] || match[0]).nazwa;
  }
  function hintText() {
    var h = importHint;
    if (!h) return "";
    var parts = [];
    if (h.firma) parts.push("wygląda na konto <b>" + esc(h.firma) + "</b>");
    if (h.numer) parts.push("numer konta " + esc(h.numer));
    if (h.serwer) parts.push("serwer " + esc(h.serwer));
    if (!parts.length) return "";
    return '<p class="small muted">Rozpoznanie pliku: ' + parts.join(", ") + "." +
      (h.przypisano ? " Przypisaliśmy import do konta „" + esc(h.przypisano) + "” z menedżera; jeśli to nie to konto, zmień wybór i zaimportuj jeszcze raz." : " Sprawdź, czy przypisanie do konta powyżej jest poprawne.") + "</p>";
  }
  function finishImport(rows, source) {
    var acc = $("#ej-import-account").value || null;
    var keys = {}; state.trades.forEach(function (t) { keys[tradeKey(t)] = true; });
    var added = 0, dup = 0, bad = 0, from = null, to = null;
    rows.forEach(function (t) {
      if (!t.open || !t.instrument || t.pnl == null) { bad++; return; }
      var k = closeKey(t);
      if (!from || k < from) from = k;
      if (!to || k > to) to = k;
      if (keys[tradeKey(t)]) { dup++; return; }
      keys[tradeKey(t)] = true;
      t.id = uid(); t.kontoId = acc; t.bledy = []; t.zrodlo = source;
      state.trades.push(t); added++;
    });
    save();
    var zakres = from ? " Zakres dat w pliku: <b>" + fmtDate(from) + (to && to !== from ? " – " + fmtDate(to) : "") + "</b>." : "";
    $("#ej-import-result").innerHTML = '<p class="ej-ok">Zaimportowano <b>' + added + "</b> transakcji (" + esc(source) + ")." + zakres + (dup ? " Pominięto " + dup + " już zapisanych." : "") + (bad ? " " + bad + " wierszy bez daty, instrumentu lub wyniku pominięto." : "") + "</p>" +
      hintText() +
      (source === "Tradovate" ? '<p class="small muted">Plik Performance z Tradovate podaje wynik bez prowizji. Jeśli chcesz wynik netto, dopisz prowizje w transakcjach.</p>' : "") +
      (source === "MT5/MT4" ? '<p class="small muted">Wynik liczony netto: profit + swap + prowizja. Wiersze wpłat i wypłat (balance) pominięto.</p>' : "");
    importHint = null;
    render();
  }
  function handleFile(file) {
    if (!file) return;
    var rd = new FileReader();
    rd.onload = function () {
      var text = String(rd.result);
      var csv = parseCSV(text);
      if (!csv.head.length || !csv.rows.length) { alertBox("Plik jest pusty albo nie jest plikiem CSV."); return; }
      applyImportHint(guessAccount(file.name, text));
      var kind = detect(csv);
      $("#ej-mapper").hidden = true;
      if (kind === "tradovate") finishImport(fromTradovate(csv), "Tradovate");
      else if (kind === "ninjatrader") finishImport(fromNinja(csv), "NinjaTrader");
      else if (kind === "metatrader") finishImport(fromMetaTrader(csv), "MT5/MT4");
      else { $("#ej-import-result").innerHTML = hintText(); showMapper(csv); }
    };
    rd.readAsText(file);
  }

  /* kopia */
  function download(name, text, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function backup() {
    state.lastBackup = new Date().toISOString().slice(0, 16);
    save();
    download("edgejournal-kopia-" + todayKey() + ".json", JSON.stringify(state, null, 1), "application/json");
    renderData();
  }
  function exportCsv() {
    var cols = ["open", "close", "konto", "instrument", "dir", "qty", "entry", "exit", "sl", "pnl", "fees", "R", "setup", "emocje", "pewnosc", "plan", "bledy", "link", "note"];
    var lines = [cols.join(";")].concat(filtered().map(function (t) {
      var a = t.kontoId ? accById(t.kontoId) : null;
      var v = { open: t.open, close: t.close, konto: a ? a.nazwa : "", instrument: t.instrument, dir: t.dir, qty: t.qty, entry: t.entry, exit: t.exit, sl: t.sl, pnl: t.pnl, fees: t.fees, R: rMultiple(t), setup: t.setup, emocje: t.emocje, pewnosc: t.pewnosc, plan: t.plan, bledy: (t.bledy || []).join(", "), link: t.link, note: t.note };
      return cols.map(function (c) { var x = v[c] == null ? "" : String(v[c]); if (typeof v[c] === "number") x = x.replace(".", ","); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(";");
    }));
    download("edgejournal-" + todayKey() + ".csv", "\uFEFF" + lines.join("\r\n"), "text/csv");
  }
  function restore(file) {
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var d = JSON.parse(String(rd.result));
        if (!d || d.version !== 1 || !Array.isArray(d.trades)) throw new Error("format");
        if (state.trades.length && !confirm("Wczytanie kopii zastąpi obecne dane (" + state.trades.length + " transakcji). Kontynuować?")) return;
        localStorage.setItem(KEY, JSON.stringify(d));
        state = load(); view.account = "all"; view.calMonth = null;
        $("#ej-backup-note").textContent = "Wczytano kopię: " + state.trades.length + " transakcji.";
        render();
      } catch (e) { $("#ej-backup-note").textContent = "To nie jest kopia EdgeJournal."; }
    };
    rd.readAsText(file);
  }

  /* przykładowe dane */
  function demo() {
    var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })(42);
    var acc = { id: "demo-apex50", nazwa: "Apex 50K (przykład)", firma: "Apex", plan: "EOD", r: 50000, kat: "futures", status: "faza1", start: addDays(todayKey(), -12), demo: true, zrodlo: "przyklad" };
    if (!accById(acc.id)) state.accounts.push(acc);
    var setups = state.settings.setups, emo = ["Spokój", "Spokój", "Pewność siebie", "Niecierpliwość", "Strach", "Frustracja"];
    for (var i = 38; i >= 0; i--) {
      var day = addDays(todayKey(), -i), wd = new Date(day + "T12:00:00").getDay();
      if (wd === 0 || wd === 6) continue;
      var n = 1 + Math.floor(rnd() * 3);
      for (var j = 0; j < n; j++) {
        var sym = rnd() < 0.6 ? "MNQ" : "MES", pv = POINT[sym], px = sym === "MNQ" ? 21400 + rnd() * 800 : 6050 + rnd() * 200;
        var dir = rnd() < 0.55 ? "L" : "S", risk = sym === "MNQ" ? 20 + rnd() * 20 : 5 + rnd() * 5, qty = 2 + Math.floor(rnd() * 3);
        var win = rnd() < 0.47, move = win ? risk * (1 + rnd() * 1.6) : -risk * (0.6 + rnd() * 0.4);
        var entry = Math.round(px * 4) / 4, exit = Math.round((entry + (dir === "L" ? move : -move)) * 4) / 4, sl = Math.round((entry + (dir === "L" ? -risk : risk)) * 4) / 4;
        var h = 15 + Math.floor(rnd() * 3), mi = Math.floor(rnd() * 60);
        var t = { id: uid(), kontoId: acc.id, open: day + "T" + pad(h) + ":" + pad(mi) + ":00", close: day + "T" + pad(Math.min(21, h + 1)) + ":" + pad(Math.floor(rnd() * 60)) + ":00", instrument: sym, dir: dir, qty: qty, entry: entry, exit: exit, sl: sl, fees: Math.round(qty * 0.74 * 2 * 100) / 100,
          setup: setups[Math.floor(rnd() * setups.length)], emocje: emo[Math.floor(rnd() * emo.length)], pewnosc: String(1 + Math.floor(rnd() * 5)), plan: rnd() < 0.8 ? "tak" : "nie", bledy: [], demo: true, zrodlo: "przykład" };
        if (!win && rnd() < 0.35) t.bledy = [state.settings.errors[Math.floor(rnd() * state.settings.errors.length)]];
        t.pnl = Math.round(calcPnl(t) * 100) / 100;
        state.trades.push(t);
      }
    }
    save(); view.account = acc.id; view.calMonth = null; render();
  }

  /* formularz transakcji */
  function openTrade(id) {
    var t = id ? state.trades.filter(function (x) { return x.id === id; })[0] : null;
    view.editId = t ? t.id : null;
    var f = $("#ej-tradeform");
    f.reset();
    renderAccountSelects();
    $("#ej-dialog-title").textContent = t ? "Edytuj transakcję" : "Nowa transakcja";
    $("#ej-tf-delete").hidden = !t;
    $("#ej-setups").innerHTML = state.settings.setups.map(function (s) { return "<option>" + esc(s) + "</option>"; }).join("");
    $("#ej-instr").innerHTML = Object.keys(POINT).concat(["FDAX", "FDXM", "US100", "US500", "DE40", "EURUSD", "XAUUSD"]).map(function (s) { return "<option>" + s + "</option>"; }).join("");
    var errs = t ? t.bledy || [] : [];
    $("#ej-tf-errors").innerHTML = state.settings.errors.concat(errs.filter(function (e) { return state.settings.errors.indexOf(e) < 0; })).map(function (e) {
      return '<label class="chip"><input type="checkbox" name="bledy" value="' + esc(e) + '"' + (errs.indexOf(e) >= 0 ? " checked" : "") + ">" + esc(e) + "</label>";
    }).join("");
    var v = t || { open: todayKey() + "T" + pad(new Date().getHours()) + ":" + pad(new Date().getMinutes()), kontoId: view.account !== "all" && view.account !== "none" ? view.account : "", dir: "L", qty: 1, fees: 0 };
    ["open", "close"].forEach(function (k) { f.elements[k].value = v[k] ? v[k].slice(0, 16) : ""; });
    ["kontoId", "instrument", "dir", "qty", "entry", "exit", "sl", "fees", "setup", "emocje", "pewnosc", "plan", "link", "note"].forEach(function (k) { if (f.elements[k]) f.elements[k].value = v[k] == null ? "" : v[k]; });
    f.elements.pnl.value = t && t.pnl != null ? t.pnl : "";
    hint();
    $("#ej-dialog").showModal();
  }
  function readTradeForm() {
    var f = $("#ej-tradeform"), e = f.elements;
    var n = function (k) { return e[k].value === "" ? null : parseFloat(e[k].value); };
    var t = { open: e.open.value ? e.open.value + (e.open.value.length === 16 ? ":00" : "") : null, close: e.close.value ? e.close.value + (e.close.value.length === 16 ? ":00" : "") : null,
      kontoId: e.kontoId.value || null, instrument: e.instrument.value.trim().toUpperCase(), dir: e.dir.value, qty: n("qty"), entry: n("entry"), exit: n("exit"), sl: n("sl"), fees: n("fees") || 0,
      setup: e.setup.value.trim(), emocje: e.emocje.value, pewnosc: e.pewnosc.value, plan: e.plan.value, link: e.link.value.trim(), note: e.note.value.trim(),
      bledy: $all('input[name="bledy"]:checked', f).map(function (x) { return x.value; }) };
    t.pnl = n("pnl");
    if (t.pnl == null) { var c = calcPnl(t); t.pnl = c == null ? null : Math.round(c * 100) / 100; }
    return t;
  }
  function hint() {
    var t = readTradeForm(), h = $("#ej-tf-hint");
    var parts = [];
    if ($("#ej-tradeform").elements.pnl.value === "") {
      if (t.pnl != null) parts.push("Wynik z ceny: " + usd(t.pnl, true) + " (wartość punktu " + pointValue(t.instrument) + " USD, po prowizjach).");
      else if (t.instrument) parts.push("Dla " + t.instrument + " nie znamy wartości punktu: wpisz wynik w USD.");
    }
    var r = rMultiple(t); if (r != null) parts.push("R: " + num2(r));
    h.textContent = parts.join(" ");
  }

  /* ---------- zdarzenia ---------- */
  function setTab(tab) {
    view.tab = tab;
    $all("[data-tab]").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.tab === tab ? "true" : "false"); });
    $all("[data-panel]").forEach(function (p) { p.hidden = p.dataset.panel !== tab; });
    if (location.hash !== "#" + tab) history.replaceState(null, "", "#" + tab);
    render();
  }
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-tab],[data-go],[data-action],.ej-edit,[data-delacc],#ej-cal-prev,#ej-cal-next,#ej-trades tbody tr");
    if (!el) return;
    if (el.dataset.tab) return setTab(el.dataset.tab);
    if (el.dataset.go) return setTab(el.dataset.go);
    if (el.id === "ej-cal-prev" || el.id === "ej-cal-next") {
      var y = parseInt(view.calMonth.slice(0, 4), 10), m = parseInt(view.calMonth.slice(5, 7), 10) - 1 + (el.id === "ej-cal-next" ? 1 : -1);
      var d = new Date(y, m, 1); view.calMonth = d.getFullYear() + "-" + pad(d.getMonth() + 1);
      return renderCalendar(byDay(filtered()));
    }
    if (el.dataset.delacc) {
      var id = el.dataset.delacc;
      if (!confirm("Usunąć przykładowe konto i jego przykładowe transakcje?")) return;
      state.accounts = state.accounts.filter(function (a) { return a.id !== id; });
      state.trades = state.trades.filter(function (t) { return !(t.demo && t.kontoId === id); });
      state.trades.forEach(function (t) { if (t.kontoId === id) t.kontoId = null; });
      save(); return render();
    }
    if (el.classList.contains("ej-edit") || el.matches("#ej-trades tbody tr")) { if (el.dataset.id) openTrade(el.dataset.id); return; }
    var a = el.dataset.action;
    if (a === "add") openTrade(null);
    else if (a === "demo") demo();
    else if (a === "backup") backup();
    else if (a === "csv") exportCsv();
    else if (a === "save-settings") {
      var split = function (s) { return s.split(",").map(function (x) { return x.trim(); }).filter(Boolean); };
      state.settings.capital = parseFloat($("#ej-set-capital").value) || 0;
      state.settings.setups = split($("#ej-set-setups").value);
      state.settings.errors = split($("#ej-set-errors").value);
      save(); $("#ej-backup-note").textContent = "Zapisano ustawienia.";
    } else if (a === "wipe") {
      if (!confirm("Usunąć wszystkie transakcje, konta dziennika i ustawienia z tej przeglądarki? Tego nie da się cofnąć bez kopii zapasowej.")) return;
      state = blank(); save(); view.account = "all"; view.calMonth = null; setTab("pulpit");
    }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && ev.target.matches && ev.target.matches("#ej-trades tbody tr")) openTrade(ev.target.dataset.id);
  });
  $("#ej-account-filter").addEventListener("change", function () { view.account = this.value; view.calMonth = null; render(); });
  $("#ej-filter-from").addEventListener("change", function () { view.from = this.value; view.calMonth = null; render(); });
  $("#ej-filter-to").addEventListener("change", function () { view.to = this.value; view.calMonth = null; render(); });
  $("#ej-filter-firm").addEventListener("change", function () { view.firm = this.value; view.calMonth = null; render(); });
  $("#ej-filter-size").addEventListener("change", function () { view.size = this.value; view.calMonth = null; render(); });
  $("#ej-filter-clear").addEventListener("click", function () {
    view.account = "all"; view.from = ""; view.to = ""; view.firm = "all"; view.size = "all"; view.calMonth = null;
    $("#ej-filter-from").value = ""; $("#ej-filter-to").value = "";
    render();
  });
  $("#ej-search").addEventListener("input", function () { view.search = this.value; renderTrades(); });
  $("#ej-file").addEventListener("change", function () { handleFile(this.files[0]); this.value = ""; });
  var drop = $("#ej-drop");
  ["dragover", "dragenter"].forEach(function (e) { drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.add("over"); }); });
  ["dragleave", "drop"].forEach(function (e) { drop.addEventListener(e, function () { drop.classList.remove("over"); }); });
  drop.addEventListener("drop", function (ev) { ev.preventDefault(); handleFile(ev.dataTransfer.files[0]); });
  $("#ej-restore").addEventListener("change", function () { if (this.files[0]) restore(this.files[0]); this.value = ""; });
  $("#ej-tradeform").addEventListener("input", hint);
  $("#ej-dialog").addEventListener("close", function () {
    var act = this.returnValue;
    if (act === "save") {
      var t = readTradeForm();
      if (!t.open || !t.instrument) return;
      if (t.pnl == null) { alert("Podaj wynik w USD albo ceny wejścia i wyjścia dla kontraktu, którego wartość punktu znamy."); return openTrade(view.editId); }
      if (view.editId) { var old = state.trades.filter(function (x) { return x.id === view.editId; })[0]; Object.assign(old, t); }
      else { t.id = uid(); t.zrodlo = "ręcznie"; state.trades.push(t); }
      save(); render();
    } else if (act === "delete" && view.editId) {
      if (confirm("Usunąć tę transakcję?")) { state.trades = state.trades.filter(function (x) { return x.id !== view.editId; }); save(); render(); }
    }
    this.returnValue = "";
  });
  window.addEventListener("storage", function (e) { if (e.key === KEY) { state = load(); render(); } });

  if (window.ECKonta) window.ECKonta.onZmiana(function () {
    render();
    if (window.ECSync) window.ECSync.notifyLocalChange();
  });

  /* ---------- konto i synchronizacja Supabase ---------- */
  function syncPayload() {
    var konta = null;
    try { konta = JSON.parse(localStorage.getItem("ec.konta.v1")); } catch (e) {}
    return { v: 1, journal: state, konta: konta };
  }
  function applySyncPayload(p) {
    if (!p) return;
    if (p.journal && p.journal.version === 1) {
      try { localStorage.setItem(KEY, JSON.stringify(p.journal)); } catch (e) {}
      state = load();
    }
    if (p.konta) {
      try { localStorage.setItem("ec.konta.v1", JSON.stringify(p.konta)); } catch (e) {}
    }
    view.calMonth = null;
    render();
  }
  function renderAccountPanel(stateName, msg, user) {
    var out = $("#ej-account-out"), inn = $("#ej-account-in");
    if (!out || !inn) return;
    if (user) {
      out.hidden = true; inn.hidden = false;
      $("#ej-account-email").textContent = user.email || "Twoje konto";
      if (msg) $("#ej-sync-status").textContent = msg;
    } else {
      out.hidden = false; inn.hidden = true;
      if (stateName === "error" && msg) $("#ej-login-note").textContent = msg;
    }
  }
  if (window.ECSync) {
    window.ECSync.init({ getPayload: syncPayload, applyPayload: applySyncPayload, onStatus: renderAccountPanel });
    $("#ej-login-form").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var email = $("#ej-login-email").value.trim();
      if (!email) return;
      $("#ej-login-note").textContent = "Wysyłam link logowania…";
      window.ECSync.signIn(email).then(function () {
        $("#ej-login-note").textContent = "Link logowania wysłany na " + email + ". Otwórz go na tym urządzeniu, a dziennik zapisze się na Twoim koncie.";
      }).catch(function () {
        $("#ej-login-note").textContent = "Nie udało się wysłać linku. Sprawdź adres e-mail i spróbuj ponownie.";
      });
    });
    $("#ej-logout").addEventListener("click", function () {
      window.ECSync.signOut().then(function () {
        $("#ej-login-note").textContent = "Wylogowano. Dane zostają w tej przeglądarce.";
      });
    });
  }
  var qk = new URLSearchParams(location.search).get("konto");
  if (qk) view.account = qk;
  var start = (location.hash || "").slice(1);
  setTab(["pulpit", "transakcje", "analiza", "challenge", "dane"].indexOf(start) >= 0 ? start : "pulpit");
})();
