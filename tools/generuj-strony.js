#!/usr/bin/env node
/*
  Generuje statyczne podstrony: opinie/<firma>.html, opinie/index.html, kody-rabatowe/, zmiany/, biblioteka/*.html, kalkulator/, jak-to-dziala/, sitemap.xml i robots.txt.
  Dane bierze z assets/firms.js, tools/biblioteka.js, tools/strony.js i tools/zmiany.js, więc po każdej zmianie w nich
  albo w dowolnym pliku css/js w assets/ uruchom:
      node tools/generuj-strony.js
  i wgraj zmienione pliki razem z firms.js.
*/
"use strict";
var fs = require("fs"), path = require("path");
var ROOT = path.join(__dirname, "..");
global.window = {};
require(path.join(ROOT, "assets/firms.js"));
var FIRMS = window.EC_FIRMS, ROK = "2026";
var SITE = "https://edgecapital.pl";

var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
var usd = function (n) { var d = n % 1 ? 2 : 0, p = Number(n).toFixed(d).split("."); return "$" + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + (d ? "," + p[1] : ""); };
var kSize = function (r) { return r >= 1000 ? String(r / 1000).replace(".", ",") + "K" : String(r); };
var dataPl = function (d) { var t = String(d).split("-"); return t.length === 3 ? t[2] + "." + t[1] + "." + t[0] : d; };
var slug = function (n) { return n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
var t = function (v) { return v == null ? "brak" : typeof v === "number" ? usd(v) : v; };

function acc(p, a) {
  if (p.celPct) {
    var ddp = a.ddPct != null ? a.ddPct : p.ddPct, dzp = a.dzienPct != null ? a.dzienPct : p.dzienPct;
    return {
      cel: p.celPct.map(function (x, i) { return (p.celPct.length > 1 ? "Faza " + (i + 1) + ": " : "") + usd(a.r * x / 100); }).join("<br>") || "bez ewaluacji",
      dd: usd(a.r * ddp / 100) + " (" + ddp + "%)", dzien: dzp ? usd(a.r * dzp / 100) + " (" + dzp + "%)" : "brak",
      ddNum: a.r * ddp / 100
    };
  }
  return { cel: esc(t(a.cel)), dd: a.dd == null ? "brak danych" : esc(t(a.dd)), dzien: esc(t(a.dzien)), ddNum: typeof a.dd === "number" ? a.dd : null };
}
function kwota(f, n) { return f.waluta === "EUR" ? usd(n).replace("$", "€") : usd(n); }
// cena do zapłaty: promocyjna (konto.promo), a bez promocji katalogowa
// a.stala: promocja bez daty końca. Promocja z datą nie trafia do pytań i przykładów, a w tabelach skrypt na dole strony zamienia ją po terminie na cenę katalogową
FIRMS.forEach(function (f) { f.plany.forEach(function (p) { p.konta.forEach(function (a) { a.stala = p.promoDo ? null : a.promo; }); }); });
function cenaTeraz(a) { return a.stala != null ? a.stala : a.cena; }
// treść z promocją i, jeśli ma ona datę końca, ukryta treść katalogowa na później
function doKonca(p, a, zPromo, bez) {
  return a.promo == null || zPromo === bez ? bez : !p.promoDo ? zPromo : '<span data-do="' + esc(p.promoDo) + '">' + zPromo + '</span><span data-od="' + esc(p.promoDo) + '" hidden>' + bez + "</span>";
}
// logo albo monogram, tak jak w assets/app.js
function logo(f, px, lazy) {
  if (f.logo) return '<img class="flogo" src="../' + esc(f.logo) + '" alt="" width="' + px + '" height="' + px + '"' + (lazy ? ' loading="lazy"' : "") + ">";
  return '<span class="flogo mono" aria-hidden="true">' + esc(f.nazwa.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase()) + "</span>";
}
function near50(p) { return p.konta.reduce(function (b, a) { return Math.abs(a.r - 50000) < Math.abs(b.r - 50000) ? a : b; }); }

function dlaKogo(f) {
  var tak = [], nie = [];
  var stat = f.plany.filter(function (p) { return p.dd === "statyczny"; }).map(function (p) { return p.nazwa; });
  var trail = f.plany.filter(function (p) { return p.dd !== "statyczny"; }).map(function (p) { return p.nazwa; });
  var noCons = f.plany.filter(function (p) { return !p.konsFunded && !/brak danych/i.test(p.kons); }).map(function (p) { return p.nazwa; });
  var cons = f.plany.filter(function (p) { return p.konsFunded; }).map(function (p) { return p.nazwa; });
  var fast = f.plany.filter(function (p) { return p.szybka; }).map(function (p) { return p.nazwa; });
  var scale = f.plany.filter(function (p) { return p.skalowanie; }).map(function (p) { return p.nazwa; });
  var j = function (a) { return a.join(", "); };
  if (stat.length) tak.push("Chcesz stałej granicy straty: statyczny drawdown (" + j(stat) + "). Zysk nie podnosi progu, od którego tracisz konto.");
  if (noCons.length) tak.push("Masz pojedyncze mocne dni: brak reguły konsystencji w funded (" + j(noCons) + ").");
  if (fast.length) tak.push("Zależy Ci na szybkich wypłatach: wypłata w 1–2 dni (" + j(fast) + ").");
  if (scale.length) tak.push("Myślisz o dłuższej współpracy: plan skalowania konta (" + j(scale) + ").");
  var zeroDni = f.plany.filter(function (p) { return /^0/.test(p.minDni); }).map(function (p) { return p.nazwa; });
  var noDaily = f.plany.filter(function (p) { return p.celPct ? !p.dzienPct : p.konta.every(function (a) { return a.dzien == null; }); }).map(function (p) { return p.nazwa; });
  var splits = f.plany.filter(function (p) { return p.split; });
  if (zeroDni.length) tak.push("Chcesz zaliczyć ewaluację szybko: brak minimalnej liczby dni handlu (" + j(zeroDni) + ").");
  if (noDaily.length) tak.push("Nie lubisz dziennych limitów straty: brak limitu dziennego na ewaluacji (" + j(noDaily) + ").");
  if (splits.length) tak.push("Liczy się dla Ciebie podział zysku: " + splits.map(function (p) { return p.nazwa + " " + p.split; }).join(", ") + ".");
  (f.cechy || []).forEach(function (c) { tak.push(c + "."); });
  if (trail.length) nie.push("Trailing drawdown (" + j(trail) + "): próg straty idzie w górę za zyskiem, więc oddanie części zysku może zamknąć konto.");
  if (cons.length) nie.push("Reguła konsystencji w funded (" + j(cons) + "): jeden duży dzień może opóźnić wypłatę.");
  if (f.minusy) nie.push(f.minusy + ".");
  return { tak: tak, nie: nie };
}

function faq(f) {
  var p0 = f.plany[0], a0 = near50(p0), v0 = acc(p0, a0), q = [];
  q.push(["Ile kosztuje konto " + kSize(a0.r) + " w " + f.nazwa + "?",
    a0.cena != null ? "W planie " + p0.nazwa + " konto " + kSize(a0.r) + " kosztuje " + kwota(f, a0.cena) + (p0.abonament ? " / mies." : "") + " (cena katalogowa" + (f.bezKodu ? "" : ", przed rabatem") + ")." + (p0.abonament ? " To miesięczna subskrypcja." : "")
      : f.nazwa + " nie podaje ceny w naszych danych. Sprawdź aktualną cenę na stronie firmy."]);
  q.push(["Jaki drawdown ma " + f.nazwa + "?", f.plany.map(function (p) { var a = near50(p); return p.nazwa + ": " + acc(p, a).dd.replace(/<br>/g, " ") + " na koncie " + kSize(a.r) + ", " + p.ddOpis.toLowerCase(); }).join(". ") + "."]);
  q.push(["Czy " + f.nazwa + " ma regułę konsystencji?", f.plany.map(function (p) { return p.nazwa + ": " + p.kons + " (ewaluacja / funded)"; }).join(". ") + "."]);
  q.push(["Jak i kiedy " + f.nazwa + " wypłaca pieniądze?", f.plany.map(function (p) { return p.wyplata ? p.nazwa + ": " + p.wyplata : ""; }).filter(Boolean).concat([f.wyplata]).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(". ") + ". Metody wypłaty: " + f.metoda + "."]);
  f.plany.forEach(function (p) { p.konta.forEach(function (a) {
    if (a.stala != null && !p.promoKod) q.push(["Czy jest promocja na konto " + kSize(a.r) + " " + p.nazwa + " w " + f.nazwa + "?",
      "Tak, kosztuje " + kwota(f, a.promo) + " zamiast " + kwota(f, a.cena) + ". " + (p.promoWar || "") + " Stan na " + dataPl(f.zweryfikowano) + "."]);
  }); });
  if (f.kod || !f.bezKodu) q.push(["Czy jest kod rabatowy do " + f.nazwa + "?", f.kod ? "Tak: " + f.kod + (f.rabat ? " (" + f.rabat + ")" : "") + ". Skopiujesz go na tej stronie." : "Edge Capital nie ma teraz własnego kodu do " + f.nazwa + ". Jeśli firma ma publiczny kod promocyjny, znajdziesz go na tej stronie razem z warunkami. Wszystkie aktualne kody zbieramy na stronie " + SITE.replace("https://", "") + "/kody-rabatowe/."]);
  return q;
}

var CF = "<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{\"token\": \"cf84fa9cb7e5444993b12fb863172217\"}'></script><!-- End Cloudflare Web Analytics -->\n";
var NAV = [["Jak to działa", "jak-to-dziala/"], ["Prop firmy", "#propy"], ["Kalkulator", "kalkulator/"], ["Moje konta", "konta/"], ["Dziennik", "dziennik/"], ["Opinie", "opinie/"], ["Biblioteka", "biblioteka/"], ["Alerty", "#alerty"]];
function head(title, desc, url, depth, extra, sekcja) {
  var r = depth ? "../" : "";
  return '<!DOCTYPE html>\n<html lang="pl">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    "<title>" + esc(title) + "</title>\n" + '<meta name="description" content="' + esc(desc) + '">\n' +
    '<meta property="og:title" content="' + esc(title) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n<meta property="og:type" content="article">\n<meta property="og:url" content="' + url + '">\n' +
    '<link rel="canonical" href="' + url + '">\n<link rel="icon" href="' + r + 'assets/favicon.svg" type="image/svg+xml">\n' +
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wdth,wght@75..100,400..700&display=swap">\n' +
    '<link rel="stylesheet" href="' + r + 'assets/styles.css">\n' + (extra || "") + "</head>\n<body>\n" +
    '<header class="top">\n  <div class="wrap nav">\n    <a class="logo" href="' + r + './">edge<b>capital</b></a>\n' +
    '    <button type="button" class="menu-btn" aria-expanded="false" aria-controls="mainnav" aria-label="Otwórz menu"><span></span><span></span><span></span></button>\n' +
    '    <nav id="mainnav" aria-label="Główna nawigacja">\n' + NAV.map(function (x) {
      var href = x[1].charAt(0) === "#" ? r + "./" + x[1] : r + x[1];
      return '      <a href="' + href + '"' + (x[1] === sekcja ? ' aria-current="page"' : "") + ">" + x[0] + "</a>\n";
    }).join("") + '    </nav>\n  </div>\n</header>\n';
}
function foot(depth) {
  var r = depth ? "../" : "";
  return '<footer class="foot">\n  <div class="wrap">\n    <p class="small muted"><b>Ważne:</b> Edge Capital to serwis edukacyjny. Nie jest funduszem, firmą inwestycyjną ani doradcą inwestycyjnym. Opisy firm to nasza ocena na podstawie opublikowanych reguł, a nie rekomendacja. Handel kontraktami terminowymi i CFD wiąże się z wysokim ryzykiem utraty środków. Część linków to linki partnerskie. <a href="' + r + 'kody-rabatowe/">Kody rabatowe</a> · <a href="' + r + 'zmiany/">Zmiany w prop firmach</a> · <a href="' + r + 'polityka-prywatnosci.html">Polityka prywatności</a>.</p>\n' +
    '    <p class="small muted">© ' + ROK + " Edge Capital · edgecapital.pl</p>\n  </div>\n</footer>\n";
}

// kopiowanie kodów i ukrywanie promocji po terminie (data-do znika, data-od się pokazuje)
var SKRYPT_KODY = "<script>document.addEventListener('click',function(e){var c=e.target.closest('button[data-code]');if(!c)return;var k=c.getAttribute('data-code'),d=function(){c.textContent='Skopiowano ✓';setTimeout(function(){c.textContent='Kopiuj'},1600)};navigator.clipboard?navigator.clipboard.writeText(k).then(d,d):d()});document.querySelectorAll('[data-do]').forEach(function(x){if(Date.now()>=Date.parse(x.getAttribute('data-do')))x.remove()});document.querySelectorAll('[data-od]').forEach(function(x){if(Date.now()>=Date.parse(x.getAttribute('data-od')))x.hidden=false});</script>\n";

// promocje firmy: ta sama treść (kod, warunki, koniec) w jednym polu; pole z datą końca samo znika (skrypt na dole strony)
function promocje(f) {
  var pola = [];
  f.plany.forEach(function (p) {
    var zPromo = p.konta.filter(function (a) { return a.promo != null; });
    if (!zPromo.length) return;
    var a = zPromo.length === p.konta.length ? near50(p) : zPromo[0];
    var klucz = [p.promoKod, p.promoKod ? "" : p.nazwa, p.promoDo].join("|"), g = pola.filter(function (x) { return x.klucz === klucz; })[0];
    if (!g) pola.push(g = { klucz: klucz, kod: p.promoKod, koniec: p.promoDo, txt: [], war: [] });
    g.txt.push(p.nazwa + " " + kSize(a.r) + " za " + kwota(f, a.promo) + " zamiast " + kwota(f, a.cena));
    if (p.promoWar && g.war.indexOf(p.promoWar) < 0 && g.war.length < 1) g.war.push(p.promoWar);
  });
  if (f.promoInfo) pola.push({ kod: f.promoKod, koniec: f.promoDo, txt: [f.promoInfo], war: [f.promoWar] });
  return pola;
}
function promobox(f, g) {
  var opis = g.war.concat(window.EC_promoDo(g.koniec)).filter(Boolean).join(" ");
  return '<div class="promobox"' + (g.koniec ? ' data-do="' + esc(g.koniec) + '"' : "") + "><b>" + (g.txt.length > 1 ? "Promocja" : (f.promoInfo ? "" : "Promocja: ") + esc(g.txt[0])) + "</b>" +
    (g.txt.length > 1 ? g.txt.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") : "") +
    (g.kod ? '<span class="pk">Kod <code>' + esc(g.kod) + '</code><button type="button" class="copy" data-code="' + esc(g.kod) + '">Kopiuj</button></span>' : "") +
    (opis ? "<span>" + esc(opis) + "</span>" : "") + "</div>";
}

function strona(f) {
  var s = slug(f.nazwa), url = SITE + "/opinie/" + s + ".html";
  var p0 = f.plany[0], a0 = near50(p0), k = dlaKogo(f), q = faq(f);
  var title = f.nazwa + " opinie " + ROK + ": reguły, drawdown, ceny i wypłaty";
  var desc = f.nazwa + " (" + f.typ + ") w pigułce: " + f.plany.length + (f.plany.length === 1 ? " plan" : " plany") + ", drawdown, konsystencja, ceny kont, zasady i metody wypłat. Dane zweryfikowane " + dataPl(f.zweryfikowano) + ".";
  var ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "FAQPage", "mainEntity": q.map(function (x) { return { "@type": "Question", "name": x[0], "acceptedAnswer": { "@type": "Answer", "text": x[1] } }; }) },
    { "@type": "BreadcrumbList", "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Edge Capital", "item": SITE + "/" },
      { "@type": "ListItem", "position": 2, "name": "Opinie o prop firmach", "item": SITE + "/opinie/" },
      { "@type": "ListItem", "position": 3, "name": f.nazwa, "item": url } ] } ] };
  var extra = '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + "</script>\n";

  var plany = f.plany.map(function (p) {
    var rows = p.konta.map(function (a) {
      var v = acc(p, a), mies = p.abonament ? " / mies." : "";
      var per = function (c, katalogowa) { return c != null && v.ddNum ? usd(Math.round((c * (f.waluta === "EUR" ? window.EC_EURUSD : 1) + window.EC_aktywacja(p, a, katalogowa)) / v.ddNum * 1000)) : "–"; };
      var kat = a.cena != null ? kwota(f, a.cena) + mies : "u firmy";
      return "<tr><th scope=\"row\">" + kSize(a.r) + "</th><td>" + doKonca(p, a, kwota(f, a.promo) + mies + " <s>" + kwota(f, a.cena) + "</s>", kat) + "</td><td>" + v.cel + "</td><td>" + v.dd + "</td><td>" + v.dzien + "</td><td>" + doKonca(p, a, per(a.promo), per(a.cena, true)) + "</td></tr>";
    }).join("");
    return '<h3>' + esc(p.nazwa) + "</h3>" +
      '<dl class="kv op-kv"><div><dt>Drawdown</dt><dd>' + esc(p.ddOpis) + "</dd></div><div><dt>Konsystencja</dt><dd>" + esc(p.kons) + " <small>(ewaluacja / funded)</small></dd></div>" +
      "<div><dt>Min. dni</dt><dd>" + esc(p.minDni) + "</dd></div>" + (p.split ? "<div><dt>Podział zysku</dt><dd>" + esc(p.split) + "</dd></div>" : "") +
      (p.wyplata ? "<div><dt>Wypłata</dt><dd>" + esc(p.wyplata) + "</dd></div>" : "") +
      [["Newsy", "newsy"], ["Trzymanie przez noc", "noc"], ["Brak aktywności", "nieakt"], ["Czas trzymania", "inne"]].map(function (x) {
        var t = p[x[1]] || f[x[1]];
        return t ? "<div><dt>" + x[0] + "</dt><dd>" + esc(t) + (x[1] === "noc" && /\d:\d/.test(t) ? " <small>(czas polski)</small>" : "") + "</dd></div>" : "";
      }).join("") + (p.limitDni ? "<div><dt>Limit czasu</dt><dd>" + p.limitDni + " dni kalendarzowych na ewaluację</dd></div>" : "") +
      (window.EC_aktywacja(p, p.konta[0], true) ? "<div><dt>Aktywacja</dt><dd>" + p.konta.map(function (a) { return usd(window.EC_aktywacja(p, a, true)); }).filter(function (x, i, l) { return l.indexOf(x) === i; }).join(" / ") + " po zaliczeniu" + (p.aktywacjaPromo ? doKonca(p, p.konta[0], ", teraz " + usd(p.aktywacjaPromo), "") : "") + "</dd></div>" : "") + "</dl>" +
      '<div class="cmpscroll"><table class="cmptable op-table"><thead><tr><th scope="col">Konto</th><th scope="col">Cena</th><th scope="col">Cel zysku</th><th scope="col">Max drawdown</th><th scope="col">Limit dzienny</th><th scope="col">Koszt za 1 000 USD DD' + (window.EC_aktywacja(p, p.konta[0], true) ? " z aktywacją" : "") + '</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
      (p.uwaga ? '<p class="uwaga">' + esc(p.uwaga) + "</p>" : "");
  }).join("");

  var pola = promocje(f), promo = pola.map(function (g) { return promobox(f, g); }).join("");
  var code = f.kod
    ? '<div class="codebox"><span class="cl">Kod rabatowy' + (f.rabat ? " · " + esc(f.rabat) : "") + "</span><code>" + esc(f.kod) + '</code><button type="button" class="copy" data-code="' + esc(f.kod) + '">Kopiuj</button></div>'
    : f.bezKodu || (pola.length && pola[0].kod) ? "" : '<div class="codebox empty"><span class="cl">Kod rabatowy</span><span class="soon">wkrótce</span></div>';
  var btn = f.link ? '<a class="btn buy" href="' + esc(f.link) + '" target="_blank" rel="sponsored noopener">Przejdź do ' + esc(f.nazwa.split(" ")[0]) + "</a>" + (f.partner ? '<span class="reklama">Reklama</span>' : "") : "";

  return head(title, desc, url, 1, extra, "opinie/") +
    '<main class="block op">\n  <div class="wrap">\n' +
    '<div class="pas"><nav class="crumbs small muted" aria-label="Ścieżka"><a href="../">Edge Capital</a> › <a href="./">Opinie o prop firmach</a> › ' + esc(f.nazwa) + "</nav>" +
    '<div class="ophead">' + logo(f, 56) +
    "<div><h1>" + esc(f.nazwa) + " opinie " + ROK + "</h1>" +
    '<p class="lead-s">' + esc(f.typ) + " · " + esc(f.rynki.join(", ")) + ' · <span class="verified-i">dane zweryfikowane ' + esc(dataPl(f.zweryfikowano)) + "</span></p></div></div></div>" +
    '<div class="opgrid"><div class="opmain">' +
    "<h2>W skrócie</h2>" +
    '<div class="opsum"><div><h3>Plusy</h3><p>' + esc(f.plusy) + "</p></div><div><h3>Minusy</h3><p>" + esc(f.minusy) + "</p></div></div>" +
    (f.trustpilot ? '<p class="small muted op-tpnote">Chcesz zobaczyć doświadczenia innych traderów? <a href="' + esc(f.trustpilot) + '" target="_blank" rel="noopener nofollow">Opinie klientów ' + esc(f.nazwa.split(" ")[0]) + " na Trustpilot ↗</a></p>" : "") +
    "<h2>Dla kogo jest " + esc(f.nazwa) + "</h2>" +
    '<h3 class="op-sub">Pasuje, jeśli:</h3><ul class="opl ok">' + k.tak.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
    '<h3 class="op-sub">Uważaj na:</h3><ul class="opl no">' + k.nie.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
    "<h2>Plany i konta</h2>" + plany +
    "<h2>Wypłaty</h2>" +
    '<dl class="kv op-kv"><div><dt>Zasady</dt><dd>' + esc(f.wyplata) + "</dd></div><div><dt>Metody wypłaty</dt><dd>" + esc(f.metoda) + "</dd></div><div><dt>Instrumenty</dt><dd>" + esc(f.instrumenty) + "</dd></div></dl>" +
    zmianyFirmy(f) +
    "<h2>Najczęstsze pytania</h2>" +
    q.map(function (x) { return '<details class="opfaq"><summary>' + esc(x[0]) + "</summary><p>" + esc(x[1]) + "</p></details>"; }).join("") +
    '<p class="small muted op-src">Opis powstał na podstawie oficjalnych reguł i help center ' + esc(f.nazwa) + ". Propy zmieniają warunki co kilka miesięcy, więc przed zakupem sprawdź je na stronie firmy. To nasza ocena, a nie rekomendacja inwestycyjna.</p>" +
    "</div>" +
    '<aside class="opside"><div class="buybox"><div class="price"><span class="pl">Konto ' + kSize(a0.r) + " · " + esc(p0.nazwa) + "</span>" + doKonca(p0, a0, "<b>" + kwota(f, a0.promo) + (p0.abonament ? " / mies." : "") + "</b> <small><s>" + kwota(f, a0.cena) + "</s></small>", "<b>" + (a0.cena != null ? kwota(f, a0.cena) + (p0.abonament ? " / mies." : "") : "u firmy") + "</b>" + (a0.cena != null ? " <small>katalogowa" + (f.bezKodu ? "" : ", przed rabatem") + "</small>" : "")) + "</div>" +
    promo + code + btn +
    '<a class="cmpbtn op-cmp" href="../#propy">Porównaj z innymi firmami</a>' +
    (f.trustpilot ? '<a class="tplink op-tp" href="' + esc(f.trustpilot) + '" target="_blank" rel="noopener nofollow">Opinie klientów na Trustpilot ↗</a>' : "") + "</div>" +
    (f.link || f.kod ? '<p class="disc">' + (f.partner ? "Reklama: to link partnerski, za zakup Edge Capital może dostać prowizję. " : "") + 'Handel futures i CFD wiąże się z wysokim ryzykiem utraty środków.</p>' : "") + "</aside></div>" +
    "\n  </div>\n</main>\n" + foot(1) +
    SKRYPT_KODY + "<script src=\"../assets/snieg.js\"></script>\n<script src=\"../assets/menu.js\"></script>\n" + CF + "</body>\n</html>\n";
}

