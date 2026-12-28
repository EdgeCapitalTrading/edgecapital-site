/*
  Wspólny magazyn kont prop (menedżer kont i EdgeJournal). Działa tylko w przeglądarce, nic nie wysyła
  poza zapytaniem o kurs do api.nbp.pl (sama waluta i data).

  localStorage["ec.konta.v1"] = { v: 1, konta: [konto] }

  konto: {
    id        stały identyfikator (tekst); po nim dziennik przypisuje transakcje: transakcja.kontoId = konto.id
    nazwa     etykieta użytkownika ("" = pokazuj ECKonta.etykieta(konto))
    firma     jak EC_FIRMS[].nazwa albo dowolny tekst (inna firma)
    plan      jak plany[].nazwa albo dowolny tekst
    kat       "futures" | "cfd"
    rozmiar   USD
    platforma tekst, może być ""
    start     "RRRR-MM-DD"
    status    "faza1" | "faza2" | "funded" | "stracone" | "zakonczone"
    historia  [{ status, data }] od najstarszego; ostatni wpis = obecny status
    reguly    kopia z chwili dodania (firmy zmieniają reguły), użytkownik może ją poprawić:
              { cele: [USD|null, ...] po jednym na etap ([] = od razu funded), dd: USD|null,
                ddTyp: "statyczny"|"trailing", ddOpis, dzien: USD|null, minDni: tekst, kons: tekst, konsFunded: bool }
    koszty    [{ id, data, typ, kwota, waluta, kurs, kursUsd, notatka }]  typ: klucz z TYPY
    wyplaty   [{ id, data, kwota, waluta, kurs, kursUsd, notatka }]       kwota, która trafiła do tradera (po podziale)
              waluta: "USD"|"EUR"|"PLN"; kurs = PLN za 1 jednostkę waluty, kursUsd = PLN za 1 USD
              (średni NBP z dnia roboczego przed datą; null = jeszcze nie pobrany)
    notatka   tekst
    zmieniono znacznik czasu ISO
  }
*/
(function (root) {
  "use strict";
  var KLUCZ = "ec.konta.v1", WERSJA = 1;
  var STATUSY = { faza1: "Etap 1", faza2: "Etap 2", funded: "Funded", stracone: "Stracone", zakonczone: "Zakończone" };
  var TYPY = { challenge: "Challenge", reset: "Reset", aktywacja: "Aktywacja", abonament: "Abonament", inne: "Inne" };
  var WALUTY = ["USD", "EUR", "PLN"];
  var sluchacze = [];

  function uid() {
    if (root.crypto && root.crypto.randomUUID) return root.crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  function dataIso(d) {
    var z = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
  }
  function dzis() { return dataIso(new Date()); }

  /* ---------- Normalizacja (dane mogą pochodzić z pliku kopii) ---------- */
  function txt(v, max) { return typeof v === "string" ? v.slice(0, max || 200) : ""; }
  function liczba(v) { return typeof v === "number" && isFinite(v) ? v : null; }
  function dodatnia(v) { v = liczba(v); return v != null && v > 0 ? v : null; }
  function data(v) {
    if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
    var p = v.split("-"), d = new Date(+p[0], p[1] - 1, +p[2]);
    return dataIso(d) === v ? v : null;
  }
  function ma(o, k) { return typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k); }

  function normWpis(w, koszt) {
    if (!w || typeof w !== "object" || dodatnia(w.kwota) == null || !data(w.data)) return null;
    var o = {
      id: txt(w.id, 80) || uid(), data: w.data, kwota: w.kwota,
      waluta: WALUTY.indexOf(w.waluta) >= 0 ? w.waluta : "USD",
      kurs: dodatnia(w.kurs), kursUsd: dodatnia(w.kursUsd), notatka: txt(w.notatka)
    };
    if (koszt) o.typ = ma(TYPY, w.typ) ? w.typ : "inne";
    return o;
  }
  function normWpisy(t, koszt) {
    return (Array.isArray(t) ? t : []).map(function (w) { return normWpis(w, koszt); }).filter(Boolean)
      .sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
  }
  function norm(k) {
    if (!k || typeof k !== "object" || !txt(k.firma)) return null;
    var r = k.reguly && typeof k.reguly === "object" ? k.reguly : {};
    var start = data(k.start) || dzis(), status = ma(STATUSY, k.status) ? k.status : "faza1";
    var hist = (Array.isArray(k.historia) ? k.historia : []).filter(function (h) {
      return h && ma(STATUSY, h.status) && data(h.data);
    }).map(function (h) { return { status: h.status, data: h.data }; });
    if (!hist.length) hist = [{ status: status, data: start }];
    if (hist[hist.length - 1].status !== status) hist.push({ status: status, data: dzis() });
    return {
      id: txt(k.id, 80) || uid(), nazwa: txt(k.nazwa, 80), firma: txt(k.firma, 80), plan: txt(k.plan, 80),
      kat: k.kat === "cfd" ? "cfd" : "futures", rozmiar: dodatnia(k.rozmiar) || 0, platforma: txt(k.platforma, 80),
      start: start, status: status, historia: hist,
      reguly: {
        cele: (Array.isArray(r.cele) ? r.cele : []).slice(0, 2).map(dodatnia),
        dd: dodatnia(r.dd), ddTyp: r.ddTyp === "trailing" ? "trailing" : "statyczny", ddOpis: txt(r.ddOpis),
        dzien: dodatnia(r.dzien), minDni: txt(r.minDni), kons: txt(r.kons), konsFunded: r.konsFunded === true
      },
      koszty: normWpisy(k.koszty, true), wyplaty: normWpisy(k.wyplaty, false),
      notatka: txt(k.notatka, 2000),
      zmieniono: typeof k.zmieniono === "string" && !isNaN(Date.parse(k.zmieniono)) ? k.zmieniono : new Date().toISOString()
    };
  }

  /* ---------- Odczyt i zapis ---------- */
  function lista() {
    var s = root.localStorage.getItem(KLUCZ), d;
    if (!s) return [];
    try { d = JSON.parse(s); } catch (e) { d = null; }
    if (!d || !Array.isArray(d.konta)) {
      // nie nadpisuj po cichu uszkodzonych danych
      root.localStorage.setItem(KLUCZ + ".uszkodzone", s);
      return [];
    }
    if (d.v > WERSJA) throw new Error("Dane kont zapisała nowsza wersja strony. Odśwież stronę.");
    return d.konta.map(norm).filter(Boolean);
  }
  function zapiszWszystkie(konta) {
    root.localStorage.setItem(KLUCZ, JSON.stringify({ v: WERSJA, konta: konta }));
    powiadom();
  }
  function powiadom() { sluchacze.forEach(function (f) { f(); }); }
  function pobierz(id) { return lista().filter(function (k) { return k.id === id; })[0] || null; }

  // dodaje nowe konto albo zastępuje istniejące o tym samym id
  function zapisz(konto) {
    var k = norm(konto);
    if (!k) throw new Error("Konto musi mieć firmę.");
    k.zmieniono = new Date().toISOString();
    var wsz = lista(), i = wsz.map(function (x) { return x.id; }).indexOf(k.id);
    if (i >= 0) wsz[i] = k; else wsz.push(k);
    zapiszWszystkie(wsz);
    return k;
  }
  function usun(id) { zapiszWszystkie(lista().filter(function (k) { return k.id !== id; })); }

  function zmienStatus(id, status, kiedy) {
    var k = pobierz(id);
    if (!k || !ma(STATUSY, status)) return null;
    if (k.status !== status) {
      k.status = status;
      k.historia.push({ status: status, data: data(kiedy) || dzis() });
    }
    return zapisz(k);
  }

  /* ---------- Kopia zapasowa ---------- */
  function eksport() {
    return { app: "edgecapital", v: WERSJA, utworzono: new Date().toISOString(), konta: lista() };
  }
  // łączy: nowe konta dodaje, a przy tym samym id zostawia wersję zmienioną później
  function importuj(o) {
    if (!o || o.app !== "edgecapital" || !Array.isArray(o.konta)) throw new Error("To nie jest plik kopii Edge Capital.");
    if (o.v > WERSJA) throw new Error("Plik pochodzi z nowszej wersji strony.");
    var wsz = lista(), wynik = { dodane: 0, zaktualizowane: 0, pominiete: 0 };
    o.konta.forEach(function (x) {
      var k = norm(x);
      if (!k) { wynik.pominiete++; return; }
      var i = wsz.map(function (y) { return y.id; }).indexOf(k.id);
      if (i < 0) { wsz.push(k); wynik.dodane++; }
      else if (Date.parse(k.zmieniono) > Date.parse(wsz[i].zmieniono)) { wsz[i] = k; wynik.zaktualizowane++; }
      else wynik.pominiete++;
    });
    zapiszWszystkie(wsz);
    return wynik;
  }

  /* ---------- Reguły z porównywarki (assets/firms.js) ---------- */
  function regulyZFirmy(firma, plan, rozmiar) {
    var f = (root.EC_FIRMS || []).filter(function (x) { return x.nazwa === firma; })[0];
    var p = f && f.plany.filter(function (x) { return x.nazwa === plan; })[0];
    var a = p && p.konta.filter(function (x) { return x.r === rozmiar; })[0];
    if (!a) return null;
    var pct = function (x) { return x ? Math.round(rozmiar * x) / 100 : null; };
    var cfd = !!p.celPct;
    return {
      cele: cfd ? root.EC_cele(p, a) : a.cel === "bez ewaluacji" ? [] : [liczba(a.cel)],
      dd: cfd ? pct(a.ddPct != null ? a.ddPct : p.ddPct) : liczba(a.dd),
      ddTyp: p.dd, ddOpis: p.ddOpis || "",
      dzien: cfd ? pct(a.dzienPct != null ? a.dzienPct : p.dzienPct) : liczba(a.dzien),
      minDni: p.minDni || "", kons: p.kons || "", konsFunded: !!p.konsFunded
    };
  }
  // cel zysku w obecnym etapie (USD) albo null, gdy konto nie jest w ewaluacji lub cel jest nieznany
  function celFazy(k) {
    var i = k.status === "faza1" ? 0 : k.status === "faza2" ? 1 : -1;
    return i >= 0 && k.reguly.cele[i] != null ? k.reguly.cele[i] : null;
  }
  function aktywne(k) { return k.status === "faza1" || k.status === "faza2" || k.status === "funded"; }
  function rozmiarTxt(r) { return r >= 1000 ? String(Math.round(r / 100) / 10).replace(".", ",") + "K" : String(r); }
  function etykieta(k) {
    return k.nazwa || [k.firma, k.plan, k.rozmiar ? rozmiarTxt(k.rozmiar) : ""].filter(Boolean).join(" ");
  }

  /* ---------- Kwoty ---------- */
  // wartość wpisu w walucie "USD" albo "PLN"; null, gdy brakuje kursu
  function wartosc(w, waluta) {
    if (w.waluta === waluta) return w.kwota;
    var pln = w.waluta === "PLN" ? w.kwota : w.kurs ? w.kwota * w.kurs : null;
    if (waluta === "PLN") return pln;
    return pln != null && w.kursUsd ? pln / w.kursUsd : null;
  }
  // { koszty, wyplaty, netto, zwrot (netto / koszty, null bez kosztów), brak (liczba kwot bez kursu) }
  function bilans(konta, waluta, filtr) {
    var o = { koszty: 0, wyplaty: 0, netto: 0, zwrot: null, brak: 0 };
    konta.forEach(function (k) {
      ["koszty", "wyplaty"].forEach(function (rodz) {
        k[rodz].forEach(function (w) {
          if (filtr && !filtr(w)) return;
          var v = wartosc(w, waluta);
          if (v == null) o.brak++; else o[rodz] += v;
        });
      });
    });
    o.netto = o.wyplaty - o.koszty;
    if (o.koszty > 0) o.zwrot = o.netto / o.koszty;
    return o;
  }

  /* ---------- Kursy średnie NBP (tabela A) z ostatniego dnia roboczego przed datą ---------- */
  var pamiec = {};
  function kursNbp(waluta, dzien) {
    if (waluta === "PLN") return Promise.resolve(1);
    var k = waluta + dzien;
    if (!pamiec[k]) {
      var p = dzien.split("-");
      var od = dataIso(new Date(+p[0], p[1] - 1, p[2] - 10)), doo = dataIso(new Date(+p[0], p[1] - 1, p[2] - 1));
      pamiec[k] = root.fetch("https://api.nbp.pl/api/exchangerates/rates/a/" + waluta.toLowerCase() + "/" + od + "/" + doo + "/?format=json")
        .then(function (r) { if (!r.ok) throw new Error("NBP " + r.status); return r.json(); })
        .then(function (j) {
          var mid = dodatnia(j.rates[j.rates.length - 1].mid);
          if (!mid) throw new Error("NBP: brak kursu");
          return mid;
        });
      pamiec[k].catch(function () { delete pamiec[k]; });
    }
    return pamiec[k];
  }
  // pobiera brakujące kursy wszystkich wpisów; zwraca liczbę wpisów, dla których się nie udało
  function uzupelnijKursy() {
    var zad = [];
    lista().forEach(function (k) {
      k.koszty.concat(k.wyplaty).forEach(function (w) {
        if (w.kurs && w.kursUsd) return;
        zad.push(Promise.all([kursNbp(w.waluta, w.data), kursNbp("USD", w.data)])
          .then(function (x) { return { id: w.id, kurs: x[0], kursUsd: x[1] }; }, function () { return null; }));
      });
    });
    if (!zad.length) return Promise.resolve(0);
    return Promise.all(zad).then(function (wyn) {
      var mapa = {}, ok = wyn.filter(Boolean);
      ok.forEach(function (x) { mapa[x.id] = x; });
      if (ok.length) {
        var wsz = lista(); // świeży odczyt, bo w międzyczasie dane mogły się zmienić
        wsz.forEach(function (k) {
          k.koszty.concat(k.wyplaty).forEach(function (w) {
            if (ma(mapa, w.id) && !(w.kurs && w.kursUsd)) { w.kurs = mapa[w.id].kurs; w.kursUsd = mapa[w.id].kursUsd; }
          });
        });
        zapiszWszystkie(wsz);
      }
      return wyn.length - ok.length;
    });
  }

  if (root.addEventListener) root.addEventListener("storage", function (e) { if (e.key === KLUCZ || e.key === null) powiadom(); });

  root.ECKonta = {
    KLUCZ: KLUCZ, STATUSY: STATUSY, TYPY: TYPY, WALUTY: WALUTY,
    lista: lista, pobierz: pobierz, zapisz: zapisz, usun: usun, zmienStatus: zmienStatus,
    onZmiana: function (f) { sluchacze.push(f); },
    regulyZFirmy: regulyZFirmy, celFazy: celFazy, aktywne: aktywne, etykieta: etykieta, rozmiarTxt: rozmiarTxt,
    wartosc: wartosc, bilans: bilans, kursNbp: kursNbp, uzupelnijKursy: uzupelnijKursy,
    eksport: eksport, importuj: importuj, uid: uid, dzis: dzis, data: data
  };
})(typeof window !== "undefined" ? window : globalThis);
