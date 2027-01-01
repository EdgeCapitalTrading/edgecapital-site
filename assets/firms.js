/*
  Dane prop firm. Research: grudzień 2026 (strony pomocy firm i recenzje zewnętrzne).
  Propy zmieniają reguły i ceny co kilka miesięcy – sprawdzaj przed publikacją.

  STRUKTURA
  firma: nazwa, logo (opcjonalnie, ścieżka do kwadratowego PNG; bez logo pokazuje się monogram), kat ("futures" | "cfd"), typ, instrumenty, rynki (np. ["Indeksy","Forex","Surowce","Metale","Krypto","Akcje","Obligacje"]),
         wyplata, metoda, plusy, minusy, zweryfikowano ("RRRR-MM-DD", data sprawdzenia reguł), trustpilot (adres profilu, tylko link bez ocen), kod, rabat, link, plany[]
  waluta: "EUR" przy firmie = ceny w euro (bez pola: USD); do sortowania i kosztu drawdownu przeliczamy je kursem EC_EURUSD
  plan:  nazwa, dd ("statyczny" | "trailing"), ddOpis, kons (tekst: ewaluacja / funded, albo "Firma nie podaje"),
         konsFunded (true = jest reguła konsystencji w funded), minDni, szybka (true = wypłata w 1–2 dni),
         wyplata (opcjonalnie, nadpisuje firmę), split (podział zysku, opcjonalnie), uwaga, konta[]
  konto (futures): r (rozmiar USD), cena (USD, cena katalogowa; null = brak danych),
         cel, dd, dzien (kwoty USD albo tekst; null = brak / nie dotyczy),
         kontr (limit kontraktów mini na starcie konta, 1 mini = 10 mikro; bez pola konta nie ma w kalkulatorze)
         plan: tylkoMikro: true (firma pozwala tylko na mikro), aktywacja (opłata po zaliczeniu w USD; może być też przy koncie), aktywacjaPromo (obniżona do promoDo)
         ograniczenia (futures, przy firmie; plan może nadpisać): newsy, noc (trzymanie pozycji, godziny polskie), nieakt (brak aktywności), inne;
         plan: limitDni (dni kalendarzowe na zaliczenie ewaluacji; 0 = bez limitu, bez pola = firma nie podaje)
  cechy: firma i plan mogą mieć cechy, np. ["Do 20 kont naraz"] (pokazywane obok cech liczonych automatycznie),
         plan może mieć skalowanie: true, abonament: true (cena to miesięczna subskrypcja),
         promoMies: true (promocja obejmuje tylko pierwszy miesiąc subskrypcji)
  konto (CFD): r, cena; procenty są w planie: celPct [faza1, faza2] ([] = bez ewaluacji), ddPct, dzienPct
         (konto może nadpisać ddPct / dzienPct)
         etapy: [5000, 10000, 15000] przy koncie = każdy etap na innym saldzie (r to rozmiar w funded);
         celPct i ddEwalPct liczą się wtedy od salda etapu, a ddPct i dzienPct od r

  promo: przy koncie = cena promocyjna z oficjalnej strony firmy; "cena" zostaje katalogowa.
         Przy planie albo przy firmie (wtedy dla wszystkich planów): promoWar (warunki), promoKod (publiczny kod firmy),
         promoDo (koniec, data ISO w UTC; po niej promocja sama znika ze strony).
         promoInfo przy firmie = promocja bez znanych cen, np. sam kod.

  bezKodu: true przy firmie = nie pokazuj pola „Kod rabatowy wkrótce” (np. gdy kodu długo nie będzie)

  zrodla: przy firmie = na czym oparto opis, gdy nie na oficjalnych stronach (strona opinii pisze „na podstawie …”)

  partner: true przy firmie = "link" jest partnerski; przy przycisku pokazuje się wtedy dopisek „Reklama”

  EDYTUJ: kod, rabat, link (Twój link afiliacyjny) oraz ceny.
*/
window.EC_UPDATED = "styczeń 2027";
window.EC_EURUSD = 1.07; // kurs średni NBP z 21.12.2026: 4,4290 / 4,1420
window.EC_FIRMS = [
  /* ---------------- FUTURES ---------------- */
  {
    nazwa: "Apex", logo: "assets/logos/apex.png", kat: "futures", typ: "Futures CME",
    cechy: ["Do 20 kont naraz"],
    instrumenty: "Futures CME (ES, NQ, YM, RTY i inne)", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    wyplata: "5 dni kwalifikujących (100–350 USD+, zależnie od konta), max 6 wypłat z konta", metoda: "Plane, przelew",
    plusy: "Do 20 kont, copy trading w tym samym kierunku", minusy: "Reguła 50% w funded, obowiązkowy stop, opłata aktywacyjna konta PA",
    trustpilot: "https://www.trustpilot.com/review/apextraderfunding.com",
    zweryfikowano: "2027-01-01", kod: "", rabat: "", link: "https://apextraderfunding.com",
    promoKod: "SAVENOW", promoWar: "Każdy rozmiar w tej samej cenie, tylko nowe konta. Kod nie obejmuje resetów ani aktywacji.", promoDo: "2026-12-30T17:00:00Z",
    newsy: "można handlować w trakcie, ale strategie nastawione na same newsy są zakazane", noc: "nie, zamknij pozycje przed 22:59",
    plany: [
      { nazwa: "EOD", limitDni: 30, aktywacjaPromo: 99, dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 50%", konsFunded: true, minDni: "0", szybka: false,
        uwaga: "Limit dzienny jest miękki, czyli wstrzymuje handel do końca sesji. Jest też droższa wersja bez opłaty aktywacyjnej. Ceny na platformach Rithmic i WealthCharts.",
        konta: [
          { r: 25000, kontr: 4, cena: 490, promo: 20.27, aktywacja: 149, cel: 1500, dd: 1000, dzien: 500 },
          { r: 50000, kontr: 6, cena: 599, promo: 20.27, aktywacja: 149, cel: 3000, dd: 2000, dzien: 1000 },
          { r: 100000, kontr: 8, cena: 1190, promo: 20.27, aktywacja: 149, cel: 6000, dd: 3000, dzien: 1500 },
          { r: 150000, kontr: 12, cena: 2190, promo: 20.27, aktywacja: 149, cel: 9000, dd: 4000, dzien: 2000 }
        ] },
      { nazwa: "Intraday", limitDni: 30, aktywacjaPromo: 79, dd: "trailing", ddOpis: "Trailing intraday", kons: "Brak / 50%", konsFunded: true, minDni: "0", szybka: false,
        uwaga: "Na platformie Tradovate konta 25K i 50K są droższe o ok. 20 USD. Drawdown liczony w czasie rzeczywistym, także od niezrealizowanego zysku.",
        konta: [
          { r: 25000, kontr: 4, cena: 197, promo: 20.27, aktywacja: 109, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, kontr: 6, cena: 249, promo: 20.27, aktywacja: 119, cel: 3000, dd: 2000, dzien: null },
          { r: 100000, kontr: 8, cena: 990, promo: 20.27, aktywacja: 139, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, kontr: 12, cena: 1490, promo: 20.27, aktywacja: 149, cel: 9000, dd: 4000, dzien: null }
        ] }
    ]
  },
  {
    nazwa: "FTMO Futures", logo: "assets/logos/ftmo.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME (ES, NQ i inne)", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    cechy: ["Bez opłaty aktywacyjnej"],
    wyplata: "Zależnie od planu", metoda: "Przelew lub krypto",
    plusy: "Marka FTMO, brak opłaty aktywacyjnej, 90% zysku dla tradera", minusy: "Subskrypcja miesięczna, max 3 konta funded",
    trustpilot: "https://www.trustpilot.com/review/ftmo.com",
    zweryfikowano: "2027-01-01", kod: "", rabat: "", bezKodu: true, link: "https://ftmo.com/en/futures/",
    newsy: "bez ograniczeń", noc: "nie, zamknij pozycje przed 22:10",
    plany: [
      { nazwa: "Growth", limitDni: 0, dd: "trailing", ddOpis: "Trailing EOD", kons: "40% / 40%", abonament: true, konsFunded: true, minDni: "0 (w praktyce 3)", szybka: false, split: "90%",
        wyplata: "Gdy najlepszy dzień to max 40% zysku, wypłacasz 50% zysku, limit 2 500–4 000 USD",
        uwaga: "Cena to miesięczna subskrypcja ewaluacji, bez opłaty aktywacyjnej. Reset kosztuje 109 / 159 / 219 USD. W funded limit dzienny jest miękki (1 000–3 000 USD).",
        konta: [
          { r: 50000, kontr: 5, cena: 119, cel: 3000, dd: 2000, dzien: null },
          { r: 100000, kontr: 10, cena: 169, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, kontr: 15, cena: 229, cel: 9000, dd: 4500, dzien: null }
        ] },
      { nazwa: "Pro", promoKod: "NY27", promoMies: true, promoWar: "Rabat na pierwszy miesiąc, potem cena katalogowa. Max 3 konta na osobę, tylko nowe ewaluacje. Firma nie podaje daty końca.", limitDni: 0, dd: "trailing", ddOpis: "Trailing EOD", kons: "50% / 50%", abonament: true, konsFunded: true, minDni: "0 (w praktyce 2)", szybka: false, split: "90%",
        wyplata: "Gdy najlepszy dzień to max 50% zysku, wypłacasz 100% zysku, limit 5 000–8 000 USD",
        uwaga: "Cena to miesięczna subskrypcja ewaluacji, bez opłaty aktywacyjnej. Reset kosztuje 129 / 189 / 259 USD. Limit dzienny twardy.",
        konta: [
          { r: 50000, kontr: 5, cena: 139, promo: 112, cel: 3000, dd: 3000, dzien: 1000 },
          { r: 100000, kontr: 10, cena: 199, promo: 170, cel: 6000, dd: 4500, dzien: 1500 },
          { r: 150000, kontr: 15, cena: 269, promo: 243, cel: 9000, dd: 6000, dzien: 2000 }
        ] }
    ]
  },
  {
    nazwa: "Tradeify", logo: "assets/logos/tradeify.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    wyplata: "Growth Gauntlet: co 3 dni, limit 1 000–2 500 USD, max 5 wypłat", metoda: "Bank lub Slay Markets",
    plusy: "Kilka modeli kont, Select bez konsystencji w funded", minusy: "Limity wypłat, max 5 kont na gospodarstwo",
    trustpilot: "https://www.trustpilot.com/review/tradeify.co",
    zweryfikowano: "2027-01-01", kod: "", rabat: "", link: "https://tradeify.co",
    promoKod: "JAN", promoWar: "Kod firmy na wszystkie plany.", promoDo: "2027-01-16T04:59:00Z",
    newsy: "bez ograniczeń", noc: "nie, zamknij pozycje przed 22:45", nieakt: "min. 1 transakcja w tygodniu",
    inne: "w funded ponad połowa transakcji i zysku musi pochodzić z pozycji trzymanych dłużej niż 10 sekund",
    plany: [
      { nazwa: "Growth Gauntlet", limitDni: 0, dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 40%", konsFunded: true, minDni: "0", szybka: false,
        uwaga: "Limit dzienny jest miękki, czyli wstrzymuje handel tylko na ten dzień. Konto zamyka się po 5. wypłacie.",
        konta: [
          { r: 25000, kontr: 1, cena: 89, promo: 62, cel: 1500, dd: 1000, dzien: 600 },
          { r: 50000, kontr: 4, cena: 136, promo: 95, cel: 3000, dd: 2000, dzien: 1250 },
          { r: 100000, kontr: 8, cena: 243, promo: 170, cel: 6000, dd: 3500, dzien: 2500 },
          { r: 150000, kontr: 12, cena: 384, promo: 269, cel: 9000, dd: 5000, dzien: 3750 }
        ] },
      { nazwa: "Select", wyplata: "Flex: po 5 dniach z zyskiem, Daily: codziennie", limitDni: 0, dd: "trailing", ddOpis: "Trailing EOD", kons: "40% / brak (Flex)", konsFunded: false, minDni: "0", szybka: false,
        uwaga: "Cena dla konsystencji 40% w ewaluacji. Przy zakupie możesz wybrać 30%, wtedy jest taniej (katalogowo 99–319 USD), albo 50%, wtedy jest drożej (135–459 USD).",
        konta: [
          { r: 25000, kontr: 1, cena: 109, promo: 76, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, kontr: 4, cena: 174, promo: 122, cel: 3000, dd: 2000, dzien: null },
          { r: 100000, kontr: 8, cena: 265, promo: 186, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, kontr: 12, cena: 369, promo: 258, cel: 9000, dd: 4500, dzien: null }
        ] },
      { nazwa: "Lightning", wyplata: "Bez minimum dni", dd: "trailing", ddOpis: "Trailing EOD", kons: "– / 20%, 25%, potem 30%", konsFunded: true, minDni: "–", szybka: false,
        uwaga: "Konto od razu funded, bez ewaluacji. Nie da się go zresetować.",
        konta: [
          { r: 25000, kontr: 1, cena: 345, promo: 242, cel: "bez ewaluacji", dd: 1000, dzien: null },
          { r: 50000, kontr: 4, cena: 492, promo: 344, cel: "bez ewaluacji", dd: 2000, dzien: 1250 },
          { r: 100000, kontr: 8, cena: 660, promo: 462, cel: "bez ewaluacji", dd: 3500, dzien: 2250 },
          { r: 150000, kontr: 12, cena: 796, promo: 557, cel: "bez ewaluacji", dd: 5250, dzien: 3000 }
        ] },
      { nazwa: "Miami", tylkoMikro: true, dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: true, split: "70–90%",
        wyplata: "Na żądanie, od 200 / 400 / 600 USD",
        uwaga: "Cena dla celu 6% i podziału zysku 80%, bez limitu dziennego. Cel (5–7%), podział i limit dzienny wybierasz przy zakupie, a cena zmienia się w zakresie 92–906 USD.",
        konta: [
          { r: 10000, kontr: 1, cena: 191, promo: 134, cel: 600, dd: 500, dzien: null },
          { r: 25000, kontr: 2, cena: 368, promo: 258, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, kontr: 3, cena: 656, promo: 460, cel: 3000, dd: 1500, dzien: null }
        ] }
    ]
  },
  {
    nazwa: "FundedNext Futures", logo: "assets/logos/fundednext.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    wyplata: "Zależnie od planu", metoda: "USDT, USDC, Rise, karta, przelew (od 1 000 USD)",
    plusy: "Rapid Daily: wypłaty codziennie i bez konsystencji", minusy: "Konto zamyka się po 5. wypłacie",
    trustpilot: "https://www.trustpilot.com/review/fundednext.com",
    zweryfikowano: "2027-01-01", kod: "EDGECAP", rabat: "aktualna promocja FundedNext", partner: true, link: "https://fundednext.com/?fpr=EDGECAP",
    newsy: "bez ograniczeń", noc: "nie, zamknij pozycje przed 22:10", nieakt: "konto zamyka się po 30 dniach bez transakcji",
    promoWar: "Cena pierwszego zakupu z kodem. Kolejne zakupy są droższe.",
    plany: [
      { nazwa: "Rapid Daily", dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / brak", konsFunded: false, minDni: "1", szybka: true,
        wyplata: "Codziennie, po przekroczeniu bufora",
        uwaga: "Drawdown przestaje się przesuwać, gdy dojdzie do salda startowego +100 USD.",
        konta: [
          { r: 25000, kontr: 2, cena: 125.99, promo: 64.99, cel: 1500, dd: 1000, dzien: 500 },
          { r: 50000, kontr: 4, cena: 299.99, promo: 149.99, cel: 3000, dd: 2000, dzien: 1000 },
          { r: 100000, kontr: 6, cena: 483.99, promo: 249.99, cel: 5000, dd: 2500, dzien: 1250 }
        ] },
      { nazwa: "Rapid Pro", dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 40%", konsFunded: true, minDni: "1", szybka: false,
        wyplata: "Co 3 dni",
        konta: [
          { r: 25000, kontr: 2, cena: 125.99, promo: 64.99, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, kontr: 4, cena: 299.99, promo: 149.99, cel: 3000, dd: 2000, dzien: null },
          { r: 100000, kontr: 6, cena: 483.99, promo: 249.99, cel: 5000, dd: 2500, dzien: null }
        ] },
      { nazwa: "Flex", dd: "trailing", ddOpis: "Trailing EOD", kons: "40% / brak", konsFunded: false, minDni: "1", szybka: false,
        wyplata: "Po 5 dniach z zyskiem 200–250 USD+",
        konta: [
          { r: 50000, kontr: 3, cena: 141.99, promo: 74.99, cel: 2500, dd: 1500, dzien: null },
          { r: 100000, kontr: 5, cena: 273.99, promo: 144.99, cel: 5000, dd: 2500, dzien: null },
          { r: 150000, kontr: 8, cena: 490.99, promo: 259.99, cel: 8000, dd: 4000, dzien: null }
        ] },
      { nazwa: "Direct", nieakt: "konto zamyka się po 7 dniach bez transakcji", dd: "trailing", ddOpis: "Trailing EOD", kons: "– / 20%", konsFunded: true, minDni: "–", szybka: false, split: "90%",
        wyplata: "Limit 1 200–2 500 USD, max 5 wypłat",
        uwaga: "Konto od razu funded, bez ewaluacji. Limit dzienny jest miękki, czyli wstrzymuje handel do końca sesji.",
        konta: [
          { r: 50000, kontr: 3, cena: 249.99, promo: 129.99, cel: "bez ewaluacji", dd: 2000, dzien: 1000 },
          { r: 100000, kontr: 6, cena: 516.99, promo: 269.99, cel: "bez ewaluacji", dd: 3500, dzien: 2000 },
          { r: 150000, kontr: 8, cena: 666.99, promo: 349.99, cel: "bez ewaluacji", dd: 5000, dzien: 3000 }
        ] }
    ]
  },
  {
    nazwa: "Lucid", logo: "assets/logos/lucid.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    wyplata: "Cykl ok. 2 dni roboczych", metoda: "Bank lub USDT",
    plusy: "Tanie ewaluacje, Flex bez konsystencji w funded", minusy: "Zakaz hedgingu także między różnymi firmami",
    trustpilot: "https://www.trustpilot.com/review/lucidtrading.com",
    zweryfikowano: "2027-01-01", kod: "", rabat: "", link: "https://lucidtrading.com",
    promoKod: "VAULT", promoWar: "Nie obejmuje resetów. Firma nie podaje daty końca.",
    newsy: "bez ograniczeń", noc: "nie, zamknij pozycje przed 22:45", nieakt: "konto może zostać usunięte po 30 dniach bez transakcji",
    plany: [
      { nazwa: "LucidFlex", dd: "trailing", ddOpis: "Trailing EOD", kons: "40% / brak", konsFunded: false, minDni: "0–1", szybka: true,
        uwaga: "Bez opłaty aktywacyjnej. Cena dotyczy wersji z limitem dziennym, bez niego konto jest droższe.",
        konta: [
          { r: 25000, kontr: 2, cena: 77.43, promo: 54.2, cel: 1250, dd: 1000, dzien: "opcjonalny" },
          { r: 50000, kontr: 4, cena: 128.43, promo: 89.9, cel: 3000, dd: 2000, dzien: "opcjonalny" },
          { r: 100000, kontr: 6, cena: 221.46, promo: 155.02, cel: 6000, dd: 3000, dzien: "opcjonalny" },
          { r: 150000, kontr: 10, cena: 332.69, promo: 232.88, cel: 9000, dd: 4500, dzien: "opcjonalny" }
        ] },
      { nazwa: "LucidPro", dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 40%", konsFunded: true, minDni: "0–1", szybka: true,
        uwaga: "Bez opłaty aktywacyjnej.",
        konta: [
          { r: 25000, kontr: 2, cena: 117.43, promo: 82.2, cel: 1250, dd: 1000, dzien: null },
          { r: 50000, kontr: 4, cena: 181.43, promo: 127, cel: 3000, dd: 2000, dzien: 1200 },
          { r: 100000, kontr: 6, cena: 280.16, promo: 196.11, cel: 6000, dd: 3000, dzien: 1800 },
          { r: 150000, kontr: 10, cena: 375.96, promo: 263.17, cel: 9000, dd: 4500, dzien: 2700 }
        ] }
    ]
  },
  {
    nazwa: "Bulenox", logo: "assets/logos/bulenox.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    wyplata: "Master: 10 dni, limit 1 500 USD", metoda: "ACH, przelew lub PayPal (raz w tygodniu, od 1 000 USD)",
    plusy: "Fast Track z wypłatą tego samego dnia, do 5 kont Master naraz", minusy: "1 profil na gospodarstwo, w planie Qualification aktywacja płatna osobno",
    trustpilot: "https://www.trustpilot.com/review/bulenox.com",
    zweryfikowano: "2027-01-01", kod: "", rabat: "", partner: true, link: "https://bulenox.com/member/aff/go/edgecapital",
    promoKod: "BULENOX", promoWar: "Ceny dla opcji trailing, w opcji EOD rabat bywa mniejszy. Firma nie podaje wysokości rabatu, więc sprawdź cenę w koszyku.",
    newsy: "bez ograniczeń", noc: "nie, zamknij pozycje przed 22:59",
    plany: [
      { nazwa: "Qualification", limitDni: 30, aktywacja: 148, dd: "trailing", ddOpis: "Trailing RT lub EOD", kons: "Brak / 40%", konsFunded: true, minDni: "0", szybka: false,
        uwaga: "Ceny bez opłaty aktywacyjnej (ok. 148 USD po zaliczeniu).",
        konta: [
          { r: 25000, kontr: 3, cena: 145, promo: 15.95, cel: 1500, dd: 1500, dzien: null },
          { r: 50000, kontr: 7, cena: 175, promo: 19.25, cel: 3000, dd: 2500, dzien: null },
          { r: 100000, kontr: 12, cena: 215, promo: 23.65, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, kontr: 15, cena: 325, promo: 35.75, cel: 9000, dd: 4500, dzien: null }
        ] },
      { nazwa: "Fast Track", dd: "trailing", ddOpis: "Trailing RT lub EOD", kons: "Brak danych", konsFunded: false, minDni: "–", szybka: true,
        wyplata: "Bez minimum dni, wniosek rozpatrywany tego samego dnia",
        uwaga: "Konto od razu funded, bez opłaty aktywacyjnej. Pierwsza wypłata po zysku 1 500 / 3 000 / 6 000 / 9 000 USD. W wersji EOD kont 50K–150K jest limit dzienny 1 200–3 300 USD.",
        konta: [
          { r: 25000, kontr: 3, cena: 338, promo: 202.8, cel: "bez ewaluacji", dd: 1000, dzien: null },
          { r: 50000, kontr: 7, cena: 488, promo: 292.8, cel: "bez ewaluacji", dd: 2000, dzien: null },
          { r: 100000, kontr: 12, cena: 648, promo: 388.8, cel: "bez ewaluacji", dd: 4000, dzien: null },
          { r: 150000, kontr: 15, cena: 788, promo: 472.8, cel: "bez ewaluacji", dd: 5500, dzien: null }
        ] },
      { nazwa: "Momentum", limitDni: 30, dd: "trailing", ddOpis: "Trailing RT lub EOD", kons: "Brak / 35%", konsFunded: true, minDni: "0", szybka: false,
        wyplata: "Po 5 dniach z zyskiem",
        uwaga: "Jedna płatność, konto Master bez opłaty aktywacyjnej. W wersji EOD jest limit dzienny 600–3 300 USD.",
        konta: [
          { r: 25000, kontr: 3, cena: 94, promo: 61.1, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, kontr: 7, cena: 143, promo: 92.95, cel: 3000, dd: 2000, dzien: null },
          { r: 100000, kontr: 12, cena: 248, promo: 161.2, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, kontr: 15, cena: 358, promo: 232.7, cel: 9000, dd: 4500, dzien: null }
        ] }
    ]
  },
  {
    nazwa: "Phidias", logo: "assets/logos/phidias.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    wyplata: "Firma deklaruje do 24 h", metoda: "Rise, potem bank",
    plusy: "Express to Live: statyczny drawdown i od razu konto live", minusy: "Bardzo ciasny drawdown w Express to Live, max 5 kont każdego typu",
    trustpilot: "https://www.trustpilot.com/review/www.phidiaspropfirm.com",
    zweryfikowano: "2027-01-01", kod: "", rabat: "", link: "https://phidiaspropfirm.com",
    promoKod: "XMAS", promoWar: "Dotyczy płatności jednorazowej.", promoDo: "2026-12-31T22:00:00Z",
    newsy: "bez ograniczeń", noc: "nie, zamknij pozycje przed 22:59",
    plany: [
      { nazwa: "Express to Live", dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: true,
        uwaga: "Cena przy płatności jednorazowej, bez opłaty aktywacyjnej. W abonamencie aktywacja konta CASH kosztuje 83–169 USD.",
        konta: [
          { r: 25000, kontr: 2, cena: 277, promo: 69, cel: 1500, dd: 500, dzien: null },
          { r: 50000, kontr: 5, cena: 723, promo: 145, cel: 2500, dd: 650, dzien: null },
          { r: 100000, kontr: 7, cena: 900, promo: 180, cel: 3500, dd: 800, dzien: null },
          { r: 150000, kontr: 9, cena: 1125, promo: 225, cel: 4500, dd: 1000, dzien: null }
        ] },
      { nazwa: "Fundamental", dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 30% dziennie", konsFunded: true, minDni: "3", szybka: false,
        uwaga: "Cena przy płatności jednorazowej, bez opłaty aktywacyjnej. W abonamencie aktywacja konta CASH kosztuje 149–169 USD.",
        konta: [
          { r: 50000, kontr: 10, cena: 580, promo: 116, cel: 4000, dd: 2500, dzien: null },
          { r: 100000, kontr: 14, cena: 723, promo: 145, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, kontr: 17, cena: 863, promo: 173, cel: 9000, dd: 4500, dzien: null }
        ] },
      { nazwa: "Premium", noc: "tak, także przez weekend", dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 30% dziennie", konsFunded: true, minDni: "1", szybka: false, split: "75–100%",
        wyplata: "Co 5 dni, limit 2 000–2 750 USD na cykl",
        uwaga: "Pozycje można trzymać przez noc i weekend. Cena przy płatności jednorazowej, bez opłaty aktywacyjnej. W abonamencie aktywacja konta CASH kosztuje 149–169 USD.",
        konta: [
          { r: 50000, kontr: 10, cena: 723, promo: 145, cel: 4000, dd: 2500, dzien: null },
          { r: 100000, kontr: 14, cena: 900, promo: 180, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, kontr: 17, cena: 1123, promo: 225, cel: 9000, dd: 4500, dzien: null }
        ] }
    ]
  },
  {
    nazwa: "The5ers Futures", logo: "assets/logos/the5ers.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME (ES, NQ, CL, GC i inne) oraz micro futures na akcje", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Akcje"],
    wyplata: "Po 5 dniach z zyskiem 100–150 USD+, max 5 wypłat", metoda: "Brak danych",
    plusy: "Niska cena, zwrot opłaty przy 3. wypłacie, handel na newsach", minusy: "Tylko konta 25K i 50K, konsystencja 40% w funded",
    trustpilot: "https://www.trustpilot.com/review/the5ers.com",
    zweryfikowano: "2027-01-01", kod: "NKFQZP3GU", rabat: "5% zniżki", partner: true, link: "https://www.the5ers.com/?afmc=1jxr",
    newsy: "bez ograniczeń", noc: "nie, zamknij pozycje 10 minut przed końcem sesji (22:50)", nieakt: "konto zamyka się po 14 dniach bez transakcji",
    plany: [
      { nazwa: "DayTrade", promoKod: "2027", promoWar: "20% na wszystkie programy. To kod firmy, użyj go zamiast naszego kodu na 5%.", promoDo: "2027-01-07T00:00:00Z", zwrot: "Z trzecią wypłatą", limitDni: 0, dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 40%", konsFunded: true, minDni: "5 dni z zyskiem", szybka: false, split: "80%",
        uwaga: "Dzień z zyskiem to min. 100 USD (25K) lub 150 USD (50K). W funded dzienna pauza po stracie 600 lub 1 250 USD.",
        konta: [
          { r: 25000, kontr: 2, cena: 57, promo: 45.6, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, kontr: 4, cena: 97, promo: 77.6, cel: 3000, dd: 2000, dzien: null }
        ] },
      { nazwa: "Swing", promoKod: "2027", promoWar: "20% na wszystkie programy. To kod firmy, użyj go zamiast naszego kodu na 5%.", promoDo: "2027-01-07T00:00:00Z", zwrot: "Z trzecią wypłatą", limitDni: 0, dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 40%", konsFunded: true, minDni: "5 dni z zyskiem", szybka: false, split: "80%",
        noc: "tak, do 1 mini lub 10 mikro, ale nie przez weekend",
        uwaga: "Te same zasady co DayTrade, ale przez noc możesz trzymać do 1 kontraktu mini lub 10 mikro. Przez weekend nie wolno. Dzień z zyskiem to min. 100 USD (25K) lub 150 USD (50K). W funded dzienna pauza po stracie 600 lub 1 250 USD.",
        konta: [
          { r: 25000, kontr: 2, cena: 67, promo: 53.6, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, kontr: 4, cena: 117, promo: 93.6, cel: 3000, dd: 2000, dzien: null }
        ] }
    ]
  },
  {
    nazwa: "E8 Futures", logo: "assets/logos/e8-futures.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME (ES, NQ, CL, GC i inne)", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Krypto"],
    wyplata: "Na żądanie, pierwsza najwcześniej po 3 dniach, max 4 wypłaty", metoda: "Rise (przelew lub krypto), WorkMarket",
    plusy: "Bez opłaty aktywacyjnej, ewaluacja możliwa w 1 dzień", minusy: "Konsystencja 35%, max 4 wypłaty z konta",
    trustpilot: "https://www.trustpilot.com/review/e8markets.com",
    zweryfikowano: "2027-01-01", kod: "", rabat: "", link: "https://e8futures.com",
    promoKod: "E8", promoWar: "Firma nie podaje daty końca.",
    newsy: "bez ograniczeń", noc: "nie, zamknij pozycje przed 22:10", nieakt: "konto zamyka się po 7 dniach bez transakcji",
    plany: [
      { nazwa: "Signature", limitDni: 0, dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 35%", konsFunded: true, minDni: "0", szybka: false, split: "80%",
        wyplata: "Kolejne po 5 dniach z zyskiem, limit 1 000–3 495 USD, max 4 wypłaty",
        uwaga: "W funded dzienna pauza po stracie 500 / 1 000 / 2 000 / 3 000 USD. Przed wypłatą na koncie musi zostać bufor równy drawdownowi.",
        konta: [
          { r: 25000, kontr: 2, cena: 120, promo: 90, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, kontr: 4, cena: 170, promo: 128, cel: 3000, dd: 2000, dzien: null },
          { r: 100000, kontr: 8, cena: 280, promo: 210, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, kontr: 12, cena: 450, promo: 338, cel: 9000, dd: 4000, dzien: null }
        ] }
    ]
  },
  {
    nazwa: "Vest Markets", logo: "assets/logos/vest.png", kat: "futures", typ: "Kontrakty bezterminowe na indeksy",
    instrumenty: "Kontrakty bezterminowe (perpetuals) na S&P 500, Nasdaq 100, Dow Jones i Russell 2000 (24/5)", rynki: ["Indeksy"],
    cechy: ["Wypłata na żądanie", "Handel 24/5"],
    wyplata: "Na żądanie, do 24 h, bez limitu", metoda: "Tylko USDC (Base/Arbitrum)",
    plusy: "Brak konsystencji i limitów wypłat, handel 24/5", minusy: "Tylko indeksy US, wypłaty w krypto, brak licencji, krótka historia",
    trustpilot: "https://www.trustpilot.com/review/vestmarkets.com",
    zweryfikowano: "2027-01-01", kod: "HJEDGDECAPITAL", rabat: "2,5% zniżki", partner: true, link: "https://next.vestmarkets.com/r/hjedgdecapital",
    plany: [
      { nazwa: "1-Step", dd: "statyczny", ddOpis: "Statyczny, od equity", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: true, split: "70–95%",
        uwaga: "Cel i drawdown wybierasz przy zakupie, co zmienia cenę. Podziały zysku 70–95%.",
        konta: [
          { r: 5000, cena: 90, cel: "5–20%", dd: "6–8%", dzien: "opcjonalny" },
          { r: 10000, cena: 180, cel: "5–20%", dd: "6–8%", dzien: "opcjonalny" },
          { r: 25000, cena: 430, cel: "5–20%", dd: "6–8%", dzien: "opcjonalny" },
          { r: 50000, cena: 850, cel: "5–20%", dd: "6–8%", dzien: "opcjonalny" },
          { r: 100000, cena: 1790, cel: "5–20%", dd: "6–8%", dzien: "opcjonalny" }
        ] },
      { nazwa: "Instant", dd: "statyczny", ddOpis: "Statyczny, od equity", kons: "– / brak", konsFunded: false, minDni: "–", szybka: true, split: "95%",
        uwaga: "Konto od razu funded. Drawdown równy opłacie, podział zysku 95%.",
        konta: [
          { r: 5000, cena: 200, cel: "bez ewaluacji", dd: "4%", dzien: null },
          { r: 10000, cena: 400, cel: "bez ewaluacji", dd: "4%", dzien: null },
          { r: 25000, cena: 1000, cel: "bez ewaluacji", dd: "4%", dzien: null },
          { r: 50000, cena: 2000, cel: "bez ewaluacji", dd: "4%", dzien: null },
          { r: 100000, cena: 4000, cel: "bez ewaluacji", dd: "4%", dzien: null }
        ] }
    ]
  },
  {
    nazwa: "MyFundedFutures", logo: "assets/logos/mffu.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME (ES, NQ, CL, GC, waluty, towary rolne i mikro na Bitcoina i Ethereum). Srebro, miedź, platyna i gaz są czasowo zablokowane", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Krypto"],
    cechy: ["Bez opłaty aktywacyjnej"],
    wyplata: "Zależnie od planu, rozpatrzenie w 6–12 godzin roboczych", metoda: "Rise, stamtąd przelew lub krypto",
    plusy: "Bez opłaty aktywacyjnej, Rapid z codziennymi wypłatami i podziałem 90%", minusy: "W Rapid drawdown w funded przesuwa się w ciągu dnia, przed pierwszą wypłatą trzeba zbudować bufor",
    trustpilot: "https://www.trustpilot.com/review/myfundedfutures.com",
    zweryfikowano: "2027-01-01", kod: "", rabat: "", link: "https://myfundedfutures.com",
    promoKod: "CLUB", promoWar: "40% na każdy plan. Nowym klientom firma obiecuje 50% na pierwszą ewaluację. Firma nie podaje daty końca.",
    newsy: "w ewaluacji bez ograniczeń, w funded nie wolno handlować na najważniejszych danych (Tier 1)", noc: "nie, zamknij pozycje przed 22:10", nieakt: "konto zamyka się po 7 dniach bez transakcji",
    plany: [
      { nazwa: "Rapid", limitDni: 0, dd: "trailing", ddOpis: "Trailing EOD, w funded intraday", kons: "50% / brak", konsFunded: false, minDni: "2", szybka: true, split: "90%",
        wyplata: "Codziennie, od 500 USD, po zbudowaniu bufora 1 100 / 2 100 / 3 100 / 4 600 USD",
        uwaga: "W funded drawdown liczy się od najwyższego equity w ciągu dnia i zatrzymuje się na +100 USD. Jest też tańsza wersja z dziennym limitem straty.",
        konta: [
          { r: 25000, kontr: 3, cena: 145, promo: 87, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, kontr: 4, cena: 209, promo: 125, cel: 3000, dd: 2000, dzien: null },
          { r: 100000, kontr: 8, cena: 356, promo: 214, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, kontr: 10, cena: 463, promo: 278, cel: 9000, dd: 4500, dzien: null }
        ] },
      { nazwa: "Rapid EOD", limitDni: 0, dd: "trailing", ddOpis: "Trailing EOD", kons: "30% / brak", konsFunded: false, minDni: "4", szybka: true, split: "90%",
        wyplata: "Codziennie, od 500 USD, po zbudowaniu bufora 1 100 / 2 100 USD",
        uwaga: "Drawdown przesuwa się tylko na koniec dnia, także w funded, i zatrzymuje się na +100 USD.",
        konta: [
          { r: 25000, kontr: 2, cena: 162, promo: 97, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, kontr: 3, cena: 275, promo: 165, cel: 3000, dd: 2000, dzien: null }
        ] },
      { nazwa: "Builder", limitDni: 0, newsy: "bez ograniczeń", dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 50%", konsFunded: true, minDni: "1", szybka: true, split: "80%",
        wyplata: "Co 48 godzin, po zbudowaniu bufora, limit 1 000 / 2 000 / 3 000 / 4 500 USD, max 5 wypłat",
        uwaga: "Limit dzienny jest miękki, czyli wstrzymuje handel tylko na ten dzień. Konto 50K z drawdownem 1 500 USD jest tańsze. Po 5. wypłacie firma przenosi Cię na konto live.",
        konta: [
          { r: 25000, kontr: 2, cena: 105, promo: 63, cel: 1500, dd: 1000, dzien: 600 },
          { r: 50000, kontr: 4, cena: 153, promo: 92, cel: 3000, dd: 2000, dzien: 1000 },
          { r: 100000, kontr: 6, cena: 282, promo: 169, cel: 6000, dd: 3000, dzien: 1750 },
          { r: 150000, kontr: 9, cena: 398, promo: 239, cel: 9000, dd: 4500, dzien: 2500 }
        ] },
      { nazwa: "Pro", limitDni: 0, dd: "trailing", ddOpis: "Trailing EOD", kons: "50% / brak", konsFunded: false, minDni: "2", szybka: false, split: "80%",
        wyplata: "Po 14 dniach od pierwszej transakcji, od 1 000 USD, po zbudowaniu bufora 2 100 / 3 100 / 4 600 USD",
        uwaga: "Pierwsza wypłata to max 60% zysku. Potem drawdown staje w miejscu na +100 USD.",
        konta: [
          { r: 50000, kontr: 3, cena: 265, promo: 159, cel: 3000, dd: 2000, dzien: null },
          { r: 100000, kontr: 6, cena: 401, promo: 241, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, kontr: 9, cena: 557, promo: 334, cel: 9000, dd: 4500, dzien: null }
        ] },
      { nazwa: "Signature", tylkoMikro: true, limitDni: 0, newsy: "bez ograniczeń", dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: true, split: "80–95%",
        wyplata: "Na żądanie, od 100 USD (5K) lub 250 USD (10K i 20K), bez bufora",
        uwaga: "Tylko mikro: 5, 10 lub 20 kontraktów. Podział 90% i 95% to płatne dodatki. W funded obowiązuje dzienny limit zysku 2 500 / 5 000 / 10 000 USD, zawieszony do 7.01.2027.",
        konta: [
          { r: 5000, kontr: 0.5, cena: 125, promo: 75, cel: 500, dd: 250, dzien: null },
          { r: 10000, kontr: 1, cena: 233, promo: 140, cel: 1000, dd: 500, dzien: null },
          { r: 20000, kontr: 2, cena: 467, promo: 280, cel: 2000, dd: 1000, dzien: null }
        ] }
    ]
  },

  /* ---------------- CFD I KRYPTO ---------------- */
  {
    nazwa: "FTMO", logo: "assets/logos/ftmo.png", kat: "cfd", typ: "CFD", waluta: "EUR",
    instrumenty: "CFD: forex, indeksy, surowce, metale, krypto, akcje", rynki: ["Forex", "Indeksy", "Surowce", "Metale", "Krypto", "Akcje"],
    wyplata: "Pierwsza po 14 dniach od pierwszej transakcji", metoda: "Przelew, Visa Direct / Mastercard Send, Skrill, krypto",
    plusy: "Najdłużej działająca marka, szeroka lista instrumentów", minusy: "14 dni do pierwszej wypłaty",
    trustpilot: "https://www.trustpilot.com/review/ftmo.com",
    zweryfikowano: "2027-01-01", kod: "", rabat: "", bezKodu: true, link: "https://ftmo.com",
    plany: [
      { nazwa: "2-Step", zwrot: "Z pierwszą wypłatą", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak / brak", konsFunded: false, minDni: "4 na etap", szybka: false, skalowanie: true, split: "80–90%",
        uwaga: "Opłata wraca przy pierwszej wypłacie. Startujesz od 80% zysku, a 90% jest w Scaling Plan i Premium Programme. Tylko tu wybierzesz konto Swing, bez ograniczeń na newsach i w weekend.",
        promoWar: "Tylko jeśli nie masz teraz aktywnego Challenge 2-Step 100K. Bez kodu, FTMO nie podaje daty końca.",
        celPct: [10, 5], ddPct: 10, dzienPct: 5,
        konta: [ { r: 10000, cena: 89 }, { r: 25000, cena: 250 }, { r: 50000, cena: 345 }, { r: 100000, cena: 540, promo: 439 }, { r: 200000, cena: 1080 } ] },
      { nazwa: "1-Step", dd: "trailing", ddOpis: "Trailing EOD", kons: "50% / 50%", konsFunded: true, minDni: "0 (w praktyce 2)", szybka: false, skalowanie: true, split: "90%",
        uwaga: "Opłata nie podlega zwrotowi.",
        promoWar: "Tylko jeśli nie masz teraz aktywnego Challenge 1-Step 100K. Bez kodu, FTMO nie podaje daty końca.",
        celPct: [10], ddPct: 10, dzienPct: 3,
        konta: [ { r: 10000, cena: 79 }, { r: 25000, cena: 199 }, { r: 50000, cena: 319 }, { r: 100000, cena: 499, promo: 399 }, { r: 200000, cena: 999 } ] },
      { nazwa: "Instant", dd: "trailing", ddOpis: "Trailing od salda, w ciągu dnia", kons: "– / 30%", konsFunded: true, minDni: "–", szybka: false, split: "90%",
        uwaga: "Konto od razu funded, bez ewaluacji. Opłata nie podlega zwrotowi, konto się nie skaluje, a wypłata nie resetuje limitu straty.",
        celPct: [], ddPct: 10, dzienPct: 3,
        konta: [ { r: 5000, cena: 169 }, { r: 10000, cena: 339 }, { r: 25000, cena: 749 }, { r: 50000, cena: 1499 }, { r: 100000, cena: 2999 } ] }
    ]
  },
  {
    nazwa: "FundedNext", logo: "assets/logos/fundednext.png", kat: "cfd", typ: "CFD",
    instrumenty: "CFD: forex, indeksy, surowce, metale, krypto", rynki: ["Forex", "Indeksy", "Surowce", "Metale", "Krypto"],
    wyplata: "Zależnie od planu", metoda: "USDT, USDC, Confirmo, Rise",
    plusy: "Duży wybór planów i rozmiarów", minusy: "Limit szybkich transakcji: mniej niż 30% pozycji zamkniętych w 30 s",
    trustpilot: "https://www.trustpilot.com/review/fundednext.com",
    zweryfikowano: "2027-01-01", kod: "EDGECAP", rabat: "aktualna promocja FundedNext", partner: true, link: "https://fundednext.com/?fpr=EDGECAP",
    plany: [
      { nazwa: "Stellar 2-Step", zwrot: "Z pierwszą wypłatą", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak danych", konsFunded: false, minDni: "5 na etap", szybka: false, skalowanie: true,
        celPct: [8, 5], ddPct: 10, dzienPct: 5,
        konta: [ { r: 6000, cena: 59.99 }, { r: 15000, cena: 119.99 }, { r: 25000, cena: 199.99 }, { r: 50000, cena: 299.99 }, { r: 100000, cena: 549.99 }, { r: 200000, cena: 1099.99 } ] },
      { nazwa: "Stellar 1-Step", zwrot: "Z trzecią wypłatą (zakupy od 12 stycznia 2026)", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak danych", konsFunded: false, minDni: "2", szybka: false, skalowanie: true,
        celPct: [10], ddPct: 6, dzienPct: 3,
        konta: [ { r: 6000, cena: 65.99 }, { r: 15000, cena: 129.99 }, { r: 25000, cena: 219.99 }, { r: 50000, cena: 329.99 }, { r: 100000, cena: 569.99 }, { r: 200000, cena: 1099.99 } ] },
      { nazwa: "Stellar Lite", zwrot: "Z trzecią wypłatą", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak danych", konsFunded: false, minDni: "2", szybka: false, skalowanie: true,
        celPct: [8, 4], ddPct: 8, dzienPct: 4,
        konta: [ { r: 5000, cena: 32.99 }, { r: 10000, cena: 59.99 }, { r: 25000, cena: 139.99 }, { r: 50000, cena: 229.99 }, { r: 100000, cena: 399.99 }, { r: 200000, cena: 798.99 } ] }
    ]
  },
  {
    nazwa: "The5ers", logo: "assets/logos/the5ers.png", kat: "cfd", typ: "CFD",
    instrumenty: "CFD: forex, metale, indeksy, surowce, krypto", rynki: ["Forex", "Indeksy", "Surowce", "Metale", "Krypto"],
    wyplata: "Co 14 dni, od 150 USD", metoda: "Rise lub krypto (prowizja 2%), przelew (3% i koszty banku)",
    plusy: "Statyczny drawdown we wszystkich programach, konta od 19 USD", minusy: "Podział zysku od 50% w Hyper Growth i Bootcamp, limity wypłat na dużych kontach",
    trustpilot: "https://www.trustpilot.com/review/the5ers.com",
    zweryfikowano: "2027-01-01", kod: "NKFQZP3GU", rabat: "5% zniżki", partner: true, link: "https://www.the5ers.com/?afmc=1jxr",
    plany: [
      { nazwa: "High Stakes (2-Step)", promoKod: "2027", promoWar: "20% na wszystkie programy. To kod firmy, użyj go zamiast naszego kodu na 5%.", promoDo: "2027-01-07T00:00:00Z", zwrot: "W kredytach The5ers na kolejne konta: 10% po etapie 1, 20% po etapie 2, 70% z pierwszą wypłatą", dd: "statyczny", ddOpis: "Statyczny", kons: "Firma nie podaje", konsFunded: false, minDni: "3 dni z zyskiem na etap", szybka: false, skalowanie: true, split: "80–100%", limitDni: 0,
        wyplata: "Co 14 dni, od 150 USD. Limit 3 000 USD na koncie 50K i 4 000 USD na 100K",
        newsy: "bez zleceń 2 minuty przed i po ważnym newsie", noc: "tak, także przez weekend", nieakt: "konto wygasa po 30 dniach bez transakcji",
        uwaga: "Bez zleceń 2 minuty przed i po ważnym newsie. Zasady planu nie wymieniają konsystencji, ale firma pisze, że część kont ma limit 30% lub 50%. Zapytaj ją przed zakupem.",
        celPct: [10, 5], ddPct: 10, dzienPct: 5,
        konta: [ { r: 2500, cena: 19, promo: 15.2 }, { r: 5000, cena: 35, promo: 28 }, { r: 10000, cena: 69, promo: 55.2 }, { r: 25000, cena: 176, promo: 140.8 },
                 { r: 50000, cena: 249, promo: 199.2, ddPct: 8, dzienPct: 4 }, { r: 100000, cena: 405, promo: 324, ddPct: 8, dzienPct: 4 } ] },
      { nazwa: "High Stakes Classic (2-Step)", promoKod: "2027", promoWar: "20% na wszystkie programy. To kod firmy, użyj go zamiast naszego kodu na 5%.", promoDo: "2027-01-07T00:00:00Z", dd: "statyczny", ddOpis: "Statyczny", kons: "Firma nie podaje", konsFunded: false, minDni: "3 dni z zyskiem na etap", szybka: false, skalowanie: true, split: "80–100%", limitDni: 0,
        wyplata: "Co 14 dni, od 150 USD. Limit 3 000 USD na koncie 50K i 4 000 USD na 100K",
        newsy: "bez zleceń 2 minuty przed i po ważnym newsie", noc: "tak, także przez weekend", nieakt: "konto wygasa po 30 dniach bez transakcji",
        uwaga: "Droższa wersja High Stakes z niższym celem w pierwszym etapie. Bez zleceń 2 minuty przed i po ważnym newsie. Zasady planu nie wymieniają konsystencji, ale firma pisze, że część kont ma limit 30% lub 50%. Zapytaj ją przed zakupem.",
        celPct: [8, 5], ddPct: 10, dzienPct: 5,
        konta: [ { r: 2500, cena: 22, promo: 17.6 }, { r: 5000, cena: 39, promo: 31.2 }, { r: 10000, cena: 78, promo: 62.4 }, { r: 25000, cena: 195, promo: 156 },
                 { r: 50000, cena: 279, promo: 223.2, ddPct: 8, dzienPct: 4 }, { r: 100000, cena: 455, promo: 364, ddPct: 8, dzienPct: 4 } ] },
      { nazwa: "Hyper Growth (1-Step)", promoKod: "2027", promoWar: "20% na wszystkie programy. To kod firmy, użyj go zamiast naszego kodu na 5%.", promoDo: "2027-01-07T00:00:00Z", dd: "statyczny", ddOpis: "Statyczny", kons: "Firma nie podaje", konsFunded: false, minDni: "0", szybka: false, skalowanie: true, split: "50–100%", limitDni: 0,
        newsy: "dozwolone, bez zleceń po obu stronach rynku", noc: "tak, także przez weekend", nieakt: "konto wygasa po 30 dniach bez transakcji",
        uwaga: "Limit dzienny wstrzymuje handel do końca dnia, ale nie zamyka konta. Podział zysku zaczyna się od 50%, a po pierwszym skalowaniu wynosi 75%. Zasady planu nie wymieniają konsystencji, ale firma pisze, że część kont ma limit 30% lub 50%. Zapytaj ją przed zakupem.",
        celPct: [10], ddPct: 6, dzienPct: 3,
        konta: [ { r: 5000, cena: 260, promo: 208 }, { r: 10000, cena: 450, promo: 360 }, { r: 20000, cena: 850, promo: 680 } ] },
      { nazwa: "Pro Growth (1-Step)", promoKod: "2027", promoWar: "20% na wszystkie programy. To kod firmy, użyj go zamiast naszego kodu na 5%.", promoDo: "2027-01-07T00:00:00Z", dd: "statyczny", ddOpis: "Statyczny", kons: "Firma nie podaje", konsFunded: false, minDni: "3 dni z zyskiem", szybka: false, skalowanie: true, split: "75–100%", limitDni: 0,
        newsy: "dozwolone, bez zleceń po obu stronach rynku", noc: "tak, także przez weekend", nieakt: "konto wygasa po 30 dniach bez transakcji",
        uwaga: "Przekroczenie limitu dziennego zamyka konto. Zasady planu nie wymieniają konsystencji, ale firma pisze, że część kont ma limit 30% lub 50%. Zapytaj ją przed zakupem.",
        celPct: [10], ddPct: 6, dzienPct: 3,
        konta: [ { r: 5000, cena: 52, promo: 41.6 }, { r: 10000, cena: 98, promo: 78.4 }, { r: 20000, cena: 189, promo: 151.2 }, { r: 50000, cena: 329, promo: 263.2 } ] },
      { nazwa: "Bootcamp (3-Step)", promoKod: "2027", promoWar: "20% na wszystkie programy. To kod firmy, użyj go zamiast naszego kodu na 5%.", promoDo: "2027-01-07T00:00:00Z", dd: "statyczny", ddOpis: "Statyczny", kons: "Firma nie podaje", konsFunded: false, minDni: "0", szybka: false, skalowanie: true, split: "50–100%", limitDni: 0,
        noc: "tak, także przez weekend", nieakt: "konto zamyka się po 30 dniach bez transakcji",
        uwaga: "Trzy etapy na mniejszych kontach, a pełny rozmiar dostajesz dopiero w funded. Drawdown to 5% konta w każdym etapie i 4% w funded. Limit dzienny działa tylko w funded i wstrzymuje handel do końca dnia. Zasady planu nie wymieniają konsystencji, ale firma pisze, że część kont ma limit 30% lub 50%. Zapytaj ją przed zakupem.",
        celPct: [6, 6, 6], ddEwalPct: 5, ddPct: 4, dzienPct: 3,
        konta: [ { r: 20000, etapy: [5000, 10000, 15000], cena: 22, promo: 17.6, aktywacja: 50 }, { r: 100000, etapy: [25000, 50000, 75000], cena: 95, promo: 76, aktywacja: 205 }, { r: 250000, etapy: [100000, 150000, 200000], cena: 225, promo: 180, aktywacja: 350 } ] },
      { nazwa: "Winter Plan (2-Step)", promoKod: "2027", promoWar: "20% na wszystkie programy. To kod firmy, użyj go zamiast naszego kodu na 5%.", promoDo: "2027-01-07T00:00:00Z", dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / 50%", konsFunded: true, minDni: "1", szybka: false, split: "80–100%", limitDni: 0,
        wyplata: "Co 14 dni, limit do 1 500 USD (50K) lub 3 000 USD (100K)",
        uwaga: "Oferta sezonowa. Konto się nie skaluje, a limit wypłaty i podział zysku rosną z liczbą dni z zyskiem.",
        celPct: [10, 5], ddPct: 10, dzienPct: 3,
        konta: [ { r: 50000, cena: 89, promo: 71.2 }, { r: 100000, cena: 139, promo: 111.2 } ] },
      { nazwa: "Summer Plan (1-Step)", promoKod: "2027", promoWar: "20% na wszystkie programy. To kod firmy, użyj go zamiast naszego kodu na 5%.", promoDo: "2027-01-07T00:00:00Z", dd: "statyczny", ddOpis: "Statyczny", kons: "50% / 50%", konsFunded: true, minDni: "1", szybka: false, skalowanie: true, split: "75%", limitDni: 0,
        wyplata: "Od 250 USD, limit 1 000 USD (50K) lub 2 000 USD (100K) na wypłatę",
        newsy: "bez zleceń 2 minuty przed i po ważnym newsie",
        uwaga: "Oferta sezonowa, wciąż w sprzedaży. Bez zleceń 2 minuty przed i po ważnym newsie.",
        celPct: [10], ddPct: 6, dzienPct: 3,
        konta: [ { r: 50000, cena: 179, promo: 143.2 }, { r: 100000, cena: 249, promo: 199.2 } ] },
      { nazwa: "Summer Plan (2-Step)", promoKod: "2027", promoWar: "20% na wszystkie programy. To kod firmy, użyj go zamiast naszego kodu na 5%.", promoDo: "2027-01-07T00:00:00Z", dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / 50%", konsFunded: true, minDni: "1", szybka: false, skalowanie: true, split: "80%", limitDni: 0,
        wyplata: "Od 250 USD, limit 1 000 USD (50K), 2 000 USD (100K) lub 3 000 USD (200K) na wypłatę",
        newsy: "bez zleceń 2 minuty przed i po ważnym newsie",
        uwaga: "Oferta sezonowa, wciąż w sprzedaży. Wersja z celem 8% w pierwszym etapie kosztuje 119, 199 i 399 USD. Bez zleceń 2 minuty przed i po ważnym newsie.",
        celPct: [10, 5], ddPct: 10, dzienPct: 3,
        konta: [ { r: 50000, cena: 99, promo: 79.2 }, { r: 100000, cena: 149, promo: 119.2 }, { r: 200000, cena: 299, promo: 239.2 } ] }
    ]
  },
  {
    nazwa: "E8 Markets", logo: "assets/logos/e8-markets.png", kat: "cfd", typ: "CFD i kontrakty bezterminowe",
    instrumenty: "Forex, indeksy, surowce, metale, krypto i akcje (CFD albo kontrakty bezterminowe, do wyboru przy zakupie)", rynki: ["Forex", "Indeksy", "Surowce", "Metale", "Krypto", "Akcje"],
    wyplata: "Zależnie od planu, zwykle ok. 24 h od wniosku", metoda: "Rise (przelew lub krypto), WorkMarket",
    plusy: "Konta od 2K do 500K, Pro i Classic z codziennymi wypłatami bez konsystencji", minusy: "Brak wypłat w weekendy, twardy limit dzienny",
    trustpilot: "https://www.trustpilot.com/review/e8markets.com",
    zweryfikowano: "2027-01-01", kod: "", rabat: "", link: "https://e8markets.com",
    plany: [
      { nazwa: "E8 One (1-Step)", promoKod: "E8", promoWar: "Firma nie podaje daty końca.", dd: "trailing", ddOpis: "Trailing od zamkniętych zysków", kons: "Brak / 40%", konsFunded: true, minDni: "0", szybka: false, split: "80–100%",
        wyplata: "Pierwsza po 3 dniach, potem na żądanie",
        uwaga: "Dane dla ustawienia domyślnego z podziałem 80%. Drawdown i podział zysku wybierasz przy zakupie, co zmienia cenę.",
        celPct: [9], ddPct: 6, dzienPct: 4,
        konta: [ { r: 5000, cena: 48, promo: 46 }, { r: 10000, cena: 88, promo: 84 }, { r: 25000, cena: 188, promo: 179 }, { r: 50000, cena: 288, promo: 274 }, { r: 100000, cena: 488, promo: 464 }, { r: 200000, cena: 798, promo: 759 }, { r: 400000, cena: 1598, promo: 1519 }, { r: 500000, cena: 1998, promo: 1899 } ] },
      { nazwa: "E8 Pro (1-Step)", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: true, split: "80–100%",
        wyplata: "Codziennie, przy zysku min. 1%",
        uwaga: "W funded dziennie liczy się zysk do 2% konta, a wypłacić możesz połowę zysku. Podział 80% lub 100% wybierasz przy zakupie.",
        celPct: [8], ddPct: 8, dzienPct: 2.5,
        konta: [ { r: 5000, cena: 32 }, { r: 10000, cena: 68 }, { r: 25000, cena: 148 }, { r: 50000, cena: 228 }, { r: 100000, cena: 488 }, { r: 200000, cena: 998 }, { r: 400000, cena: 2098 }, { r: 500000, cena: 2598 } ] },
      { nazwa: "E8 Classic (1-Step)", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: true, split: "80–90%",
        wyplata: "Codziennie, od 100 USD zysku",
        uwaga: "Wersja z limitem dziennym 2%. Bez niego cena jest wyższa.",
        celPct: [8], ddPct: 4, dzienPct: 2,
        konta: [ { r: 2000, cena: 29 }, { r: 5000, cena: 59 }, { r: 10000, cena: 119 }, { r: 25000, cena: 229 }, { r: 50000, cena: 449 } ] },
      { nazwa: "E8 Pro Perps (1-Step)", rynek: "perps", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: true, split: "80%",
        wyplata: "Codziennie, przy zysku min. 1%. Wypłacasz połowę zysku, reszta zostaje jako bufor",
        uwaga: "Kontrakty bezterminowe na giełdzie Hyperliquid, platforma E8 Terminal. Opłata nie podlega zwrotowi.",
        celPct: [6], ddPct: 6, dzienPct: 2.5,
        konta: [ { r: 5000, cena: 28 }, { r: 10000, cena: 58 }, { r: 25000, cena: 138 }, { r: 50000, cena: 218 }, { r: 100000, cena: 468 }, { r: 200000, cena: 948 } ] }
    ]
  },
  {
    nazwa: "Breakout", logo: "assets/logos/breakout.png", kat: "cfd", typ: "Kontrakty bezterminowe",
    cechy: ["Należy do Krakena"],
    instrumenty: "Kontrakty bezterminowe (perpetuals): ponad 60 krypto, Nasdaq 100 i S&P 500, 16 akcji (np. Nvidia, Apple, Tesla), złoto, srebro, miedź, ropa i gaz. Dźwignia do 10x, zależnie od instrumentu", rynki: ["Krypto", "Indeksy", "Akcje", "Surowce", "Metale"],
    wyplata: "Na żądanie, zwykle do 24 h", metoda: "Na konto Kraken",
    plusy: "Statyczny drawdown, brak konsystencji i limitów zysku, handel 24/7", minusy: "Brak forexu, dźwignia od 2x na mniejszych krypto, bezzwrotna opłata",
    trustpilot: "https://www.trustpilot.com/review/breakoutprop.com",
    zweryfikowano: "2027-01-01", kod: "", rabat: "", link: "https://www.kraken.com/breakout",
    plany: [
      { nazwa: "Starter (1-Step)", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: true, split: "80–90%",
        celPct: [10], ddPct: 6, dzienPct: 3,
        konta: [ { r: 5000, cena: 45 }, { r: 10000, cena: 85 }, { r: 25000, cena: 215 }, { r: 50000, cena: 400 }, { r: 100000, cena: 800 } ] },
      { nazwa: "Intermediate (1-Step)", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: true, split: "80–90%",
        celPct: [12], ddPct: 5, dzienPct: 3,
        konta: [ { r: 5000, cena: 33 }, { r: 10000, cena: 65 }, { r: 25000, cena: 150 }, { r: 50000, cena: 280 }, { r: 100000, cena: 545 }, { r: 200000, cena: 1090 } ] },
      { nazwa: "Advanced (1-Step)", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: true, split: "80–90%",
        celPct: [9], ddPct: 3, dzienPct: 3,
        konta: [ { r: 5000, cena: 20 }, { r: 10000, cena: 40 }, { r: 25000, cena: 95 }, { r: 50000, cena: 180 }, { r: 100000, cena: 330 }, { r: 200000, cena: 660 } ] }
    ]
  },
  {
    nazwa: "FundingPips", logo: "assets/logos/fundingpips.png", kat: "cfd", typ: "CFD",
    instrumenty: "CFD: forex, indeksy, metale, surowce energetyczne, BTC i ETH", rynki: ["Forex", "Indeksy", "Surowce", "Metale", "Krypto"],
    wyplata: "Zależnie od planu, firma rozpatruje wniosek w 1–3 dni robocze", metoda: "USDT lub USDC (ERC-20), karta, Rise lub przelew (od 500 USD)",
    plusy: "Konta od 29 USD, statyczny drawdown do 12%, bez limitu czasu", minusy: "W funded weekend tylko z płatnym dodatkiem Swing, ograniczenia przy newsach",
    trustpilot: "https://www.trustpilot.com/review/fundingpips.com",
    zweryfikowano: "2026-12-28", kod: "", rabat: "", bezKodu: true, zrodla: "niezależnych porównań z grudnia 2026, a nie materiałów firmy", link: "https://fundingpips.com",
    newsy: "w ewaluacji bez ograniczeń, w funded firma może odliczyć zysk z transakcji przy ważnych newsach", noc: "w ewaluacji tak, w funded tylko z dodatkiem Swing (+10% ceny)", nieakt: "konto zamyka się po 30 dniach bez zamkniętej transakcji",
    plany: [
      { nazwa: "2-Step Standard", zwrot: "Z czwartą wypłatą", limitDni: 0, dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / brak", konsFunded: false, minDni: "3 na etap", szybka: false, split: "60–100%",
        wyplata: "Co tydzień (60% zysku), co 14 dni (80%) albo na żądanie (100%, wtedy konsystencja 35%)",
        uwaga: "Jest też tańsza wersja z limitem dziennym 3%, bez minimum dni, np. 50K za 288 USD.",
        celPct: [8, 5], ddPct: 10, dzienPct: 5,
        konta: [ { r: 5000, cena: 39 }, { r: 10000, cena: 72 }, { r: 25000, cena: 195 }, { r: 50000, cena: 349 }, { r: 100000, cena: 652 } ] },
      { nazwa: "2-Step Pro", limitDni: 0, dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: false, split: "80–100%",
        wyplata: "Co tydzień (80% zysku) albo na żądanie (100%, wtedy konsystencja 35%)",
        uwaga: "Opłata nie podlega zwrotowi.",
        celPct: [6, 6], ddPct: 6, dzienPct: 3,
        konta: [ { r: 5000, cena: 29 }, { r: 10000, cena: 55 }, { r: 25000, cena: 145 }, { r: 50000, cena: 249 }, { r: 100000, cena: 466 }, { r: 200000, cena: 919 } ] },
      { nazwa: "2-Step Flex", limitDni: 0, dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / brak", konsFunded: false, minDni: "1 na etap", szybka: false, split: "80–100%",
        wyplata: "Co 14 dni (80 lub 95% zysku) albo na żądanie (100%, wtedy konsystencja 35%)",
        uwaga: "Podział 80 lub 95% wybierasz przy zakupie. Przy 95% potrzebujesz 3 dni z zyskiem na etap. Opłata nie podlega zwrotowi.",
        celPct: [10, 8], ddPct: 12, dzienPct: 4,
        konta: [ { r: 5000, cena: 35 }, { r: 10000, cena: 64 }, { r: 25000, cena: 175 }, { r: 50000, cena: 299 }, { r: 100000, cena: 555 } ] },
      { nazwa: "1-Step Flex", limitDni: 0, dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: false, split: "80–100%",
        wyplata: "Co 14 dni (80% zysku) albo na żądanie (100%, wtedy konsystencja 35%)",
        uwaga: "Jest też tańsza wersja z limitem dziennym 2%, np. 50K za 269 USD. Opłata nie podlega zwrotowi.",
        celPct: [12], ddPct: 12, dzienPct: 3,
        konta: [ { r: 5000, cena: 74 }, { r: 10000, cena: 111 }, { r: 25000, cena: 255 }, { r: 50000, cena: 353 }, { r: 100000, cena: 666 } ] },
      { nazwa: "1-Step Labs", limitDni: 0, dd: "trailing", ddOpis: "Trailing EOD", kons: "Firma nie podaje", konsFunded: false, minDni: "0", szybka: true, split: "85%",
        noc: "w ewaluacji tak, w funded nie",
        wyplata: "Codziennie po zysku 3%, limit 1 000 USD na wniosek",
        uwaga: "Eksperymentalna oferta, tylko konto 100K. Limit dzienny to zaledwie 1%, a drawdown przestaje się przesuwać na saldzie startowym.",
        celPct: [5], ddPct: 3, dzienPct: 1,
        konta: [ { r: 100000, cena: 99 } ] },
      { nazwa: "Zero", newsy: "zakaz handlu i trzymania pozycji 10 minut przed i po ważnym newsie", noc: "tak, ale nie przez weekend", dd: "trailing", ddOpis: "Trailing od equity, w ciągu dnia", kons: "– / 15%", konsFunded: true, minDni: "–", szybka: false, split: "95%",
        wyplata: "Co 14 dni, po 7 dniach z zyskiem min. 0,25%. Pierwsze 3% zysku zostaje jako bufor",
        uwaga: "Konto od razu funded, bez ewaluacji. Strata na otwartych pozycjach nie może przekroczyć 1% konta. Opłata nie podlega zwrotowi.",
        celPct: [], ddPct: 5, dzienPct: 3,
        konta: [ { r: 5000, cena: 60 }, { r: 10000, cena: 88 }, { r: 25000, cena: 188 }, { r: 50000, cena: 244 }, { r: 100000, cena: 444 }, { r: 200000, cena: 888 } ] }
    ]
  },
  {
    nazwa: "Maven", logo: "assets/logos/maven.png", kat: "cfd", typ: "CFD",
    instrumenty: "CFD: ok. 39 par walutowych, 15 indeksów, 17 surowców i metali, BTC i ETH", rynki: ["Forex", "Indeksy", "Surowce", "Metale", "Krypto"],
    wyplata: "Co 10 dni roboczych", metoda: "Rise, USDT (BSC) lub USDC (ERC-20)",
    plusy: "Bardzo tanie konta, zwrot opłaty z trzecią wypłatą, pozycje przez weekend", minusy: "Limit wypłat 10 000 USD na 30 dni w większości planów, pierwsza wypłata po 10 dniach roboczych",
    trustpilot: "https://www.trustpilot.com/review/maventrading.com",
    zweryfikowano: "2027-01-01", kod: "", rabat: "", link: "https://maventrading.com",
    promoKod: "DIAMOND", promoWar: "Firma nie podaje daty końca.",
    newsy: "bez otwierania i zamykania pozycji 2 minuty przed i po ważnym newsie", noc: "tak, także przez weekend", nieakt: "min. 1 transakcja co 30 dni", inne: "min. 50% transakcji musi trwać co najmniej 60 sekund",
    plany: [
      { nazwa: "Standard 2-Step", zwrot: "Z trzecią wypłatą", limitDni: 0, dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / brak", konsFunded: false, minDni: "3 dni z zyskiem na etap", szybka: false, split: "80–90%",
        wyplata: "Co 10 dni roboczych, od 20 USD zysku, limit 10 000 USD na 30 dni",
        uwaga: "Dzień z zyskiem to min. 0,5% konta. Podział 90% to płatny dodatek.",
        celPct: [8, 5], ddPct: 8, dzienPct: 4,
        konta: [ { r: 2000, cena: 19, promo: 18.05 }, { r: 5000, cena: 22, promo: 21 }, { r: 10000, cena: 44, promo: 42 }, { r: 20000, cena: 88, promo: 84 }, { r: 50000, cena: 220, promo: 209 }, { r: 100000, cena: 440, promo: 418 } ] },
      { nazwa: "Omo 2-Step", promoKod: "OMO", zwrot: "Z trzecią wypłatą", limitDni: 180, dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / brak", konsFunded: false, minDni: "4 dni z zyskiem na etap", szybka: false, split: "80%",
        newsy: "w ewaluacji bez ograniczeń, w funded zysk z jednego newsa liczy się do 0,5% konta", inne: "każda transakcja musi trwać co najmniej 150 sekund",
        wyplata: "Co 10 dni roboczych, pierwsza do 6% konta, druga do 8%, kolejne bez limitu",
        uwaga: "Na oba etapy masz razem 180 dni. Dzień z zyskiem to min. 0,5% konta.",
        celPct: [6, 8], ddPct: 8, dzienPct: 4,
        konta: [ { r: 2000, cena: 19, promo: 9 }, { r: 5000, cena: 32, promo: 15 }, { r: 10000, cena: 62, promo: 38 }, { r: 20000, cena: 122, promo: 74 }, { r: 50000, cena: 238, promo: 143 }, { r: 100000, cena: 472, promo: 284 } ] },
      { nazwa: "Standard 1-Step", zwrot: "Z trzecią wypłatą", limitDni: 0, dd: "trailing", ddOpis: "Trailing od equity, w ciągu dnia", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: false, split: "80–90%",
        wyplata: "Co 10 dni roboczych, od 20 USD zysku, limit 10 000 USD na 30 dni",
        uwaga: "Drawdown liczy się od najwyższego equity, także od niezrealizowanego zysku. Podział 90% to płatny dodatek.",
        celPct: [8], ddPct: 5, dzienPct: 3,
        konta: [ { r: 2000, cena: 15, promo: 14.25 }, { r: 5000, cena: 19, promo: 18.05 }, { r: 10000, cena: 37, promo: 36 }, { r: 20000, cena: 68, promo: 65 }, { r: 50000, cena: 170, promo: 162 }, { r: 100000, cena: 380, promo: 361 } ] },
      { nazwa: "Static 1-Step", zwrot: "Z trzecią wypłatą", limitDni: 0, dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: false, split: "80%",
        wyplata: "Co 10 dni roboczych, pierwsza do 6% konta, druga do 8%, kolejne bez limitu",
        celPct: [10], ddPct: 5, dzienPct: 3,
        konta: [ { r: 2000, cena: 24, promo: 23 }, { r: 5000, cena: 29, promo: 28 }, { r: 10000, cena: 58, promo: 56 }, { r: 20000, cena: 109, promo: 104 }, { r: 50000, cena: 259, promo: 247 }, { r: 100000, cena: 540, promo: 513 } ] },
      { nazwa: "Standard 3-Step", zwrot: "Z trzecią wypłatą", limitDni: 0, dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: false, split: "80–90%",
        wyplata: "Co 10 dni roboczych, od 20 USD zysku, limit 10 000 USD na 30 dni",
        uwaga: "Trzy etapy po 3%, ale na całe konto masz tylko 3% drawdownu. Podział 90% to płatny dodatek.",
        celPct: [3, 3, 3], ddPct: 3, dzienPct: 2,
        konta: [ { r: 2000, cena: 13, promo: 12.35 }, { r: 5000, cena: 17, promo: 16.15 }, { r: 10000, cena: 38, promo: 37 }, { r: 20000, cena: 76, promo: 73 }, { r: 50000, cena: 190, promo: 181 }, { r: 100000, cena: 299, promo: 285 } ] },
      { nazwa: "Instant", zwrot: "Z trzecią wypłatą", newsy: "bez ograniczeń", dd: "trailing", ddOpis: "Trailing od equity, w ciągu dnia", kons: "– / 20%", konsFunded: true, minDni: "–", szybka: false, split: "80–90%",
        wyplata: "Co 10 dni roboczych, po zysku min. 3% konta, limit 10 000 USD na 30 dni",
        uwaga: "Konto od razu funded, bez ewaluacji. Strata na otwartych pozycjach nie może przekroczyć 1% konta.",
        celPct: [], ddPct: 3, dzienPct: 2,
        konta: [ { r: 2000, cena: 15, promo: 14.25 }, { r: 5000, cena: 19, promo: 18.05 }, { r: 10000, cena: 37, promo: 36 }, { r: 20000, cena: 68, promo: 65 }, { r: 50000, cena: 170, promo: 162 }, { r: 100000, cena: 380, promo: 361 } ] }
    ]
  }
];