function indeks() {
  var url = SITE + "/opinie/";
  var grupy = [["futures", "Prop firmy futures"], ["cfd", "Prop firmy CFD i krypto"]];
  return head("Opinie o prop firmach " + ROK + ": Apex, FTMO, Tradeify, The5ers i inne", "Opinie o prop firmach po polsku: reguły, drawdown, konsystencja, ceny i wypłaty w Apex, FTMO, Tradeify, FundedNext, Lucid, Bulenox, Phidias, The5ers, Vest, E8 Markets i Breakout.", url, 1, "", "opinie/") +
    '<main class="block op">\n  <div class="wrap">\n<div class="pas"><nav class="crumbs small muted" aria-label="Ścieżka"><a href="../">Edge Capital</a> › Opinie o prop firmach</nav>' +
    "<h1>Opinie o prop firmach " + ROK + "</h1>" +
    '<p class="lead-s">Każda firma opisana po polsku: dla kogo jest, na co uważać, plany i konta, zasady wypłat. Wszystko na podstawie oficjalnych reguł. Szukasz rabatu? Zobacz <a href="../kody-rabatowe/">aktualne kody</a>.</p></div>' +
    grupy.map(function (g) {
      return "<h2>" + g[1] + '</h2><div class="cards oplist">' + FIRMS.filter(function (f) { return f.kat === g[0]; }).map(function (f) {
        return '<a class="card opcard" href="' + slug(f.nazwa) + '.html"><div class="ctop"><div><h3>' + esc(f.nazwa) + '</h3><p class="plan">' + esc(f.typ) + " · " + f.plany.length + (f.plany.length === 1 ? " plan" : " plany") + "</p></div>" +
          logo(f, 40, true) + "</div><p class=\"small muted\">" + esc(f.plusy) + '</p><span class="opmore">' + esc(f.nazwa) + " opinie →</span></a>";
      }).join("") + "</div>";
    }).join("") + "\n  </div>\n</main>\n" + foot(1) + "<script src=\"../assets/snieg.js\"></script>\n<script src=\"../assets/menu.js\"></script>\n" + CF + "</body>\n</html>\n";
}

