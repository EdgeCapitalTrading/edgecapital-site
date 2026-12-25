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
  var otwarte = {}; // karty rozwinięte na telefonie: { nazwaFirmy: true }
  var pick = {}; // wybór w karcie: { nazwaFirmy: { p: indeks planu, r: rozmiar konta } }
  var KAT_INFO = {
    futures: "Kontrakty terminowe z giełd CME (indeksy, surowce, metale, waluty, obligacje) oraz kontrakty bezterminowe (perpetuals) na indeksy. Kwoty celu i drawdownu w USD.",
    cfd: "Kontrakty CFD i bezterminowe (perpetuals) na forex, indeksy, akcje, surowce, metale i krypto, zależnie od firmy. Cel i drawdown podawane w % konta, kwoty przeliczamy dla wybranego rozmiaru."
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

  // kryteria kwotowe: wielkość konta i budżet (0 = bez ograniczenia)
  function kryt(n) { var i = document.querySelector('input[name="' + n + '"]:checked'); return i ? +i.value : 0; }
  function kontoOk(f, a) {
    var r = kryt("wielkosc"), b = kryt("budzet");
    if (r && (r >= 150000 ? a.r < r : a.r !== r)) return false;
    return !b || (a.cena != null && cenaUsd(f, a) <= b);
  }

  function planOk(f, p) {
    if (!p.konta.some(function (a) { return kontoOk(f, a); })) return false;
    if ($("fStatic").checked && p.dd !== "statyczny") return false;
    if ($("fNoCons").checked && !window.EC_bezKons(p)) return false;
    if ($("fFast").checked && !p.szybka) return false;
    if ($("fScale").checked && !p.skalowanie) return false;
    return true;
  }

  function state(f, plans) {
    var s = pick[f.nazwa] || (pick[f.nazwa] = {});
    var p = plans.indexOf(f.plany[s.p]) >= 0 ? f.plany[s.p] : plans[0];
    s.p = f.plany.indexOf(p);
    var acc = null;
    var ok = p.konta.filter(function (a) { return kontoOk(f, a); });
    ok.forEach(function (a) { if (a.r === s.r) acc = a; });
    if (!acc) { // domyślnie konto najbliższe 50K
      acc = ok.reduce(function (b, a) { return Math.abs(a.r - 50000) < Math.abs(b.r - 50000) ? a : b; });
      s.r = acc.r;
    }
    return { plan: p, acc: acc };
  }

  // wartości konta: tekst główny i dopisek dla każdego wiersza
  function values(p, a) {
    if (p.celPct) {
      var ddp = a.ddPct != null ? a.ddPct : p.ddPct, dzp = a.dzienPct != null ? a.dzienPct : p.dzienPct;
      var two = p.celPct.length > 1, etapy = window.EC_ddEtapy(p, a);
      return {
        cel: window.EC_cele(p, a).map(function (x, i) { return (two ? "Faza " + (i + 1) + ": " : "") + usd(x); }).join("\n") || "bez ewaluacji",
        celSub: !p.celPct.length ? "" : a.etapy ? p.celPct[0] + "% konta w każdej fazie" : two ? p.celPct.map(function (x) { return x + "%"; }).join(" i ") + " konta" : p.celPct[0] + "% konta",
        dd: (etapy ? etapy.map(function (x, i) { return "Faza " + (i + 1) + ": " + usd(x) + "\n"; }).join("") + "Funded: " : "") + usd(a.r * ddp / 100),
        ddSub: (etapy ? p.ddEwalPct + "%, w funded " : "") + ddp + "% · " + p.ddOpis,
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
    if (window.EC_bezKons(p)) out.push("Bez konsystencji w funded");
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
    return c != null && d ? (c + window.EC_aktywacja(p, a)) / d * 1000 : null; // opłatę aktywacyjną trzeba zapłacić, więc wchodzi do kosztu
  }
  // cel zysku jako % maksymalnego drawdownu, osobno dla każdej fazy (null = bez ewaluacji lub brak danych)
  function celDd(p, a) {
    var d = ddKwota(p, a), fazy;
    if (!d) return null;
    if (p.celPct) { var e = window.EC_ddEtapy(p, a); fazy = window.EC_cele(p, a).map(function (x, i) { return x / (e ? e[i] : d) * 100; }); }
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
    $("katInfo").innerHTML = esc(KAT_INFO[kat]) + ' <a href="biblioteka/kontrakty-bezterminowe.html">Co to są kontrakty bezterminowe?</a>';
    przyciskFiltrow();

    var all = firms.filter(function (f) { return f.kat === kat; });
    var list = [];
    all.forEach(function (f) {
      if (idx.length && !idx.every(function (i) { return f.rynki.indexOf(i) >= 0; })) return;
      var plans = f.plany.filter(function (p) { return planOk(f, p); });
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
    if (sort === "default") list.sort(function (a, b) { return a.f.nazwa.localeCompare(b.f.nazwa, "pl"); });

    $("count").textContent = "Kryteria spełnia: " + list.length + " z " + all.length + " firm";
    $("firms").innerHTML = list.length ? list.map(card).join("") :
      '<p class="muted">Żadna firma nie spełnia wszystkich filtrów. Odznacz któryś z nich.</p>';
    if (list.length && !$("firms").querySelector(".on")) $("firms").firstChild.classList.add("on");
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

  // krótka informacja o promocji w wierszu
  function promoSkrot(f, p, a) {
    if (a.promo != null) return "−" + rabatPct(a) + "%" + (p.promoKod ? " z kodem " + p.promoKod : "");
    if (f.promoInfo) return f.promoInfo + (p.promoKod ? " · " + p.promoKod : "");
    if (p.promoKod) return "Rabat z kodem " + p.promoKod;
    return f.kod ? "Kod " + f.kod + (f.rabat ? ": " + f.rabat : "") : "";
  }

  // pasek: jaką część drogi to dopuszczalna strata, a jaką cel zysku
  function pasek(p, a, v) {
    var d = ddKwota(p, a), cele = p.celPct ? window.EC_cele(p, a) : typeof a.cel === "number" ? [a.cel] : [];
    var c = cele.reduce(function (x, y) { return x + y; }, 0);
    if (d && c) return '<div class="os" role="img" aria-label="Drawdown ' + usd(d) + ", cel zysku " + cele.map(usd).join(" i ") + '"><i class="d" style="flex-grow:' + d + '">' + usd(d) + "</i>" +
      '<i class="c" style="flex-grow:' + c + '">' + cele.map(usd).join(" + ") + "</i></div>";
    return '<div class="os"><i class="d sam">' + (d ? usd(d) : "Drawdown " + esc(v.dd)) + "</i><i class=\"c sam\">" + (typeof a.cel === "string" && !/bez/.test(a.cel) ? "Cel " + esc(a.cel) : "bez celu zysku") + "</i></div>";
  }

  // wiersz firmy, widoczny zawsze; szczegóły rozwijają się pod nim
  function wiersz(f, p, a, v, otwarta) {
    var akt = window.EC_aktywacja(p, a), pr = promoSkrot(f, p, a), key = f.nazwa + "|" + p.nazwa + "|" + a.r, on = cmpHas(key);
    var opis = [a.promo != null ? "zamiast " + kwota(f, a.cena) : "", p.abonament ? "co miesiąc" : "", akt ? "+ " + usd(akt) + " aktywacji" : ""].filter(Boolean).join(", ");
    return '<div class="wiersz"><div class="kto">' + logo(f) + "<div><h3>" + esc(f.nazwa) + "</h3><p>" + esc(p.nazwa) + ", " + kSize(a.r) + "</p></div></div>" +
      pasek(p, a, v) +
      '<div class="cen"><b>' + (a.cena != null ? cenaTxt(f, a) : "<small>Cena u firmy</small>") + "</b>" + (opis ? "<span>" + esc(opis) + "</span>" : "") + (pr ? '<span class="pr">' + esc(pr) + "</span>" : "") + "</div>" +
      '<div class="akc">' + window.EC_kup(f, p, a, true) + '<div class="akc2"><button type="button" class="wiecej" aria-expanded="' + otwarta + '">' + (otwarta ? "Zwiń" : "Szczegóły") + "</button>" +
      '<button type="button" class="wcmp" data-cmp="' + esc(key) + '" aria-pressed="' + on + '">' + (on ? "Dodane ✓" : "Porównaj") + "</button></div></div></div>";
  }

  function card(x) {
    var f = x.f, p = x.st.plan, a = x.st.acc, v = values(p, a);

    var plans = x.plans.length > 1
      ? seg("plans", x.plans.map(function (q) { return { v: String(f.plany.indexOf(q)), t: q.nazwa }; }), String(f.plany.indexOf(p)), "Rodzaj konta")
      : '<p class="oneplan">' + esc(p.nazwa) + "</p>";
    var wszystkie = p.konta.every(function (q) { return q.promo != null; }); // rabat na każdy rozmiar: bez znaczków
    var sizes = seg("sizes", p.konta.filter(function (q) { return kontoOk(f, q); }).map(function (q) { return { v: String(q.r), t: kSize(q.r), rabat: q.promo != null && !wszystkie ? rabatPct(q) : 0 }; }), String(a.r), "Wielkość konta");

    // wiersze od najważniejszego do najmniej ważnego
    var rows = [
      ["Cel zysku", v.cel, v.celSub, ""],
      ["Max drawdown", v.dd, v.ddSub, p.dd === "statyczny" ? "good" : ""],
      ["Limit dzienny", v.dzien, v.dzienSub, ""],
      ["Min. dni", p.minDni, "", ""],
      ["Konsystencja", p.kons, / \/ /.test(p.kons) ? "ewaluacja / funded" : "", window.EC_bezKons(p) ? "good" : ""],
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
    var link = window.EC_kup(f, p, a);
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
    var per = k != null ? '<p class="per"><b>' + usd(Math.round(k)) + "</b> za każde 1 000 USD drawdownu" + (window.EC_aktywacja(p, a) ? ", z aktywacją" : "") + (p.abonament ? " (miesięcznie)" : "") + "</p>" : "";
    var akt = window.EC_aktywacja(p, a), aktKat = window.EC_aktywacja(p, a, true);
    if (akt) per += '<p class="per">Aktywacja po zaliczeniu: <b>' + usd(akt) + "</b>" + (akt < aktKat ? " <s>" + usd(aktKat) + "</s>" : "") + "</p>";
    var cd = celDd(p, a);
    if (cd) per += '<p class="per" title="Ile procent maksymalnego drawdownu musisz zarobić, żeby zaliczyć ewaluację. ">Cel zysku: <b>' + cd.txt + "</b> drawdownu" + (cd.fazy.length > 1 ? " (" + cd.fazy.map(function (x, i) { return "faza " + (i + 1); }).join(" + ") + ", razem " + Math.round(cd.suma) + "%)" : "") + "</p>";
    var key = f.nazwa + "|" + x.st.plan.nazwa + "|" + a.r, inCmp = cmpHas(key);
    var cmpBtn = '<button type="button" class="cmpbtn" data-cmp="' + esc(key) + '" aria-pressed="' + inCmp + '">' +
      (inCmp ? "W porównaniu" : "Porównaj") + "</button>";
    var feats = cechy(f, p, a);
    var kv = function (r) {
      return '<dl class="kv">' + r.map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + esc(x[1]) + "</dd></div>"; }).join("") + "</dl>";
    };

    var otwarta = !!otwarte[f.nazwa];
    return '<article class="card firma' + (otwarta ? " open" : "") + (aktywna === f.nazwa ? " on" : "") + '" data-firm="' + esc(f.nazwa) + '">' +
      wiersz(f, p, a, v, otwarta) +
      (otwarta ? '<div class="wnetrze"><div>' +
      '<p class="rynki">' + esc(f.typ) + ". " + f.rynki.map(esc).join(" · ") + "</p>" +
      plans + sizes +
      (feats.length ? '<ul class="feats" aria-label="Cechy konta">' + feats.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" : "") +
      (p.uwaga ? '<p class="uwaga">' + esc(p.uwaga) + "</p>" : "") +
      "<details><summary>Więcej o firmie</summary>" +
        kv([["Metody wypłaty", f.metoda], ["Instrumenty", f.instrumenty]]) +
        '<p class="pm"><span class="p">+</span> ' + esc(f.plusy) + '<br><span class="m">−</span> ' + esc(f.minusy) + "</p>" +
        '<a class="oplink" href="opinie/' + f.nazwa.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + '.html">' + esc(f.nazwa) + " opinie: pełne reguły i wypłaty →</a>" +
        (f.trustpilot ? '<a class="oplink tplink" href="' + esc(f.trustpilot) + '" target="_blank" rel="noopener nofollow">Opinie klientów na Trustpilot ↗</a>' : "") +
      "</details></div>" + rule +
      '<div class="buybox">' + price + per + code + link + cmpBtn +
        '<a class="addacc" href="konta/?firma=' + encodeURIComponent(f.nazwa) + "&plan=" + encodeURIComponent(p.nazwa) + "&r=" + a.r + '">Mam to konto, dodaj do menedżera</a>' +
        (a.kontr ? '<a class="addacc" href="kalkulator/?firma=' + encodeURIComponent(f.nazwa) + "&plan=" + encodeURIComponent(p.nazwa) + "&r=" + a.r + '">Policz pozycję i szanse</a>' : "") +
      (f.zweryfikowano ? '<p class="verified">Dane zweryfikowane ' + esc(dataPl(f.zweryfikowano)) + "</p>" : "") +
      (f.link || f.kod ? '<p class="disc">' + (f.partner ? "Reklama: to link partnerski, za zakup Edge Capital może dostać prowizję. " : "") + 'Handel futures i CFD wiąże się z wysokim ryzykiem utraty środków.</p>' : "") + "</div></div>" : "") +
      "</article>";
  }

  function karta(n) { return Array.prototype.filter.call($("firms").children, function (e) { return e.getAttribute("data-firm") === n; })[0]; }
  // wyróżniony wiersz: pod myszą, z klawiatury, a na ekranie dotykowym ten na środku ekranu
  var aktywna = "";
  function aktywuj(k) {
    if (!k || k.classList.contains("on") || !k.classList.contains("firma")) return;
    var s = $("firms").querySelector(".on"); if (s) s.classList.remove("on");
    k.classList.add("on"); aktywna = k.getAttribute("data-firm");
  }
  $("firms").addEventListener("pointerover", function (e) { if (e.pointerType === "mouse") aktywuj(e.target.closest(".firma")); });
  $("firms").addEventListener("focusin", function (e) { aktywuj(e.target.closest(".firma")); });
  if (window.matchMedia && window.matchMedia("(hover: none)").matches) window.addEventListener("scroll", function () {
    var y = innerHeight / 2;
    aktywuj(Array.prototype.filter.call($("firms").children, function (e) { var r = e.getBoundingClientRect(); return r.top <= y && r.bottom > y; })[0]);
  }, { passive: true });
  document.querySelector(".filters").addEventListener("change", renderFirms);
  // na telefonie część filtrów jest schowana; przycisk mówi, ile schowanych jest włączonych
  function przyciskFiltrow() {
    var otw = document.querySelector(".filters").classList.contains("open");
    var n = document.querySelectorAll(".f-rynki input:checked, .f-wiecej input:checked, .f-budzet input:checked:not([value='0'])").length;
    $("fWiecej").textContent = otw ? "Mniej filtrów" : "Więcej filtrów" + (n ? " (" + n + ")" : "");
    $("fWiecej").setAttribute("aria-expanded", String(otw));
  }
  $("fWiecej").addEventListener("click", function () {
    document.querySelector(".filters").classList.toggle("open");
    przyciskFiltrow();
  });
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
    var wb = e.target.closest("button.wiecej");
    if (wb) {
      var k = wb.closest(".card"), nk = k.getAttribute("data-firm"), on = !otwarte[nk];
      otwarte[nk] = on;
      renderFirms();
      var nw = karta(nk); nw.querySelector(".wiecej").focus({ preventScroll: true });
      if (!on && nw.getBoundingClientRect().top < 0) nw.scrollIntoView({ block: "start" });
      return;
    }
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
  // przejdź do karty wybranego konta; klucz "firma|plan|rozmiar"
  function pokazKarte(klucz) {
    var t = klucz.split("|"), fm = null;
    firms.forEach(function (x) { if (x.nazwa === t[0]) fm = x; });
    if (!fm) return;
    var pi = -1; fm.plany.forEach(function (p, i) { if (p.nazwa === t[1]) pi = i; });
    // wyczyść filtry, które mogłyby ukryć wynik
    Array.prototype.forEach.call(document.querySelectorAll(".filters input"), function (c) { c.checked = c.type === "radio" && c.value === "0"; });
    kat = fm.kat; aktywna = fm.nazwa; pick[fm.nazwa] = { p: pi, r: +t[2] }; otwarte[fm.nazwa] = true;
    renderMarkets(); renderFirms();
    var card = document.querySelector('.card[data-firm="' + fm.nazwa.replace(/"/g, '\\"') + '"]');
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", block: "start" });
    card.classList.add("hl"); setTimeout(function () { card.classList.remove("hl"); }, 2200);
    var h = card.querySelector("h3"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  }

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
      ["Aktywacja", function (c) { var k = window.EC_aktywacja(c.p, c.a); return k ? usd(k) : "brak"; }],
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
    }).join("") + "</tbody>" +
      // na dole przycisk zakupu każdego konta, tak jak na karcie (kod kopiuje się przy kliknięciu)
      '<tfoot><tr><th scope="row">Kup konto</th>' + cols.map(function (c) {
        var kod = c.p.promoKod || c.f.kod, btn = window.EC_kup(c.f, c.p, c.a).replace(/<span class="reklama">[^<]*<\/span>/, "");
        return '<td class="cmpkup" data-firm="' + esc(c.f.nazwa) + '">' + (btn
          ? '<span class="cmpkod">' + (kod ? "Kod <b>" + esc(kod) + "</b> skopiuje się sam" : "&nbsp;") + "</span>" + btn
          : '<span class="cmpkod">&nbsp;</span><span class="muted">Kup na stronie firmy</span>') + "</td>";
      }).join("") + "</tr></tfoot>";
    // jeden wspólny opis pod przyciskami: wymienia z nazwy firmy z linkiem partnerskim
    var partnerzy = [];
    cols.forEach(function (c) { var n = c.f.nazwa; if (c.f.link && c.f.partner && partnerzy.indexOf(n) < 0) partnerzy.push(n); });
    var lista = partnerzy.length < 2 ? partnerzy.join("") : partnerzy.slice(0, -1).join(", ") + " i " + partnerzy[partnerzy.length - 1];
    $("cmpDisc").textContent = (partnerzy.length
      ? "Reklama: " + (partnerzy.length > 1 ? "linki do " + lista + " są partnerskie" : "link do " + lista + " jest partnerski") + ". Za zakup przez " + (partnerzy.length > 1 ? "nie" : "niego") + " Edge Capital może dostać prowizję. "
      : "") + "Handel futures i CFD wiąże się z wysokim ryzykiem utraty środków.";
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
      data.append("email_address", email);
      var btn = form.querySelector("button");
      btn.disabled = true; msg.textContent = "Zapisuję…";
      fetch(cfg.action, { method: "POST", mode: "no-cors", body: data }).then(function () {
        form.reset();
        if (window.EC_licz) window.EC_licz("zapis");
        msg.textContent = "Dzięki! Kliknij link w mailu od nas, żeby potwierdzić zapis. Jeśli go nie widzisz, sprawdź spam.";
      }, function () {
        msg.textContent = "Nie udało się zapisać. Spróbuj ponownie za chwilę.";
      }).then(function () { btn.disabled = false; });
    });
  })();

  window.EC_pokaz = pokazKarte; // przycisk „Zobacz warunki” przy wykresie
  // wejście z kalkulatora: ?firma=…&plan=…&r=…
  var par = new URLSearchParams(location.search);
  if (par.get("firma")) window.addEventListener("load", function () {
    pokazKarte([par.get("firma"), par.get("plan"), par.get("r")].join("|"));
  });
})();
