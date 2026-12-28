/* Menedżer kont prop: interfejs. Dane i obliczenia są w assets/konta-store.js. */
(function () {
  "use strict";
  var E = window.ECKonta, FIRMY = window.EC_FIRMS || [];
  var $ = function (id) { return document.getElementById(id); };
  var K_WALUTA = "ec.konta.waluta", K_KOPIA = "ec.konta.kopia";
  var filtr = "aktywne", otwarte = {}, kursyBlad = false;
  var waluta = localStorage.getItem(K_WALUTA) === "PLN" ? "PLN" : "USD";

  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var ZNAK = { USD: "$", EUR: "€" };
  function kwota(n, w, znak) {
    var a = Math.abs(n), d = Math.round(a * 100) % 100 ? 2 : 0;
    var p = a.toFixed(d).split("."), t = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + (d ? "," + p[1] : "");
    var zero = Math.round(a * 100) === 0;
    var z = zero ? "" : n < 0 ? "−" : znak ? "+" : "";
    return z + (w === "PLN" ? t + "\u00a0zł" : ZNAK[w] + t);
  }
  var klasa = function (n) { return Math.round(n * 100) > 0 ? "plus" : Math.round(n * 100) < 0 ? "minus" : ""; };
  var dataPl = function (d) { return d.split("-").reverse().join("."); };
  // „1 234,50”, „1,234.50” i „1,234” to kwoty; przy kursie przecinek zawsze oddziela grosze
  function parsuj(s, kurs) {
    s = String(s).replace(/[\s\u00a0$€]|zł/g, "");
    if (!s) return null;
    if (s.indexOf(",") >= 0 && s.indexOf(".") >= 0) {
      s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    } else if (!kurs && /^[1-9]\d{0,2}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, "");
    else s = s.replace(",", ".");
    return /^\d*\.?\d+$|^\d+\.$/.test(s) ? Number(s) : NaN;
  }
  var doPola = function (n) { return n == null ? "" : String(n).replace(".", ","); };
  function odmiana(n, a, b, c) { return n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c; }
  var firmaDane = function (n) { return FIRMY.filter(function (f) { return f.nazwa === n; })[0] || null; };

  /* ---------- Widok ---------- */
  var FILTRY = [
    ["aktywne", "Aktywne", E.aktywne],
    ["ewaluacja", "Ewaluacja", function (k) { return k.status === "faza1" || k.status === "faza2"; }],
    ["funded", "Funded", function (k) { return k.status === "funded"; }],
    ["zamkniete", "Stracone i zakończone", function (k) { return !E.aktywne(k); }],
    ["wszystkie", "Wszystkie", function () { return true; }]
  ];

  function rysuj() {
    var konta;
    try { konta = E.lista(); } catch (e) { blad(e.message); return false; }
    $("kPusto").hidden = konta.length > 0;
    $("kTresc").hidden = !konta.length;
    if (!konta.length) return;

    var b = E.bilans(konta, waluta);
    $("kNetto").textContent = kwota(b.netto, waluta, true);
    $("kZwrot").textContent = b.zwrot == null ? "" :
      "Zwrot z wydanych pieniędzy: " + (b.zwrot > 0 ? "+" : b.zwrot < 0 ? "−" : "") + Math.abs(Math.round(b.zwrot * 100)) + "%";
    var zal = zaliczenia(konta);
    $("kLiczby").innerHTML = [
      ["Wydane", kwota(b.koszty, waluta)], ["Wypłacone", kwota(b.wyplaty, waluta)],
      ["Aktywne konta", konta.filter(E.aktywne).length],
      ["Zaliczone ewaluacje", zal.koniec ? zal.ok + " z " + zal.koniec : "–"]
    ].map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + x[1] + "</dd></div>"; }).join("");
    Array.prototype.forEach.call(document.querySelectorAll("[data-waluta]"), function (x) {
      x.setAttribute("aria-pressed", String(x.dataset.waluta === waluta));
    });
    $("kBrak").hidden = !b.brak;
    $("kBrak").innerHTML = b.brak ? (kursyBlad
      ? "Bilans pomija " + b.brak + " " + odmiana(b.brak, "kwotę", "kwoty", "kwot") + " bez kursu NBP. " +
        '<button type="button" class="kmini" data-akcja="kursy">Pobierz ponownie</button> albo wpisz kurs w historii konta.'
      : "Pobieram kursy NBP…") : "";

    $("kFiltry").innerHTML = FILTRY.map(function (f) {
      return '<button type="button" data-filtr="' + f[0] + '" aria-pressed="' + (f[0] === filtr) + '">' + f[1] + " " + konta.filter(f[2]).length + "</button>";
    }).join("");
    var test = FILTRY.filter(function (f) { return f[0] === filtr; })[0][2];
    var wid = konta.filter(test).sort(function (a, c) {
      return E.aktywne(c) - E.aktywne(a) || (a.start < c.start ? 1 : a.start > c.start ? -1 : 0);
    });
    $("kLista").innerHTML = wid.length ? wid.map(karta).join("") : '<p class="muted">Brak kont w tej grupie.</p>';
    tabele(konta);
    var kop = localStorage.getItem(K_KOPIA);
    $("kKopiaInfo").textContent = kop ? "Ostatnia kopia: " + dataPl(kop) : "Nie masz jeszcze kopii.";
  }

  // każde podejście kończy się funded albo stratą w ewaluacji; konta kupione od razu jako funded pomijamy
  function zaliczenia(konta) {
    var o = { ok: 0, koniec: 0 };
    konta.forEach(function (k) {
      k.historia.forEach(function (h, i) {
        var przed = i ? k.historia[i - 1].status : "";
        if (przed !== "faza1" && przed !== "faza2") return;
        if (h.status === "funded") { o.ok++; o.koniec++; } else if (h.status === "stracone") o.koniec++;
      });
    });
    return o;
  }

  function logo(k) {
    var f = firmaDane(k.firma);
    if (f && f.logo) return '<img class="flogo" src="../' + esc(f.logo) + '" alt="" width="40" height="40">';
    return '<span class="flogo mono" aria-hidden="true">' + esc(k.firma.slice(0, 2).toUpperCase()) + "</span>";
  }

  function nastepny(k) {
    if (k.status === "faza1") return k.reguly.cele.length > 1 ? ["faza2", "Etap 1 zaliczony"] : ["funded", "Ewaluacja zaliczona"];
    if (k.status === "faza2") return ["funded", "Etap 2 zaliczony"];
    if (k.status === "funded") return ["zakonczone", "Zakończ konto"];
    return null;
  }

  function karta(k) {
    var b = E.bilans([k], waluta), r = k.reguly, cel = E.celFazy(k), id = esc(k.id), n = nastepny(k);
    var opis = [k.nazwa ? [k.firma, k.plan, k.rozmiar ? E.rozmiarTxt(k.rozmiar) : ""].filter(Boolean).join(" ") : "", k.platforma, "od " + dataPl(k.start)].filter(Boolean).join(" · ");
    var reg = [];
    if (E.aktywne(k)) {
      if (cel) reg.push(["Cel", kwota(cel, "USD"), ""]);
      if (r.dd) reg.push(["Max drawdown", kwota(r.dd, "USD"), r.ddTyp]);
      if (r.dzien) reg.push(["Limit dzienny", kwota(r.dzien, "USD"), ""]);
      if (k.status === "funded" && r.konsFunded) reg.push(["Konsystencja", "obowiązuje", ""]);
    }
    var wpisy = k.koszty.map(function (w) { return { w: w, rodz: "koszty", t: E.TYPY[w.typ] }; })
      .concat(k.wyplaty.map(function (w) { return { w: w, rodz: "wyplaty", t: "Wypłata" }; }))
      .sort(function (a, c) { return a.w.data < c.w.data ? 1 : a.w.data > c.w.data ? -1 : 0; });
    return '<article class="kkonto' + (E.aktywne(k) ? "" : " nieaktywne") + '" data-id="' + id + '">' +
      '<div class="kwiersz"><div class="kkto">' + logo(k) + "<div><h3>" + esc(E.etykieta(k)) + "</h3>" +
        '<p><span class="kstatus ' + k.status + '">' + E.STATUSY[k.status] + "</span> " + esc(opis) + "</p></div></div>" +
      '<dl class="kreg">' + reg.map(function (x) {
        return "<div><dt>" + x[0] + "</dt><dd>" + x[1] + (x[2] ? " <small>" + x[2] + "</small>" : "") + "</dd></div>";
      }).join("") + "</dl>" +
      '<div class="kkasa"><b class="' + klasa(b.netto) + '">' + kwota(b.netto, waluta, true) + "</b><span>" +
        (b.brak ? "część kwot bez kursu" : "bilans konta") + "</span></div></div>" +
      '<div class="kguziki">' +
        '<button type="button" class="kg" data-akcja="koszt">Dodaj koszt</button>' +
        (k.status === "funded" || k.wyplaty.length ? '<button type="button" class="kg" data-akcja="wyplata">Dodaj wypłatę</button>' : "") +
        (n ? '<button type="button" class="kg" data-akcja="status" data-status="' + n[0] + '">' + n[1] + "</button>" : "") +
        (E.aktywne(k) ? '<button type="button" class="kg" data-akcja="status" data-status="stracone">Konto stracone</button>' : "") +
        (k.status === "stracone" ? '<button type="button" class="kg" data-akcja="reset">Dodaj reset</button>' : "") +
        '<a class="kg" href="../dziennik/?konto=' + encodeURIComponent(k.id) + '">Dziennik konta</a>' +
        '<button type="button" class="kg" data-akcja="edytuj">Edytuj</button>' +
      "</div>" +
      "<details" + (otwarte[k.id] ? " open" : "") + "><summary>Historia konta (" + wpisy.length + " " + odmiana(wpisy.length, "kwota", "kwoty", "kwot") + ")</summary>" +
        (wpisy.length ? '<table class="kwpisy"><tbody>' + wpisy.map(wiersz).join("") + "</tbody></table>" : '<p class="small muted">Nie ma jeszcze kosztów ani wypłat.</p>') +
        '<p class="khist">' + k.historia.map(function (h) { return E.STATUSY[h.status] + " od " + dataPl(h.data); }).join(", ") + "</p>" +
        (k.notatka ? '<p class="knot">' + esc(k.notatka) + "</p>" : "") +
        '<button type="button" class="kg usun" data-akcja="usun">Usuń konto</button>' +
      "</details></article>";
  }

  function wiersz(x) {
    var w = x.w, zn = x.rodz === "koszty" ? -1 : 1, inna = waluta === w.waluta ? (waluta === "PLN" ? "USD" : "PLN") : waluta;
    var v = E.wartosc(w, inna);
    var dop = v != null ? "= " + kwota(v, inna) : '<button type="button" class="kmini" data-akcja="kurs" data-wpis="' + esc(w.id) + '">Wpisz kurs</button>';
    return "<tr><td>" + dataPl(w.data) + "</td><td>" + x.t + (w.notatka ? "<small>" + esc(w.notatka) + "</small>" : "") + "</td>" +
      '<td><b class="' + klasa(zn) + '">' + kwota(zn * w.kwota, w.waluta, true) + "</b><small>" + dop + "</small></td>" +
      '<td><button type="button" class="kmini" data-akcja="usunWpis" data-rodz="' + x.rodz + '" data-wpis="' + esc(w.id) + '" aria-label="Usuń: ' + x.t + " z " + dataPl(w.data) + '">Usuń</button></td></tr>';
  }

  function tabele(konta) {
    var firmy = {}, lata = {};
    konta.forEach(function (k) {
      (firmy["f:" + k.firma] = firmy["f:" + k.firma] || []).push(k);
      k.koszty.concat(k.wyplaty).forEach(function (w) { lata[w.data.slice(0, 4)] = 1; });
    });
    var tab = function (nag, wiersze, zKontami) {
      return "<thead><tr><th>" + nag + "</th>" + (zKontami ? "<th>Konta</th>" : "") + "<th>Wydane</th><th>Wypłacone</th><th>Netto</th></tr></thead><tbody>" +
        wiersze.map(function (x) {
          return '<tr><th scope="row">' + esc(x.n) + "</th>" + (zKontami ? "<td>" + x.ile + "</td>" : "") + "<td>" + kwota(x.b.koszty, waluta) + "</td><td>" +
            kwota(x.b.wyplaty, waluta) + '</td><td class="' + klasa(x.b.netto) + '">' + kwota(x.b.netto, waluta, true) + "</td></tr>";
        }).join("") + "</tbody>";
    };
    $("kFirmy").innerHTML = tab("Firma", Object.keys(firmy).map(function (f) {
      return { n: f.slice(2), ile: firmy[f].length, b: E.bilans(firmy[f], waluta) };
    }).sort(function (a, c) { return c.b.netto - a.b.netto; }), true);
    $("kLata").innerHTML = tab("Rok", Object.keys(lata).sort().reverse().map(function (r) {
      return { n: r, b: E.bilans(konta, waluta, function (w) { return w.data.slice(0, 4) === r; }) };
    }));
  }

  /* ---------- Komunikaty ---------- */
  function blad(t) { $("kBlad").textContent = t; $("kBlad").hidden = !t; }
  var toastT;
  function toast(t, cofnij) {
    var el = $("kToast"), b = el.querySelector("button");
    el.querySelector("span").textContent = t;
    b.hidden = !cofnij;
    b.onclick = function () { el.hidden = true; proba(cofnij); };
    el.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.hidden = true; }, cofnij ? 10000 : 4000);
  }
  // zapis może się nie udać (pełna albo zablokowana pamięć przeglądarki)
  function proba(f) {
    try { f(); blad(""); return true; }
    catch (e) {
      blad(/quota|storage|security/i.test(e.name + e.message) ? "Przeglądarka nie pozwala zapisać danych. Sprawdź, czy nie jest w trybie prywatnym i czy ma wolne miejsce." : e.message);
      return false;
    }
  }
  function kursy() {
    kursyBlad = false;
    if (rysuj() === false) return;
    E.uzupelnijKursy().then(function (n) { kursyBlad = n > 0; rysuj(); }, function () { kursyBlad = true; rysuj(); });
  }
  var opcje = function (o) { return o.map(function (x) { return '<option value="' + esc(x[0]) + '">' + esc(x[1]) + "</option>"; }).join(""); };
  function sprawdzDate(d) {
    if (!E.data(d)) return "Podaj poprawną datę.";
    return d > E.dzis() ? "Data nie może być z przyszłości." : "";
  }

  /* ---------- Okno: konto ---------- */
  var edytowane = null, INNA = "*";
  $("kfFirma").innerHTML = ["futures", "cfd"].map(function (kat) {
    return '<optgroup label="' + (kat === "cfd" ? "CFD i krypto" : "Futures") + '">' + opcje(FIRMY.filter(function (f) { return f.kat === kat; }).map(function (f) { return [f.nazwa, f.nazwa]; })) + "</optgroup>";
  }).join("") + '<option value="' + INNA + '">Inna firma</option>';
  $("kfStatus").innerHTML = opcje(Object.keys(E.STATUSY).map(function (s) { return [s, E.STATUSY[s]]; }));

  function wybor() {
    var f = firmaDane($("kfFirma").value);
    var p = f && f.plany.filter(function (x) { return x.nazwa === $("kfPlan").value; })[0];
    var a = p && p.konta.filter(function (x) { return String(x.r) === $("kfRozmiar").value; })[0];
    return { f: f, p: p || null, a: a || null };
  }
  function poleFirmy() {
    var f = firmaDane($("kfFirma").value);
    ["kfPlanL", "kfRozmiarL"].forEach(function (i) { $(i).hidden = !f; });
    ["kfInnaL", "kfPlanTL", "kfRozmiarTL", "kfKatL"].forEach(function (i) { $(i).hidden = !!f; });
    if (f) $("kfPlan").innerHTML = opcje(f.plany.map(function (p) { return [p.nazwa, p.nazwa]; }));
    poleRozmiaru();
  }
  function poleRozmiaru() {
    var w = wybor();
    if (w.p) {
      var stary = $("kfRozmiar").value;
      $("kfRozmiar").innerHTML = opcje(w.p.konta.map(function (a) { return [a.r, E.rozmiarTxt(a.r)]; }));
      var ma = function (r) { return w.p.konta.some(function (a) { return String(a.r) === r; }); };
      if (ma(stary)) $("kfRozmiar").value = stary; else if (ma("50000")) $("kfRozmiar").value = "50000";
    }
    podpowiedz();
  }
  function wpiszReguly(r) {
    $("kfCel1").value = doPola(r.cele[0]); $("kfCel2").value = doPola(r.cele[1]);
    $("kfDd").value = doPola(r.dd); $("kfDdTyp").value = r.ddTyp; $("kfDzien").value = doPola(r.dzien);
  }
  // reguły i cena z porównywarki dla wybranego planu
  function podpowiedz() {
    var w = wybor(), r = w.a && E.regulyZFirmy(w.f.nazwa, w.p.nazwa, w.a.r);
    wpiszReguly(r || { cele: [], dd: null, ddTyp: "trailing", dzien: null });
    if (edytowane) return;
    $("kfStatus").value = r && !r.cele.length ? "funded" : "faza1";
    var eur = !!(w.f && w.f.waluta === "EUR");
    // pole przyjmuje USD, więc cenę w euro przeliczamy
    $("kfCena").value = w.a ? doPola(eur && w.a.cena != null ? Math.round(w.a.cena * window.EC_EURUSD) : w.a.cena) : "";
    $("kfCenaI").textContent = w.a && w.a.cena != null
      ? "Podpowiadamy cenę katalogową" + (w.p.abonament ? " za miesiąc" : "") + (eur ? " (" + w.a.cena + " EUR w przeliczeniu na USD)" : "") + ". Wpisz kwotę, którą naprawdę zapłaciłeś, po rabacie."
      : "Wpisz kwotę, którą naprawdę zapłaciłeś. Zostaw puste, jeśli konto było za darmo.";
  }
  $("kfFirma").addEventListener("change", poleFirmy);
  $("kfPlan").addEventListener("change", poleRozmiaru);
  $("kfRozmiar").addEventListener("change", podpowiedz);

  function oknoKonta(k, start) {
    edytowane = k ? k.id : null;
    $("fKonto").reset();
    bladForm("fKonto", "");
    $("dKontoT").textContent = k ? "Edytuj konto" : "Dodaj konto";
    $("kfStart").max = E.dzis();
    ["kfCenaL", "kfCenaI"].forEach(function (i) { $(i).hidden = !!k; });
    $("kfWiecej").open = false;
    var z = k || start || {}, f = firmaDane(z.firma);
    var p = f && f.plany.filter(function (x) { return x.nazwa === z.plan; })[0];
    var znane = !!(p && p.konta.some(function (a) { return a.r === z.rozmiar; }));
    // konto spoza obecnej listy (np. firma wycofała plan) edytujemy jako wpisane ręcznie
    $("kfFirma").value = k && !znane ? INNA : f ? f.nazwa : FIRMY.length ? FIRMY[0].nazwa : INNA;
    poleFirmy();
    if (znane) { $("kfPlan").value = z.plan; poleRozmiaru(); $("kfRozmiar").value = String(z.rozmiar); podpowiedz(); }
    $("kfStart").value = E.dzis();
    if (k) {
      if (!znane) {
        $("kfInna").value = k.firma; $("kfPlanT").value = k.plan; $("kfRozmiarT").value = k.rozmiar ? doPola(k.rozmiar) : ""; $("kfKat").value = k.kat;
      }
      $("kfStatus").value = k.status; $("kfStart").value = k.start; $("kfNazwa").value = k.nazwa;
      $("kfPlatforma").value = k.platforma; $("kfNotatka").value = k.notatka;
      wpiszReguly(k.reguly);
    }
    $("dKonto").showModal();
  }
  function bladForm(id, t) { $(id).querySelector(".kform-blad").textContent = t; }

  // odczytuje pola liczbowe; zwraca null i pokazuje błąd, gdy któreś jest błędne
  function liczby(form, pola) {
    var o = {};
    for (var i = 0; i < pola.length; i++) {
      var v = parsuj($(pola[i][0]).value, pola[i][2]);
      if (v !== null && !(v >= 0)) {
        bladForm(form, pola[i][1] + ": wpisz liczbę, np. 1 250,50.");
        var ukryte = $(pola[i][0]).closest("details");
        if (ukryte) ukryte.open = true;
        $(pola[i][0]).focus();
        return null;
      }
      o[pola[i][0]] = v || null;
    }
    return o;
  }

  $("fKonto").addEventListener("submit", function (e) {
    e.preventDefault();
    var w = wybor(), inna = !w.f, data = $("kfStart").value;
    var l = liczby("fKonto", [["kfRozmiarT", "Wielkość konta"], ["kfCena", "Cena"], ["kfCel1", "Cel, etap 1"], ["kfCel2", "Cel, etap 2"], ["kfDd", "Max drawdown"], ["kfDzien", "Limit dzienny"]]);
    if (!l) return;
    if (inna && !$("kfInna").value.trim()) { bladForm("fKonto", "Podaj nazwę firmy."); $("kfInna").focus(); return; }
    var bd = sprawdzDate(data);
    if (bd) { bladForm("fKonto", bd); $("kfStart").focus(); return; }

    var stare = edytowane ? E.pobierz(edytowane) : null;
    if (edytowane && !stare) { $("dKonto").close(); blad("To konto zostało usunięte w innej karcie."); return; }
    var k = stare || { id: E.uid(), koszty: [], wyplaty: [], historia: [] }, status = $("kfStatus").value;
    var zrodlo = inna ? null : E.regulyZFirmy(w.f.nazwa, w.p.nazwa, w.a.r);
    var tenSam = stare && stare.firma === (inna ? $("kfInna").value.trim() : w.f.nazwa) && stare.plan === (inna ? $("kfPlanT").value.trim() : w.p.nazwa) && (inna || stare.rozmiar === w.a.r);
    var baza = tenSam ? stare.reguly : zrodlo || {};
    k.firma = inna ? $("kfInna").value.trim() : w.f.nazwa;
    k.plan = inna ? $("kfPlanT").value.trim() : w.p.nazwa;
    k.kat = inna ? $("kfKat").value : w.f.kat;
    k.rozmiar = inna ? l.kfRozmiarT : w.a.r;
    k.nazwa = $("kfNazwa").value.trim();
    k.platforma = $("kfPlatforma").value.trim();
    k.notatka = $("kfNotatka").value.trim();
    // liczba etapów zostaje z planu, nawet gdy kwota celu jest nieznana
    var fazy = Math.max((baza.cele || []).length, l.kfCel2 ? 2 : l.kfCel1 ? 1 : 0, status === "faza2" ? 2 : status === "faza1" ? 1 : 0);
    k.reguly = {
      cele: [l.kfCel1, l.kfCel2].slice(0, fazy), dd: l.kfDd, ddTyp: $("kfDdTyp").value, dzien: l.kfDzien,
      ddOpis: baza.ddTyp === $("kfDdTyp").value ? baza.ddOpis : "", minDni: baza.minDni, kons: baza.kons, konsFunded: baza.konsFunded
    };
    if (!stare) {
      k.historia = [{ status: status, data: data }];
      if (l.kfCena) k.koszty.push({ id: E.uid(), data: data, typ: w.p && w.p.abonament ? "abonament" : "challenge", kwota: l.kfCena, waluta: "USD" });
    } else {
      if (k.historia[0].data === k.start) k.historia[0].data = data;
      if (k.status !== status) k.historia.push({ status: status, data: E.dzis() });
    }
    k.start = data;
    k.status = status;
    if (!proba(function () { E.zapisz(k); })) { $("dKonto").close(); return; }
    $("dKonto").close();
    if (!FILTRY.filter(function (f) { return f[0] === filtr; })[0][2](k)) filtr = E.aktywne(k) ? "aktywne" : "wszystkie";
    if (!stare && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    toast(stare ? "Zapisano zmiany" : "Konto dodane");
    kursy();
  });

  /* ---------- Okno: koszt i wypłata ---------- */
  var kwotaDla = null; // { id, rodz }
  $("kwTyp").innerHTML = opcje(Object.keys(E.TYPY).map(function (t) { return [t, E.TYPY[t]]; }));
  $("kwWaluta").innerHTML = opcje(E.WALUTY.map(function (w) { return [w, w]; }));

  function oknoKwoty(k, rodz, typ) {
    kwotaDla = { id: k.id, rodz: rodz };
    $("fKwota").reset();
    bladForm("fKwota", "");
    var koszt = rodz === "koszty", ab = k.koszty.filter(function (w) { return w.typ === "abonament"; }).pop();
    $("dKwotaT").textContent = koszt ? "Dodaj koszt" : "Dodaj wypłatę";
    $("dKwotaK").textContent = E.etykieta(k);
    $("kwTypL").hidden = !koszt;
    $("kwTyp").value = typ || (ab && k.status !== "funded" ? "abonament" : k.status === "funded" && !ab ? "aktywacja" : "reset");
    if (koszt && $("kwTyp").value === "abonament" && ab) { $("kwKwota").value = doPola(ab.kwota); $("kwWaluta").value = ab.waluta; }
    $("kwData").value = $("kwData").max = E.dzis();
    $("kwPodp").textContent = koszt ? "" : "Wpisz kwotę, która trafiła do Ciebie, czyli po podziale zysku i prowizjach.";
    poleWroc();
    $("dKwota").showModal();
    $("kwKwota").focus();
  }
  function poleWroc() {
    var k = kwotaDla && E.pobierz(kwotaDla.id);
    $("kwWrocL").hidden = !(k && kwotaDla.rodz === "koszty" && k.status === "stracone" && $("kwTyp").value === "reset");
  }
  $("kwTyp").addEventListener("change", poleWroc);

  $("fKwota").addEventListener("submit", function (e) {
    e.preventDefault();
    var l = liczby("fKwota", [["kwKwota", "Kwota"]]);
    if (!l) return;
    if (!l.kwKwota) { bladForm("fKwota", "Podaj kwotę większą od zera."); $("kwKwota").focus(); return; }
    var data = $("kwData").value, bd = sprawdzDate(data), rodz = kwotaDla.rodz;
    if (bd) { bladForm("fKwota", bd); $("kwData").focus(); return; }
    var k = E.pobierz(kwotaDla.id);
    $("dKwota").close();
    if (!k) { blad("To konto zostało usunięte w innej karcie."); return; }
    var w = { id: E.uid(), data: data, kwota: l.kwKwota, waluta: $("kwWaluta").value, notatka: $("kwNotatka").value.trim() };
    if (rodz === "koszty") w.typ = $("kwTyp").value;
    k[rodz].push(w);
    if (!$("kwWrocL").hidden && $("kwWroc").checked) { k.status = "faza1"; k.historia.push({ status: "faza1", data: data }); if (filtr === "zamkniete") filtr = "aktywne"; }
    if (!proba(function () { E.zapisz(k); })) return;
    toast(rodz === "koszty" ? "Koszt dodany" : "Wypłata dodana");
    kursy();
  });

  /* ---------- Okno: kurs wpisany ręcznie ---------- */
  var kursDla = null; // { id, wpis }
  function znajdzWpis(k, id) { return k && k.koszty.concat(k.wyplaty).filter(function (w) { return w.id === id; })[0]; }
  function oknoKursu(k, id) {
    var w = znajdzWpis(k, id);
    if (!w) return;
    kursDla = { id: k.id, wpis: id };
    $("fKurs").reset();
    bladForm("fKurs", "");
    $("dKursK").textContent = kwota(w.kwota, w.waluta) + " z " + dataPl(w.data) + ". Użyj kursu średniego NBP z dnia roboczego przed tą datą.";
    $("kuWalL").hidden = w.waluta !== "EUR";
    $("kuWalL").querySelector("span").textContent = "1 " + w.waluta + " w PLN";
    $("dKurs").showModal();
  }
  $("fKurs").addEventListener("submit", function (e) {
    e.preventDefault();
    var k = E.pobierz(kursDla.id), w = znajdzWpis(k, kursDla.wpis);
    if (!w) { $("dKurs").close(); return; }
    var l = liczby("fKurs", [["kuWal", "Kurs", true], ["kuUsd", "Kurs USD", true]]);
    if (!l) return;
    if (!l.kuUsd || (w.waluta === "EUR" && !l.kuWal)) { bladForm("fKurs", "Podaj kurs większy od zera."); return; }
    w.kursUsd = l.kuUsd;
    w.kurs = w.waluta === "PLN" ? 1 : w.waluta === "USD" ? l.kuUsd : l.kuWal;
    $("dKurs").close();
    proba(function () { E.zapisz(k); });
  });

  /* ---------- Akcje ---------- */
  var AKCJE = {
    nowe: function () { oknoKonta(null); },
    edytuj: function (k) { oknoKonta(k); },
    koszt: function (k) { oknoKwoty(k, "koszty"); },
    reset: function (k) { oknoKwoty(k, "koszty", "reset"); },
    wyplata: function (k) { oknoKwoty(k, "wyplaty"); },
    kurs: function (k, b) { oknoKursu(k, b.dataset.wpis); },
    kursy: kursy,
    status: function (k, b) {
      var s = b.dataset.status;
      if (proba(function () { E.zmienStatus(k.id, s); })) {
        toast(E.etykieta(k) + ": " + E.STATUSY[s].toLowerCase(), function () { E.zapisz(k); });
      }
    },
    usun: function (k) {
      if (proba(function () { E.usun(k.id); })) toast("Usunięto konto " + E.etykieta(k), function () { E.zapisz(k); });
    },
    usunWpis: function (k, b) {
      var rodz = b.dataset.rodz, wpis = k[rodz].filter(function (w) { return w.id === b.dataset.wpis; })[0];
      k[rodz] = k[rodz].filter(function (w) { return w !== wpis; });
      if (wpis && proba(function () { E.zapisz(k); })) toast("Usunięto kwotę " + kwota(wpis.kwota, wpis.waluta), function () {
        var t = E.pobierz(k.id);
        if (t) { t[rodz].push(wpis); E.zapisz(t); }
      });
    },
    eksport: function () {
      proba(function () {
        var url = URL.createObjectURL(new Blob([JSON.stringify(E.eksport(), null, 2)], { type: "application/json" }));
        var a = document.createElement("a");
        a.href = url; a.download = "edgecapital-konta-" + E.dzis() + ".json";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        localStorage.setItem(K_KOPIA, E.dzis());
        rysuj();
      });
    },
    "import": function () { $("kPlik").value = ""; $("kPlik").click(); }
  };
  document.querySelector("main").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.waluta) { waluta = b.dataset.waluta; proba(function () { localStorage.setItem(K_WALUTA, waluta); }); rysuj(); return; }
    if (b.dataset.filtr) { filtr = b.dataset.filtr; rysuj(); return; }
    var f = AKCJE[b.dataset.akcja], art = b.closest("[data-id]");
    if (!f) return;
    if (!art) { f(); return; }
    var k = E.pobierz(art.dataset.id);
    if (k) f(k, b); else rysuj();
  });
  $("kLista").addEventListener("toggle", function (e) {
    var art = e.target.closest("[data-id]");
    if (art) otwarte[art.dataset.id] = e.target.open;
  }, true);
  Array.prototype.forEach.call(document.querySelectorAll("[data-zamknij]"), function (b) {
    b.addEventListener("click", function () { b.closest("dialog").close(); });
  });
  $("kPlik").addEventListener("change", function () {
    var p = this.files[0];
    if (!p) return;
    p.text().then(function (t) {
      var o;
      try { o = JSON.parse(t); } catch (e) { o = null; }
      proba(function () {
        var w = E.importuj(o);
        toast("Dodane konta: " + w.dodane + ", zaktualizowane: " + w.zaktualizowane + ", bez zmian: " + w.pominiete);
        kursy();
      });
    }, function () { blad("Nie udało się odczytać pliku."); });
  });

  /* ---------- Start ---------- */
  $("year").textContent = new Date().getFullYear();
  E.onZmiana(rysuj);
  kursy();
  // wejście z karty firmy: konta/?firma=…&plan=…&r=…
  var q = new URLSearchParams(location.search);
  if (q.get("firma")) {
    history.replaceState(null, "", location.pathname);
    oknoKonta(null, { firma: q.get("firma"), plan: q.get("plan"), rozmiar: Number(q.get("r")) });
  }
})();