/* ---------- Dziennik zmian (dane w tools/zmiany.js) ---------- */
var ZMIANY = require("./zmiany.js").slice().sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
var ZTYPY = { cena: "Ceny i promocje", reguly: "Reguły", wyplaty: "Wypłaty", oferta: "Oferta kont" };
var ZDATY = { obowiazuje: "Obowiązuje od", ogloszono: "Ogłoszono", wykryto: "Wykryto" };
// literówka w danych ma zatrzymać generator, a nie trafić na stronę
ZMIANY.forEach(function (z) {
  var ok = FIRMS.some(function (f) { return f.nazwa === z.firma; }) && /^\d{4}-\d\d-\d\d$/.test(z.data) && ZDATY[z.dataTyp] && ZTYPY[z.typ] && z.tytul && /^https:/.test(z.zrodlo) &&
    z.zmiany.length && z.zmiany.every(function (w) { return w.length === 3 && w.every(Boolean); });
  if (!ok) throw new Error("tools/zmiany.js: błędny wpis " + z.firma + " " + z.data);
  z.id = slug(z.firma) + "-" + z.data;
});
ZMIANY.forEach(function (z, i) { if (ZMIANY.some(function (x, j) { return j < i && x.id === z.id; })) throw new Error("tools/zmiany.js: dwa wpisy " + z.id + ", połącz je w jeden"); });
function zmianaTabela(z) {
  return '<table class="zm-tab"><thead><tr><th scope="col">Co</th><th scope="col">Było</th><th scope="col">Jest</th></tr></thead><tbody>' + z.zmiany.map(function (w) {
    return '<tr><th scope="row">' + esc(w[0]) + '</th><td class="bylo"><span class="zm-l">Było</span>' + esc(w[1]) + '</td><td class="jest"><span class="zm-l">Jest</span>' + esc(w[2]) + "</td></tr>";
  }).join("") + "</tbody></table>";
}
function zmianyFirmy(f) {
  var l = ZMIANY.filter(function (z) { return z.firma === f.nazwa; }).slice(0, 3);
  return l.length ? '<h2>Ostatnie zmiany</h2><ul class="zm-lista">' + l.map(function (z) {
    return '<li><a href="../zmiany/#' + z.id + '">' + esc(z.tytul) + "</a><span>" + ZDATY[z.dataTyp] + " " + dataPl(z.data) + "</span></li>";
  }).join("") + "</ul>" : "";
}
function zmiany() {
  var url = SITE + "/zmiany/", rok = "";
  var typy = Object.keys(ZTYPY).filter(function (t) { return ZMIANY.some(function (z) { return z.typ === t; }); });
  var lista = ZMIANY.map(function (z) {
    var f = FIRMS.filter(function (x) { return x.nazwa === z.firma; })[0], d = z.data.split("-"), naglowek = MIES[d[1] - 1] + " " + d[0];
    var h = naglowek !== rok ? '<h2 class="zm-mies">' + naglowek.charAt(0).toUpperCase() + naglowek.slice(1) + "</h2>" : "";
    rok = naglowek;
    return h + '<article class="zm" id="' + z.id + '" data-typ="' + z.typ + '"><div class="zm-kto">' + logo(f, 52, true) + '<div><p class="zm-firma">' + esc(f.nazwa) + '</p><p class="zm-data">' + ZDATY[z.dataTyp] + ' <time datetime="' + z.data + '">' + dataPl(z.data) + "</time></p><p class=\"zm-typ\">" + ZTYPY[z.typ] + "</p></div></div>" +
      '<div class="zm-tresc"><h3>' + esc(z.tytul) + "</h3>" + zmianaTabela(z) +
      (z.kogo ? "<p><b>Kogo dotyczy:</b> " + esc(z.kogo) + "</p>" : "") + (z.uwaga ? "<p>" + esc(z.uwaga) + "</p>" : "") +
      '<p class="zm-linki"><a href="' + esc(z.zrodlo) + '" target="_blank" rel="noopener nofollow">' + (z.nieoficjalne ? "Źródło zewnętrzne" : "Źródło: strona firmy") + ' ↗</a><a href="../opinie/' + slug(f.nazwa) + '.html">Aktualne reguły ' + esc(f.nazwa) + "</a></p></div></article>";
  }).join("");
  return head("Zmiany w prop firmach: reguły, ceny i wypłaty, było i jest", "Co zmieniły prop firmy w regułach, cenach i wypłatach. Każda zmiana po polsku: jak było, jak jest, od kiedy i kogo dotyczy, z linkiem do źródła.", url, 1, "", "zmiany/") +
    '<main class="block op">\n  <div class="wrap">\n<div class="pas"><nav class="crumbs small muted" aria-label="Ścieżka"><a href="../">Edge Capital</a> › Zmiany w prop firmach</nav>' +
    "<h1>Zmiany w prop firmach</h1>" +
    '<p class="lead-s">Firmy co jakiś czas zmieniają reguły i ceny. Tu widzisz, jak było i jak jest, z datą i linkiem do źródła.</p></div>' +
    '<div class="zm-filtr" role="group" aria-label="Rodzaj zmiany" hidden><button type="button" data-f="" aria-pressed="true">Wszystkie</button>' + typy.map(function (t) { return '<button type="button" data-f="' + t + '" aria-pressed="false">' + ZTYPY[t] + "</button>"; }).join("") + "</div>" +
    '<div class="zm-wpisy">' + lista + "</div>" +
    '<aside class="libcta"><div><b>Promocje mają osobną stronę</b><p>Tam są aktualne kody, warunki i terminy.</p></div><a class="btn primary" href="../kody-rabatowe/">Zobacz kody</a></aside>' +
    '<p class="small muted op-src">Strony firm sprawdzamy raz w tygodniu i wpisujemy tylko zmiany, które potwierdziliśmy, więc lista nie jest pełna. „Wykryto” to dzień naszego sprawdzenia, gdy firma nie podała daty. Przed zakupem sprawdź regulamin na stronie firmy. Handel futures i CFD wiąże się z wysokim ryzykiem utraty środków.</p>' +
    "\n  </div>\n</main>\n" + foot(1) +
    // filtr: chowa wpisy innego rodzaju i nagłówki miesięcy, w których nic nie zostało
    "<script>(function(){var b=document.querySelector('.zm-filtr'),w=[].slice.call(document.querySelector('.zm-wpisy').children);b.hidden=false;b.addEventListener('click',function(e){var k=e.target.closest('button');if(!k)return;var t=k.getAttribute('data-f'),h=null;b.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',String(x===k))});w.forEach(function(x){if(x.tagName==='H2'){h=x;h.hidden=true;return}x.hidden=!!t&&x.getAttribute('data-typ')!==t;if(!x.hidden)h.hidden=false})})})();</script>\n" +
    '<script src="../assets/snieg.js"></script>\n<script src="../assets/menu.js"></script>\n' + CF + "</body>\n</html>\n";
}