// Promocje: plan dziedziczy pola po firmie, a zakończone znikają
window.EC_FIRMS.forEach(function (f) {
  var koniec = function (d) { return !!d && Date.now() >= Date.parse(d); };
  f.plany.forEach(function (p) {
    ["promoKod", "promoWar", "promoDo"].forEach(function (k) { if (p[k] == null && f[k]) p[k] = f[k]; });
    if (koniec(p.promoDo)) { p.konta.forEach(function (a) { delete a.promo; }); delete p.aktywacjaPromo; delete p.promoKod; delete p.promoWar; }
  });
  if (koniec(f.promoDo)) delete f.promoInfo;
});
// dopisek do ceny subskrypcji; promoMies = promocja tylko na pierwszy miesiąc
window.EC_mies = function (p, a) { return !p.abonament ? "" : p.promoMies && a.promo != null ? " za pierwszy miesiąc" : " / mies."; };
// opłata aktywacyjna po zaliczeniu w USD (0 = brak); katalogowa = bez promocji
// czy firma podaje, że w funded nie ma konsystencji (false także wtedy, gdy nie wiadomo)
window.EC_bezKons = function (p) { return !p.konsFunded && !!p.kons && !/brak danych|nie podaje/i.test(p.kons); };
// cele zysku kolejnych etapów w USD (CFD); etapy = każdy etap ma własne saldo
window.EC_cele = function (p, a) {
  return p.celPct.map(function (x, i) { return (a.etapy ? a.etapy[i] : a.r) * x / 100; });
};
// drawdown w kolejnych etapach w USD, gdy każdy etap ma własne saldo; inaczej null
window.EC_ddEtapy = function (p, a) {
  return a.etapy ? a.etapy.map(function (e) { return e * p.ddEwalPct / 100; }) : null;
};
window.EC_aktywacja = function (p, a, katalogowa) {
  return (!katalogowa && p.aktywacjaPromo) || a.aktywacja || p.aktywacja || 0;
};
// "31 grudnia, 23:59" czasu polskiego
window.EC_promoDo = function (d) {
  return d ? "Do " + new Date(d).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) + "." : "";
};

// Przycisk zakupu w porównywarce. Kod promocyjny kopiuje się przy kliknięciu, a link partnerski ma dopisek „Reklama”.
window.EC_kup = function (f, p, a, bezCeny) {
  if (!f.link) return "";
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var bez = /bez ewaluacji/.test(a.cel) || (p.celPct && !p.celPct.length), n = a.promo != null ? a.promo : a.cena;
  var kwota = n == null ? "" : (f.waluta === "EUR" ? "€" : "$") + Number(n).toFixed(n % 1 ? 2 : 0).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  return '<a class="btn buy" href="' + esc(f.link) + '" target="_blank" rel="sponsored noopener"' + (p.promoKod || f.kod ? ' data-schowek="' + esc(p.promoKod || f.kod) + '"' : "") + ">" +
    (bez ? "Kup konto" : "Kup challenge") + (kwota && !bezCeny ? " za " + kwota : "") + "</a>" + (f.partner ? '<span class="reklama">Reklama</span>' : "");
};
if (typeof document !== "undefined") document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-schowek]");
  if (b && navigator.clipboard) navigator.clipboard.writeText(b.getAttribute("data-schowek")).catch(function () {});
});
