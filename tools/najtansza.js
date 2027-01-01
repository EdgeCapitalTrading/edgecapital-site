/*
  Strona „Najtańsza prop firma” (najtansza-prop-firma/) i plik llms.txt.
  Wszystko liczy się z assets/firms.js. Cała treść jest w HTML, bo roboty wyszukiwarek AI często nie uruchamiają JavaScriptu.
  Kolejność ustala wyłącznie koszt: cena + opłata aktywacyjna. Promocje z datą końca nie wpływają na kolejność ani na odpowiedzi,
  są w osobnej kolumnie i znikają po terminie (data-do), więc strona nie kłamie między aktualizacjami.
*/
"use strict";
module.exports = function (o) {
  var FIRMS = o.FIRMS, usd = o.usd, kSize = o.kSize, esc = o.esc, kwota = o.kwota, slug = o.slug, SITE = o.SITE;
  var MIES = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
  // najstarsza data sprawdzenia, żeby nie obiecywać świeższych danych, niż mamy
  var stan = FIRMS.map(function (f) { return f.zweryfikowano; }).sort()[0], d = stan.split("-");
  var okres = MIES[d[1] - 1] + " " + d[0], stanPl = d[2] + "." + d[1] + "." + d[0];
  var wUsd = function (f, n) { return n * (f.waluta === "EUR" ? window.EC_EURUSD : 1); };

  function ddUsd(p, a) {
    if (p.celPct) return a.r * (a.ddPct != null ? a.ddPct : p.ddPct) / 100;
    return typeof a.dd === "number" ? a.dd : null;
  }
  // wszystkie konta danego rynku i rozmiaru; r = 0 znaczy każdy rozmiar
  function konta(kat, r) {
    var out = [];
    FIRMS.forEach(function (f) { if (f.kat === kat) f.plany.forEach(function (p) { p.konta.forEach(function (a) {
      if (a.cena == null || (r && a.r !== r)) return;
      var cena = a.stala != null ? a.stala : a.cena, akt = window.EC_aktywacja(p, a, true), dd = ddUsd(p, a);
      var x = { f: f, p: p, a: a, cena: cena, akt: akt, wejscie: wUsd(f, cena), koszt: wUsd(f, cena) + akt };
      x.per = dd ? x.koszt / dd * 1000 : null;
      if (a.promo != null && p.promoDo) x.termin = wUsd(f, a.promo) + window.EC_aktywacja(p, a);
      out.push(x);
    }); }); });
    return out;
  }
  var min = function (l, k) { return l.filter(function (x) { return x[k] != null; }).reduce(function (b, x) { return !b || x[k] < b[k] ? x : b; }, null); };
  function firmy(kat, r) { // najtańsze konto każdej firmy
    var l = konta(kat, r);
    return FIRMS.map(function (f) {
      var m = l.filter(function (x) { return x.f === f; });
      return m.length ? { x: min(m, "koszt"), t: min(m, "termin") } : null;
    }).filter(Boolean).sort(function (a, b) { return a.x.koszt - b.x.koszt; });
  }
  var nazwa = function (x) { return x.f.nazwa + " " + x.p.nazwa; };
  var okr = function (x) { return x.p.abonament ? " za pierwszy miesiąc" : ""; };
  var kodF = function (x) { return x.p.promoKod || (x.a.stala != null ? x.f.kod : ""); };
  var ileKoszt = function (x) { return (x.f.waluta === "EUR" ? kwota(x.f, x.cena) + (x.akt ? " + " + usd(x.akt) : "") : usd(Math.round(x.koszt * 100) / 100)) + okr(x); };
  var zKodem = function (x) { return x.a.stala != null && kodF(x) ? " z kodem " + kodF(x) : ""; };
  // warunek ceny promocyjnej, żeby nikt nie zacytował jej bez niego
  var war = function (x) { return x.a.stala != null && /pierwszego zakupu/.test(x.p.promoWar || "") ? ", tylko pierwszy zakup" : ""; };
  var limit = function (x) { var n = ddUsd(x.p, x.a); return n ? ", drawdown " + usd(n) : ""; };
  function zdanie(x) { return nazwa(x) + ": " + ileKoszt(x) + zKodem(x) + war(x) + (x.akt ? " (cena " + kwota(x.f, x.cena) + " i " + usd(x.akt) + " aktywacji po zaliczeniu)" : ""); }

  function tabela(kat, r) {
    var terminy = firmy(kat, r).some(function (w) { return w.t; }); // kolumna promocji tylko wtedy, gdy jakaś trwa
    return '<div class="cmpscroll"><table class="cmptable op-table"><thead><tr><th scope="col">Firma i plan</th><th scope="col">Cena</th><th scope="col">Aktywacja</th><th scope="col">Razem</th><th scope="col">Koszt za 1 000 USD DD</th><th scope="col">Drawdown</th>' + (terminy ? '<th scope="col">Promocja z datą końca</th>' : "") + "</tr></thead><tbody>" +
      firmy(kat, r).map(function (w) {
        var x = w.x, t = w.t, dd = ddUsd(x.p, x.a), kon = t && esc(t.p.promoDo);
        return '<tr><th scope="row"><a href="../opinie/' + slug(x.f.nazwa) + '.html">' + esc(x.f.nazwa) + "</a><br><small>" + esc(x.p.nazwa) + "</small></th>" +
          "<td>" + kwota(x.f, x.cena) + (x.p.abonament ? " / mies." : "") + (x.a.stala != null ? " <s>" + kwota(x.f, x.a.cena) + "</s>" + (kodF(x) ? "<br><small>kod " + esc(kodF(x)) + esc(war(x)) + "</small>" : "") : "") + "</td>" +
          "<td>" + (x.akt ? usd(x.akt) : "brak") + "</td><td><b>" + ileKoszt(x) + "</b></td><td>" + (x.per ? usd(Math.round(x.per)) : "–") + "</td>" +
          "<td>" + (dd ? usd(dd) : esc(x.a.dd || "brak danych")) + "<br><small>" + (x.p.dd === "statyczny" ? "statyczny" : "trailing") + "</small></td>" +
          (!terminy ? "" : "<td>" + (t ? '<span data-do="' + kon + '">' + esc(t.p.nazwa) + ": " + kwota(t.f, t.a.promo) + (window.EC_aktywacja(t.p, t.a) ? " + " + usd(window.EC_aktywacja(t.p, t.a)) + " aktywacji" : "") + (t.p.promoKod ? ", kod " + esc(t.p.promoKod) : "") + "<br><small>" + esc(window.EC_promoDo(t.p.promoDo)) + '</small></span><span data-od="' + kon + '" hidden>–</span>' : "–") + "</td>") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }

  var pierwsze = function (kat, r, n) { return firmy(kat, r).slice(0, n).map(function (w) { return w.x; }); };
  var f50 = pierwsze("futures", 50000, 3), c100 = pierwsze("cfd", 100000, 3), c10 = pierwsze("cfd", 10000, 3);
  var wej = min(konta("futures", 50000), "wejscie"), dd50 = min(konta("futures", 50000), "per");
  var fMin = min(konta("futures", 0), "koszt"), cMin = min(konta("cfd", 0), "koszt");
  var lista = function (l) { return l.map(zdanie).join("; ") + "."; };

  var q = [
    ["Która prop firma futures jest najtańsza?", "Na koncie 50K najniższy pełny koszt, czyli cenę razem z aktywacją, ma " + zdanie(f50[0]) + ". Kolejne: " + lista(f50.slice(1)) + " Stan na " + stanPl + "."],
    ["Która prop firma CFD jest najtańsza?", "Na koncie 100K: " + lista(c100) + " Na koncie 10K: " + lista(c10) + " Stan na " + stanPl + "."],
    ["Gdzie jest najniższa opłata na start za konto futures 50K?", nazwa(wej) + ", " + kwota(wej.f, wej.cena) + zKodem(wej) + "." + (wej.akt ? " Po zaliczeniu dochodzi jednak " + usd(wej.akt) + " aktywacji, więc pełny koszt to " + ileKoszt(wej) + "." : "")],
    ["Ile kosztuje najtańszy challenge prop firmy?", "Futures: " + nazwa(fMin) + " " + kSize(fMin.a.r) + " za " + ileKoszt(fMin) + ". CFD: " + nazwa(cMin) + " " + kSize(cMin.a.r) + " za " + ileKoszt(cMin) + ". To najmniejsze konta, z małym limitem straty."],
    ["Czy najtańsza prop firma jest najlepsza?", "Niekoniecznie. Liczy się też, ile możesz stracić przed zamknięciem konta. Najniższy koszt za 1 000 USD drawdownu na koncie futures 50K ma " + nazwa(dd50) + " (" + usd(Math.round(dd50.per)) + okr(dd50) + "). Przed zakupem sprawdź też konsystencję, limit dzienny i zasady wypłat."]
  ];
  var url = SITE + "/najtansza-prop-firma/";
  var html = '<nav class="crumbs small muted" aria-label="Ścieżka"><a href="../">Edge Capital</a> › Najtańsza prop firma</nav><h1>Najtańsza prop firma: ' + okres + '</h1><p class="lead-s">Porównanie kosztu konta w ' + FIRMS.length + " ofertach prop firm futures i CFD, razem z opłatą aktywacyjną. Ceny sprawdzone " + stanPl + ".</p>" +
    "<h2>Krótka odpowiedź</h2><ul class=\"opl ok\">" +
    "<li><b>Futures 50K:</b> " + esc(zdanie(f50[0]) + limit(f50[0])) + ".</li>" +
    "<li><b>CFD 100K:</b> " + esc(zdanie(c100[0]) + limit(c100[0])) + ".</li>" +
    "<li><b>CFD 10K:</b> " + esc(zdanie(c10[0]) + limit(c10[0])) + ".</li>" +
    "<li><b>Najniższa opłata na start, futures 50K:</b> " + esc(nazwa(wej) + ": " + kwota(wej.f, wej.cena) + zKodem(wej)) + (wej.akt ? ", ale z aktywacją po zaliczeniu razem " + ileKoszt(wej) : "") + ".</li>" +
    "<li><b>Najtaniej za 1 000 USD drawdownu, futures 50K:</b> " + esc(nazwa(dd50)) + ", " + usd(Math.round(dd50.per)) + okr(dd50) + ".</li></ul>" +
    '<p class="small muted">Promocje z datą końca nie wchodzą do tych odpowiedzi. Mogą być chwilowo tańsze, dlatego w czasie ich trwania pokazujemy je w ostatniej kolumnie tabel.</p>' +
    [["futures", 50000, "Najtańsze konta futures 50K"], ["futures", 100000, "Najtańsze konta futures 100K"], ["cfd", 10000, "Najtańsze konta CFD i krypto 10K"], ["cfd", 100000, "Najtańsze konta CFD i krypto 100K"]].map(function (t) {
      return "<h2>" + t[2] + "</h2>" + tabela(t[0], t[1]);
    }).join("") +
    '<h2>Jak liczymy</h2><p>Dla każdej firmy bierzemy jej najtańszy plan w danym rozmiarze. „Razem” to cena i opłata aktywacyjna, którą płacisz po zaliczeniu. Promocję bez daty końca wliczamy w cenę. Przy subskrypcji liczymy jeden miesiąc. Ceny w euro przeliczamy na dolary tylko do ustalenia kolejności. Nie wliczamy resetów ani płatnych dodatków.</p>' +
    '<p>Kolejność ustala wyłącznie koszt. Z częścią firm mamy umowy partnerskie i możemy dostać prowizję za zakup, ale nie wpływa to na miejsce w tabeli.</p>' +
    "<h2>Najczęstsze pytania</h2>" + q.map(function (x) { return '<details class="opfaq"><summary>' + esc(x[0]) + "</summary><p>" + esc(x[1]) + "</p></details>"; }).join("") +
    '<aside class="libcta"><div><b>Cena to nie wszystko</b><p>W porównywarce ustawisz też drawdown, konsystencję i szybkość wypłat.</p></div><a class="btn primary" href="../#propy">Porównaj firmy</a></aside>' +
    '<p class="small muted op-src">Firmy zmieniają ceny bez uprzedzenia, więc przed zapłatą sprawdź cenę w koszyku. To porównanie kosztów, a nie rekomendacja inwestycyjna. Handel futures i CFD wiąże się z wysokim ryzykiem utraty środków. <a href="../kody-rabatowe/">Wszystkie kody rabatowe</a></p>';

  var ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "WebPage", "name": "Najtańsza prop firma: " + okres, "url": url, "inLanguage": "pl", "dateModified": stan, "publisher": { "@type": "Organization", "name": "Edge Capital", "url": SITE + "/" } },
    { "@type": "FAQPage", "mainEntity": q.map(function (x) { return { "@type": "Question", "name": x[0], "acceptedAnswer": { "@type": "Answer", "text": x[1] } }; }) },
    { "@type": "BreadcrumbList", "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Edge Capital", "item": SITE + "/" },
      { "@type": "ListItem", "position": 2, "name": "Najtańsza prop firma", "item": url } ] } ] };

  var llms = "# Edge Capital\n\n> Polska porównywarka prop firm futures, CFD i krypto: ceny, opłaty aktywacyjne, drawdown, konsystencja, wypłaty i kody rabatowe. Ceny sprawdzone " + stanPl + ".\n\n" +
    "Edge Capital ma umowy partnerskie z częścią firm. Kolejność w zestawieniu cen ustala wyłącznie koszt.\n\n## Najtańsze prop firmy\n\n" +
    q.map(function (x) { return "- " + x[0] + " " + x[1]; }).join("\n") + "\n- [Pełne zestawienie cen](" + url + ")\n\n## Narzędzia i kody\n\n" +
    "- [Porównywarka](" + SITE + "/)\n- [Kody rabatowe](" + SITE + "/kody-rabatowe/)\n- [Kalkulator challenge'u](" + SITE + "/kalkulator/)\n- [Biblioteka pojęć](" + SITE + "/biblioteka/)\n\n## Reguły i ceny firm\n\n" +
    FIRMS.map(function (f) { return "- [" + f.nazwa + "](" + SITE + "/opinie/" + slug(f.nazwa) + ".html): " + f.typ; }).join("\n") + "\n";

  return { llms: llms, strona: { katalog: "najtansza-prop-firma", tytul: "Najtańsza prop firma " + d[0] + ": ceny kont futures i CFD (" + okres + ")",
    opis: "Która prop firma jest najtańsza? Futures 50K: " + nazwa(f50[0]) + " za " + ileKoszt(f50[0]) + ". Porównanie cen kont z opłatą aktywacyjną, stan na " + stanPl + ".", html: html + "\n" + o.skrypt, ld: ld } };
};