/* ---------- Kody rabatowe ---------- */
var MIES = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
function kody() {
  var url = SITE + "/kody-rabatowe/", nasze = [], publiczne = [], bezKodu = [];
  FIRMS.forEach(function (f) {
    if (f.kod) nasze.push({ f: f });
    promocje(f).forEach(function (g) {
      if (g.koniec && Date.now() >= Date.parse(g.koniec)) return;
      if (!g.kod) bezKodu.push({ f: f, g: g });
      else if (g.kod !== f.kod) publiczne.push({ f: f, g: g });
    });
  });
  // najpierw promocje, które kończą się najwcześniej, a na końcu te bez podanej daty
  publiczne.sort(function (a, b) { return (a.g.koniec ? Date.parse(a.g.koniec) : Infinity) - (b.g.koniec ? Date.parse(b.g.koniec) : Infinity) || 0; });
  var stan = FIRMS.map(function (f) { return f.zweryfikowano; }).sort().pop(), d = stan.split("-"), okres = MIES[d[1] - 1] + " " + d[0];
  var karta = function (x) {
    var f = x.f, g = x.g;
    return '<article class="card kodcard"' + (g && g.koniec ? ' data-do="' + esc(g.koniec) + '"' : "") + '><div class="ctop"><div><h3>' + esc(f.nazwa) + '</h3><p class="plan">' + esc(f.typ) + "</p></div>" + logo(f, 40, true) + "</div>" +
      (g ? promobox(f, g) : '<div class="codebox"><span class="cl">Kod Edge Capital' + (f.rabat ? " · " + esc(f.rabat) : "") + "</span><code>" + esc(f.kod) + '</code><button type="button" class="copy" data-code="' + esc(f.kod) + '">Kopiuj</button></div>') +
      '<p class="small muted">Sprawdzono ' + esc(dataPl(f.zweryfikowano)) + '. <a href="../opinie/' + slug(f.nazwa) + '.html">Reguły i ceny ' + esc(f.nazwa) + "</a></p>" +
      (f.link ? '<a class="btn buy" href="' + esc(f.link) + '" target="_blank" rel="' + (f.partner ? "sponsored " : "") + 'noopener">Przejdź do ' + esc(f.nazwa.split(" ")[0]) + "</a>" : "") +
      (f.partner ? '<p class="disc">Reklama · link partnerski ' + esc(f.nazwa.split(" ")[0]) + ". Przy zakupie Edge Capital może dostać prowizję.</p>" : "") + "</article>";
  };
  var grupa = function (tytul, opis, l) {
    return l.length ? "<h2>" + tytul + '</h2><p class="muted">' + opis + '</p><div class="cards kodlist">' + l.map(karta).join("") + "</div>" : "";
  };
  return head("Kody rabatowe prop firm: " + okres, "Aktualne kody rabatowe i promocje prop firm futures i CFD: kod, cena po rabacie, warunki i termin. Każdy z datą sprawdzenia.", url, 1, "", "kody-rabatowe/") +
    '<main class="block op">\n  <div class="wrap">\n<div class="pas"><nav class="crumbs small muted" aria-label="Ścieżka"><a href="../">Edge Capital</a> › Kody rabatowe</nav>' +
    "<h1>Kody rabatowe prop firm: " + okres + "</h1>" +
    '<p class="lead-s">Kody i promocje w jednym miejscu, z warunkami i terminem. Zakończone promocje z podaną datą znikają same.</p></div>' +
    grupa("Kody Edge Capital", "Nasze kody partnerskie. Zakup z nimi wspiera ten serwis.", nasze) +
    grupa("Publiczne kody firm", "Kody ogłoszone dla wszystkich. Nie zarabiamy na nich. Najpierw te, które kończą się najwcześniej.", publiczne) +
    grupa("Promocje bez kodu", "Niższa cena naliczy się sama.", bezKodu) +
    '<aside class="libcta"><div><b>Niska cena to nie cały koszt</b><p>Niektóre firmy po zaliczeniu pobierają opłatę aktywacyjną. W porównywarce zobaczysz koszt razem z nią.</p></div><a class="btn primary" href="../#propy">Porównaj koszty</a></aside>' +
    '<p class="small muted op-src">Firmy zmieniają promocje bez uprzedzenia, więc przed zapłatą sprawdź cenę w koszyku. Handel futures i CFD wiąże się z wysokim ryzykiem utraty środków.</p>' +
    "\n  </div>\n</main>\n" + foot(1) + SKRYPT_KODY + '<script src="../assets/snieg.js"></script>\n<script src="../assets/menu.js"></script>\n' + CF + "</body>\n</html>\n";
}

/* ---------- Biblioteka ---------- */
var ARTS = require("./biblioteka.js"), SLOW = ARTS.slowniczek;
var GRUPY = ["Podstawy", "Reguły", "Wypłaty i koszty", "Masz problem?"];
var CTA = {
  quiz: ["Porównaj reguły prop firm", "Ustaw rynek, wielkość konta i cenę, a zobaczysz firmy, które spełniają te kryteria.", "../#quiz", "Ustaw kryteria"],
  propy: ["Porównaj firmy po tych regułach", "Filtruj po drawdownie, konsystencji, wypłatach i skalowaniu.", "../#propy", "Otwórz porównywarkę"],
  kalkulator: ["Policz wielkość pozycji", "Podaj drawdown, ryzyko i stop, a kalkulator pokaże liczbę kontraktów na Twoim koncie futures.", "../kalkulator/", "Otwórz kalkulator"],
  matematyka: ["Policz swój koszt konta funded", "Symulacja pokaże szansę zaliczenia i oczekiwany koszt przy Twoich wynikach.", "../kalkulator/#szanse", "Policz challenge"]
};
function adres(a) { return a.przenies || a.slug + ".html"; }
function przekierowanie(a) {
  return '<!DOCTYPE html>\n<html lang="pl">\n<head>\n<meta charset="utf-8">\n<title>' + esc(a.tytul) + '</title>\n<link rel="canonical" href="' + SITE + "/" + a.przenies.replace("../", "") + '">\n<meta http-equiv="refresh" content="0; url=' + a.przenies + '">\n</head>\n<body><p><a href="' + a.przenies + '">' + esc(a.tytul) + "</a></p></body>\n</html>\n";
}
function artykul(a) {
  var url = SITE + "/biblioteka/" + a.slug + ".html";
  var ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", "headline": a.tytul, "description": a.opis, "inLanguage": "pl", "datePublished": "2026-12-21", "dateModified": "2026-12-21",
      "author": { "@type": "Organization", "name": "Edge Capital", "url": SITE + "/" }, "publisher": { "@type": "Organization", "name": "Edge Capital" }, "mainEntityOfPage": url },
    { "@type": "BreadcrumbList", "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Edge Capital", "item": SITE + "/" },
      { "@type": "ListItem", "position": 2, "name": "Biblioteka", "item": SITE + "/biblioteka/" },
      { "@type": "ListItem", "position": 3, "name": a.tytul, "item": url } ] } ] };
  var c = CTA[a.cta] || CTA.propy;
  var pow = (a.powiazane || []).map(function (sl) { return ARTS.filter(function (x) { return x.slug === sl; })[0]; }).filter(Boolean);
  return head(a.tytul + " · Edge Capital", a.opis, url, 1, '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + "</script>\n", "biblioteka/") +
    '<main class="block op lib">\n  <div class="wrap">\n' +
    '<div class="pas"><nav class="crumbs small muted" aria-label="Ścieżka"><a href="../">Edge Capital</a> › <a href="./">Biblioteka</a> › ' + esc(a.grupa) + "</nav>" +
    '<p class="libmeta">' + esc(a.grupa) + " · " + a.czas + " min czytania</p><h1>" + esc(a.tytul) + '</h1><p class="lead-s">' + esc(a.opis) + "</p></div>" +
    '<article class="libart"><div class="libbody">' + a.html + "</div>" +
    '<aside class="libcta"><div><b>' + esc(c[0]) + "</b><p>" + esc(c[1]) + '</p></div><a class="btn primary" href="' + c[2] + '">' + esc(c[3]) + "</a></aside>" +
    (pow.length ? '<h2 class="librel-h">Czytaj dalej</h2><div class="librel">' + pow.map(function (x) {
      return '<a href="' + adres(x) + '"><span class="libmeta">' + esc(x.grupa) + "</span><b>" + esc(x.tytul) + "</b></a>";
    }).join("") + "</div>" : "") +
    '<p class="small muted op-src">Treść edukacyjna. Nie jest rekomendacją inwestycyjną ani poradą podatkową. Reguły prop firm się zmieniają, więc przed zakupem sprawdź je w help center wybranej firmy.</p>' +
    "</article>\n  </div>\n</main>\n" + foot(1) + '<script src="../assets/snieg.js"></script>\n<script src="../assets/menu.js"></script>\n' + CF + '</body>\n</html>\n';
}
function bibIndeks() {
  var url = SITE + "/biblioteka/";
  return head("Biblioteka prop tradera: drawdown, konsystencja, wypłaty po polsku", "Biblioteka Edge Capital: proste wyjaśnienia pojęć prop tradingu po polsku. Drawdown statyczny i trailing, limit dzienny, konsystencja, wypłaty, resety, skalowanie i słowniczek.", url, 1, "", "biblioteka/") +
    '<main class="block op lib">\n  <div class="wrap">\n<div class="pas"><nav class="crumbs small muted" aria-label="Ścieżka"><a href="../">Edge Capital</a> › Biblioteka</nav>' +
    "<h1>Biblioteka prop tradera</h1>" +
    '<p class="lead-s">Pojęcia i zasady prop tradingu wyjaśnione po polsku, na liczbach. Dla tych, którzy zaczynają, i dla tych, którym konta przepadają częściej, niż by chcieli.</p></div>' +
    GRUPY.map(function (g) {
      var items = ARTS.filter(function (a) { return a.grupa === g; });
      if (!items.length) return "";
      return "<h2>" + esc(g) + '</h2><div class="cards liblist">' + items.map(function (a) {
        return '<a class="card opcard" href="' + adres(a) + '"><span class="libmeta">' + a.czas + " min</span><h3>" + esc(a.tytul) + '</h3><p class="small muted">' + esc(a.opis) + '</p><span class="opmore">Czytaj →</span></a>';
      }).join("") + "</div>";
    }).join("") +
    '<h2 id="slowniczek">Słowniczek</h2><dl class="kv op-kv libgloss">' + SLOW.map(function (x) {
      return "<div><dt>" + esc(x[0]) + "</dt><dd>" + esc(x[1]) + (x[2] ? ' <a href="' + adres(ARTS.filter(function (a) { return a.slug === x[2]; })[0]) + '">Więcej</a>' : "") + "</dd></div>";
    }).join("") + "</dl>" +
    '<p class="small muted op-src">Treść edukacyjna. Nie jest rekomendacją inwestycyjną ani poradą podatkową.</p>' +
    "\n  </div>\n</main>\n" + foot(1) + '<script src="../assets/snieg.js"></script>\n<script src="../assets/menu.js"></script>\n' + CF + '</body>\n</html>\n';
}
function biblioteka() {
  fs.mkdirSync(path.join(ROOT, "biblioteka"), { recursive: true });
  var out = [SITE + "/biblioteka/"];
  ARTS.forEach(function (a) {
    if (a.przenies) { fs.writeFileSync(path.join(ROOT, "biblioteka", a.slug + ".html"), przekierowanie(a)); return; }
    fs.writeFileSync(path.join(ROOT, "biblioteka", a.slug + ".html"), artykul(a));
    out.push(SITE + "/biblioteka/" + a.slug + ".html");
  });
  fs.writeFileSync(path.join(ROOT, "biblioteka", "index.html"), bibIndeks());
  return out;
}

/* ---------- Kalkulator i „Jak to działa” (treść w tools/strony.js) ---------- */
var STRONY = require("./strony.js")({ FIRMS: FIRMS, usd: usd, kSize: kSize, esc: esc, kwota: kwota, cenaTeraz: cenaTeraz });
STRONY.forEach(function (x) {
  var skrypty = (x.skrypty || []).concat(["snieg.js", "menu.js"]).map(function (n) { return '<script src="../assets/' + n + '"></script>\n'; }).join("");
  var ld = x.ld ? '<script type="application/ld+json">' + JSON.stringify(x.ld).replace(/</g, "\\u003c") + "</script>\n" : "";
  fs.mkdirSync(path.join(ROOT, x.katalog), { recursive: true });
  fs.writeFileSync(path.join(ROOT, x.katalog, "index.html"),
    head(x.tytul, x.opis, SITE + "/" + x.katalog + "/", 1, ld, x.katalog + "/") + '<main class="block op">\n  <div class="wrap">\n' + x.html.replace(/(<nav class="crumbs[\s\S]*?<p class="lead-s">[\s\S]*?<\/p>)/, '<div class="pas">$1</div>') + "\n  </div>\n</main>\n" + foot(1) + skrypty + CF + "</body>\n</html>\n");
});

fs.mkdirSync(path.join(ROOT, "opinie"), { recursive: true });
var urls = [SITE + "/", SITE + "/konta/", SITE + "/dziennik/", SITE + "/opinie/", SITE + "/kody-rabatowe/", SITE + "/zmiany/"].concat(STRONY.map(function (x) { return SITE + "/" + x.katalog + "/"; }));
FIRMS.forEach(function (f) {
  fs.writeFileSync(path.join(ROOT, "opinie", slug(f.nazwa) + ".html"), strona(f));
  urls.push(SITE + "/opinie/" + slug(f.nazwa) + ".html");
});
fs.writeFileSync(path.join(ROOT, "opinie", "index.html"), indeks());
fs.mkdirSync(path.join(ROOT, "kody-rabatowe"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "kody-rabatowe", "index.html"), kody());
fs.mkdirSync(path.join(ROOT, "zmiany"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "zmiany", "index.html"), zmiany());
urls = urls.concat(biblioteka());

// Pliki css i js dostają w adresie skrót treści (?v=…), żeby po zmianie przeglądarka nie użyła starej kopii.
// Dotyczy też stron pisanych ręcznie (index.html, konta/, dziennik/).
var SKROTY = {};
function wersja(n) {
  return SKROTY[n] || (SKROTY[n] = require("crypto").createHash("md5").update(fs.readFileSync(path.join(ROOT, "assets", n))).digest("hex").slice(0, 8));
}
["", "konta", "dziennik", "opinie", "kody-rabatowe", "zmiany", "biblioteka"].concat(STRONY.map(function (x) { return x.katalog; })).forEach(function (kat) {
  fs.readdirSync(path.join(ROOT, kat)).filter(function (n) { return /\.html$/.test(n); }).forEach(function (n) {
    var plik = path.join(ROOT, kat, n), html = fs.readFileSync(plik, "utf8");
    var nowy = html.replace(/((?:href|src)="(?:\.\.\/)?assets\/)([\w-]+\.(?:css|js))(?:\?v=\w+)?"/g, function (m, a, b) { return a + b + "?v=" + wersja(b) + '"'; });
    if (nowy !== html) fs.writeFileSync(plik, nowy);
  });
});

fs.writeFileSync(path.join(ROOT, "sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(function (u) { return "  <url><loc>" + u + "</loc></url>"; }).join("\n") + "\n</urlset>\n");
fs.writeFileSync(path.join(ROOT, "robots.txt"), "User-agent: *\nAllow: /\n\nSitemap: " + SITE + "/sitemap.xml\n");
console.log("Wygenerowano " + FIRMS.length + " stron opinii, " + ARTS.length + " artykułów biblioteki, sitemap.xml i robots.txt");
