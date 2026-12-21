/*
  Dane prop firm. Research: grudzień 2026 (strony pomocy firm i recenzje zewnętrzne).
  Propy zmieniają reguły i ceny co kilka miesięcy – sprawdzaj przed publikacją.

  STRUKTURA
  firma: nazwa, logo (opcjonalnie, ścieżka do kwadratowego PNG; bez logo pokazuje się monogram), kat ("futures" | "cfd"), typ, instrumenty, rynki (np. ["Indeksy","Forex","Surowce","Metale","Krypto","Akcje","Obligacje"]),
         wyplata, metoda, plusy, minusy, zweryfikowano ("RRRR-MM-DD", data sprawdzenia reguł), trustpilot (adres profilu, tylko link bez ocen), kod, rabat, link, plany[]
  waluta: "EUR" przy firmie = ceny w euro (bez pola: USD); do sortowania i kosztu drawdownu przeliczamy je kursem EC_EURUSD
  plan:  nazwa, dd ("statyczny" | "trailing"), ddOpis, kons (tekst: ewaluacja / funded),
         konsFunded (true = jest reguła konsystencji w funded), minDni, szybka (true = wypłata w 1–2 dni),
         wyplata (opcjonalnie, nadpisuje firmę), split (podział zysku, opcjonalnie), uwaga, konta[]
  konto (futures): r (rozmiar USD), cena (USD, cena katalogowa; null = brak danych),
         cel, dd, dzien (kwoty USD albo tekst; null = brak / nie dotyczy)
  cechy: firma i plan mogą mieć cechy, np. ["Do 20 kont naraz"] (pokazywane obok cech liczonych automatycznie),
         plan może mieć skalowanie: true, abonament: true (cena to miesięczna subskrypcja)
  konto (CFD): r, cena; procenty są w planie: celPct [faza1, faza2], ddPct, dzienPct
         (konto może nadpisać ddPct / dzienPct)

  EDYTUJ: kod, rabat, link (Twój link afiliacyjny) oraz ceny.
*/
window.EC_UPDATED = "grudzień 2026";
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
    zweryfikowano: "2026-12-20", kod: "", rabat: "", link: "https://apextraderfunding.com",
    plany: [
      { nazwa: "EOD", dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 50%", konsFunded: true, minDni: "0", szybka: false,
        uwaga: "Ceny katalogowe. Apex niemal zawsze ma duże rabaty, a aktywacja konta PA jest płatna osobno.",
        konta: [
          { r: 25000, cena: 490, cel: 1500, dd: 1000, dzien: 500 },
          { r: 50000, cena: 590, cel: 3000, dd: 2000, dzien: 1000 },
          { r: 100000, cena: 1190, cel: 6000, dd: 3000, dzien: 1500 },
          { r: 150000, cena: 2190, cel: 9000, dd: 4000, dzien: 2000 }
        ] },
      { nazwa: "Intraday", dd: "trailing", ddOpis: "Trailing intraday", kons: "Brak / 50%", konsFunded: true, minDni: "0", szybka: false,
        uwaga: "Ceny katalogowe. Drawdown liczony w czasie rzeczywistym, także od niezrealizowanego zysku.",
        konta: [
          { r: 25000, cena: 167, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, cena: 249, cel: 3000, dd: 2000, dzien: null },
          { r: 100000, cena: 790, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, cena: 1190, cel: 9000, dd: 4000, dzien: null }
        ] }
    ]
  },
  {
    nazwa: "FTMO Futures", logo: "assets/logos/ftmo.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME (ES, NQ i inne)", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    cechy: ["Bez opłaty aktywacyjnej"],
    wyplata: "Zależnie od planu", metoda: "Przelew lub krypto",
    plusy: "Marka FTMO, brak opłaty aktywacyjnej, brak konsystencji w funded", minusy: "Subskrypcja miesięczna, max 3 konta funded",
    trustpilot: "https://www.trustpilot.com/review/ftmo.com",
    zweryfikowano: "2026-12-21", kod: "", rabat: "", link: "https://ftmo.com/en/futures/",
    plany: [
      { nazwa: "Growth", dd: "trailing", ddOpis: "Trailing EOD", kons: "≤40% / brak", abonament: true, konsFunded: false, minDni: "nie podano", szybka: false, split: "90%",
        wyplata: "Po 4 dniach z zyskiem (150–450 USD+), wypłacasz 50% zysku, limit 2 500–4 000 USD",
        uwaga: "Cena to miesięczna subskrypcja ewaluacji, bez opłaty aktywacyjnej. W funded limit dzienny jest miękki (1 000–3 000 USD).",
        konta: [
          { r: 50000, cena: 119, cel: 3000, dd: 2000, dzien: null },
          { r: 100000, cena: 169, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, cena: 229, cel: 9000, dd: 4500, dzien: null }
        ] },
      { nazwa: "Pro", dd: "trailing", ddOpis: "Trailing EOD", kons: "≤50% / brak", abonament: true, konsFunded: false, minDni: "nie podano", szybka: false, split: "90%",
        wyplata: "Po 5 dniach z zyskiem (200–500 USD+), wypłacasz 100% zysku, limit 5 000–8 000 USD",
        uwaga: "Cena to miesięczna subskrypcja ewaluacji, bez opłaty aktywacyjnej. Limit dzienny twardy.",
        konta: [
          { r: 50000, cena: 139, cel: 3000, dd: 3000, dzien: 1000 },
          { r: 100000, cena: 199, cel: 6000, dd: 4500, dzien: 1500 },
          { r: 150000, cena: 269, cel: 9000, dd: 6000, dzien: 2000 }
        ] }
    ]
  },
  {
    nazwa: "Tradeify", logo: "assets/logos/tradeify.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    wyplata: "Growth Gauntlet: co 3 dni, limit 1 000–2 500 USD, max 5 wypłat", metoda: "Bank lub Slay Markets",
    plusy: "Kilka modeli kont, Select bez konsystencji w funded", minusy: "Limity wypłat, max 5 kont na gospodarstwo",
    trustpilot: "https://www.trustpilot.com/review/tradeify.co",
    zweryfikowano: "2026-12-21", kod: "", rabat: "", link: "https://tradeify.co",
    plany: [
      { nazwa: "Growth Gauntlet", dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 40%", konsFunded: true, minDni: "0", szybka: false,
        uwaga: "Na platformie Tradovate ceny są wyższe: 89 / 136 / 243 / 384 USD. Limit dzienny jest miękki, czyli wstrzymuje handel tylko na ten dzień. Konto zamyka się po 5. wypłacie.",
        konta: [
          { r: 25000, cena: 69, cel: 1500, dd: 1000, dzien: 600 },
          { r: 50000, cena: 105, cel: 3000, dd: 2000, dzien: 1250 },
          { r: 100000, cena: 189, cel: 6000, dd: 3500, dzien: 2500 },
          { r: 150000, cena: 299, cel: 9000, dd: 5000, dzien: 3750 }
        ] },
      { nazwa: "Select", dd: "trailing", ddOpis: "Trailing EOD", kons: "40% / brak (Flex)", konsFunded: false, minDni: "0", szybka: false,
        konta: [
          { r: 25000, cena: 109, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, cena: 165, cel: 3000, dd: 2000, dzien: null },
          { r: 100000, cena: 265, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, cena: 369, cel: 9000, dd: 4500, dzien: null }
        ] },
      { nazwa: "Lightning", dd: "trailing", ddOpis: "Trailing EOD", kons: "– / 20%, 25%, potem 30%", konsFunded: true, minDni: "–", szybka: false,
        uwaga: "Konto od razu funded, bez ewaluacji. Nie da się go zresetować.",
        konta: [
          { r: 25000, cena: 345, cel: "bez ewaluacji", dd: 1000, dzien: null },
          { r: 50000, cena: 492, cel: "bez ewaluacji", dd: 2000, dzien: 1250 },
          { r: 100000, cena: 660, cel: "bez ewaluacji", dd: 3500, dzien: 2250 },
          { r: 150000, cena: 796, cel: "bez ewaluacji", dd: 5250, dzien: 3000 }
        ] }
    ]
  },
  {
    nazwa: "FundedNext Futures", logo: "assets/logos/fundednext.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    wyplata: "Zależnie od planu", metoda: "USDT, USDC, Rise, karta, przelew (od 1 000 USD)",
    plusy: "Rapid Daily: wypłaty codziennie i bez konsystencji", minusy: "Konto zamyka się po 5. wypłacie",
    trustpilot: "https://www.trustpilot.com/review/fundednext.com",
    zweryfikowano: "2026-12-21", kod: "EDGECAP", rabat: "aktualna promocja FundedNext", link: "https://fundednext.com",
    plany: [
      { nazwa: "Rapid Daily", dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / brak", konsFunded: false, minDni: "1", szybka: true,
        wyplata: "Codziennie, po przekroczeniu bufora",
        uwaga: "Drawdown przestaje się przesuwać, gdy dojdzie do salda startowego +100 USD.",
        konta: [
          { r: 25000, cena: 125.99, cel: 1500, dd: 1000, dzien: 500 },
          { r: 50000, cena: 299.99, cel: 3000, dd: 2000, dzien: 1000 },
          { r: 100000, cena: 483.99, cel: 5000, dd: 2500, dzien: 1250 }
        ] },
      { nazwa: "Rapid Pro", dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 40%", konsFunded: true, minDni: "1", szybka: false,
        wyplata: "Co 3 dni",
        konta: [
          { r: 25000, cena: 125.99, cel: 1500, dd: 1000, dzien: null },
          { r: 50000, cena: 299.99, cel: 3000, dd: 2000, dzien: null },
          { r: 100000, cena: 483.99, cel: 5000, dd: 2500, dzien: null }
        ] },
      { nazwa: "Flex", dd: "trailing", ddOpis: "Trailing EOD", kons: "40% / brak", konsFunded: false, minDni: "1", szybka: false,
        wyplata: "Po 5 dniach z zyskiem 200–250 USD+",
        konta: [
          { r: 50000, cena: 141.99, cel: 2500, dd: 1500, dzien: null },
          { r: 100000, cena: 273.99, cel: 5000, dd: 2500, dzien: null },
          { r: 150000, cena: 490.99, cel: 8000, dd: 4000, dzien: null }
        ] }
    ]
  },
  {
    nazwa: "Lucid", logo: "assets/logos/lucid.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    wyplata: "Cykl ok. 2 dni roboczych", metoda: "Bank lub USDT",
    plusy: "Tanie ewaluacje, Flex bez konsystencji w funded", minusy: "Zakaz hedgingu także między różnymi firmami",
    trustpilot: "https://www.trustpilot.com/review/lucidtrading.com",
    zweryfikowano: "2026-12-21", kod: "", rabat: "", link: "https://lucidtrading.com",
    plany: [
      { nazwa: "LucidFlex", dd: "trailing", ddOpis: "Trailing", kons: "40% / brak", konsFunded: false, minDni: "0–1", szybka: true,
        konta: [
          { r: 25000, cena: null, cel: 1250, dd: 1000, dzien: "opcjonalny" },
          { r: 50000, cena: null, cel: 3000, dd: 2000, dzien: "opcjonalny" },
          { r: 100000, cena: null, cel: 6000, dd: 3000, dzien: "opcjonalny" },
          { r: 150000, cena: null, cel: 9000, dd: 4500, dzien: "opcjonalny" }
        ] },
      { nazwa: "LucidPro", dd: "trailing", ddOpis: "Trailing", kons: "Brak / 40%", konsFunded: true, minDni: "0–1", szybka: true,
        konta: [
          { r: 25000, cena: null, cel: 1250, dd: 1000, dzien: null },
          { r: 50000, cena: null, cel: 3000, dd: 2000, dzien: 1200 },
          { r: 100000, cena: null, cel: 6000, dd: 3000, dzien: 1800 },
          { r: 150000, cena: null, cel: 9000, dd: 4500, dzien: 2700 }
        ] }
    ]
  },
  {
    nazwa: "Bulenox", logo: "assets/logos/bulenox.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    wyplata: "Master: 10 dni, limit 1 500 USD", metoda: "ACH, przelew lub PayPal (raz w tygodniu, od 1 000 USD)",
    plusy: "Fast Track z wypłatą tego samego dnia, do 5 kont Master naraz", minusy: "1 profil na gospodarstwo, aktywacja konta płatna osobno",
    trustpilot: "https://www.trustpilot.com/review/bulenox.com",
    zweryfikowano: "2026-12-21", kod: "", rabat: "", link: "https://bulenox.com",
    plany: [
      { nazwa: "Qualification", dd: "trailing", ddOpis: "Trailing RT lub EOD", kons: "Brak / 40%", konsFunded: true, minDni: "0", szybka: false,
        uwaga: "Ceny bez opłaty aktywacyjnej (ok. 148 USD po zaliczeniu).",
        konta: [
          { r: 25000, cena: 145, cel: 1500, dd: 1500, dzien: null },
          { r: 50000, cena: 175, cel: 3000, dd: 2500, dzien: null },
          { r: 100000, cena: 215, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, cena: 325, cel: 9000, dd: 4500, dzien: null }
        ] }
    ]
  },
  {
    nazwa: "Phidias", logo: "assets/logos/phidias.png", kat: "futures", typ: "Futures CME",
    instrumenty: "Futures CME", rynki: ["Indeksy", "Surowce", "Metale", "Forex", "Obligacje"],
    wyplata: "Firma deklaruje do 24 h", metoda: "Rise, potem bank",
    plusy: "Express to Live: statyczny drawdown i od razu konto live", minusy: "Bardzo ciasny drawdown w Express to Live, max 5 kont każdego typu",
    trustpilot: "https://www.trustpilot.com/review/www.phidiaspropfirm.com",
    zweryfikowano: "2026-12-21", kod: "", rabat: "", link: "https://phidiaspropfirm.com",
    plany: [
      { nazwa: "Express to Live", dd: "statyczny", ddOpis: "Statyczny", kons: "Brak / brak", konsFunded: false, minDni: "0", szybka: true,
        uwaga: "Cena przy płatności jednorazowej, bez opłaty aktywacyjnej. W abonamencie aktywacja konta CASH kosztuje 83–169 USD.",
        konta: [
          { r: 25000, cena: 277, cel: 1500, dd: 500, dzien: null },
          { r: 50000, cena: 723, cel: 2500, dd: 650, dzien: null },
          { r: 100000, cena: 900, cel: 3500, dd: 800, dzien: null },
          { r: 150000, cena: 1125, cel: 4500, dd: 1000, dzien: null }
        ] },
      { nazwa: "Fundamental", dd: "trailing", ddOpis: "Trailing EOD", kons: "Brak / 30% dziennie", konsFunded: true, minDni: "3", szybka: false,
        uwaga: "Cena przy płatności jednorazowej, bez opłaty aktywacyjnej. W abonamencie aktywacja konta CASH kosztuje 149–169 USD.",
        konta: [
          { r: 50000, cena: 580, cel: 4000, dd: 2500, dzien: null },
          { r: 100000, cena: 723, cel: 6000, dd: 3000, dzien: null },
          { r: 150000, cena: 863, cel: 9000, dd: 4500, dzien: null }
        ] }
    ]
  },
  {
    nazwa: "Vest Markets", logo: "assets/logos/vest.png", kat: "futures", typ: "Perpy na indeksy",
    instrumenty: "Kontrakty perpetual ES, NQ, YM, RTY (24/5)", rynki: ["Indeksy"],
    cechy: ["Wypłata na żądanie", "Handel 24/5"],
    wyplata: "Na żądanie, do 24 h, bez limitu", metoda: "Tylko USDC (Base/Arbitrum)",
    plusy: "Brak konsystencji i limitów wypłat, handel 24/5", minusy: "Tylko indeksy US, wypłaty w krypto, brak licencji, krótka historia",
    trustpilot: "https://www.trustpilot.com/review/vestmarkets.com",
    zweryfikowano: "2026-12-20", kod: "", rabat: "", link: "",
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

  /* ---------------- CFD ---------------- */
  {
    nazwa: "FTMO", logo: "assets/logos/ftmo.png", kat: "cfd", typ: "CFD", waluta: "EUR",
    instrumenty: "CFD: forex, indeksy, surowce, metale, krypto, akcje", rynki: ["Forex", "Indeksy", "Surowce", "Metale", "Krypto", "Akcje"],
    wyplata: "Pierwsza po 14 dniach od pierwszej transakcji", metoda: "Przelew, Visa Direct / Mastercard Send, Skrill, krypto",
    plusy: "Najdłużej działająca marka, szeroka lista instrumentów", minusy: "14 dni do pierwszej wypłaty",
    trustpilot: "https://www.trustpilot.com/review/ftmo.com",
    zweryfikowano: "2026-12-21", kod: "", rabat: "", link: "https://ftmo.com",
    plany: [
      { nazwa: "2-Step", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak / brak", konsFunded: false, minDni: "4 na fazę", szybka: false, skalowanie: true,
        celPct: [10, 5], ddPct: 10, dzienPct: 5,
        konta: [ { r: 10000, cena: 89 }, { r: 25000, cena: 250 }, { r: 50000, cena: 345 }, { r: 100000, cena: 540 }, { r: 200000, cena: 1080 } ] },
      { nazwa: "1-Step", dd: "trailing", ddOpis: "Trailing EOD", kons: "50% / 50%", konsFunded: true, minDni: "0 (w praktyce 2)", szybka: false,
        celPct: [10], ddPct: 10, dzienPct: 3,
        konta: [ { r: 10000, cena: 79 }, { r: 25000, cena: 199 }, { r: 50000, cena: 319 }, { r: 100000, cena: 499 }, { r: 200000, cena: 999 } ] }
    ]
  },
  {
    nazwa: "FundedNext", logo: "assets/logos/fundednext.png", kat: "cfd", typ: "CFD",
    instrumenty: "CFD: forex, indeksy, surowce, metale, krypto", rynki: ["Forex", "Indeksy", "Surowce", "Metale", "Krypto"],
    wyplata: "Zależnie od planu", metoda: "USDT, USDC, Confirmo, Rise",
    plusy: "Duży wybór planów i rozmiarów", minusy: "Limit szybkich transakcji: mniej niż 30% pozycji zamkniętych w 30 s",
    trustpilot: "https://www.trustpilot.com/review/fundednext.com",
    zweryfikowano: "2026-12-21", kod: "EDGECAP", rabat: "aktualna promocja FundedNext", link: "https://fundednext.com",
    plany: [
      { nazwa: "Stellar 2-Step", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak danych", konsFunded: false, minDni: "5 na fazę", szybka: false, skalowanie: true,
        celPct: [8, 5], ddPct: 10, dzienPct: 5,
        konta: [ { r: 6000, cena: 59.99 }, { r: 15000, cena: 119.99 }, { r: 25000, cena: 199.99 }, { r: 50000, cena: 299.99 }, { r: 100000, cena: 549.99 }, { r: 200000, cena: null } ] },
      { nazwa: "Stellar 1-Step", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak danych", konsFunded: false, minDni: "2", szybka: false, skalowanie: true,
        celPct: [10], ddPct: 6, dzienPct: 3,
        konta: [ { r: 6000, cena: 65.99 }, { r: 15000, cena: 129.99 }, { r: 25000, cena: 219.99 }, { r: 50000, cena: 329.99 }, { r: 100000, cena: 569.99 }, { r: 200000, cena: 1099.99 } ] },
      { nazwa: "Stellar Lite", dd: "statyczny", ddOpis: "Statyczny, od salda", kons: "Brak danych", konsFunded: false, minDni: "2", szybka: false, skalowanie: true,
        celPct: [8, 4], ddPct: 8, dzienPct: 4,
        konta: [ { r: 5000, cena: 32.99 }, { r: 10000, cena: 59.99 }, { r: 25000, cena: 139.99 }, { r: 50000, cena: 229.99 }, { r: 100000, cena: 399.99 }, { r: 200000, cena: 798.99 } ] }
    ]
  },
  {
    nazwa: "The5ers", logo: "assets/logos/the5ers.png", kat: "cfd", typ: "CFD",
    instrumenty: "CFD: forex, metale, indeksy, surowce, krypto", rynki: ["Forex", "Indeksy", "Surowce", "Metale", "Krypto"],
    wyplata: "Zwykle do 3 dni roboczych od akceptacji", metoda: "Rise, krypto, przelew (prowizja 3,5%)",
    plusy: "Statyczny drawdown we wszystkich programach", minusy: "Małe konta startowe w programach 1-Step",
    trustpilot: "https://www.trustpilot.com/review/the5ers.com",
    zweryfikowano: "2026-12-20", kod: "", rabat: "", link: "https://the5ers.com",
    plany: [
      { nazwa: "High Stakes (2-Step)", dd: "statyczny", ddOpis: "Statyczny", kons: "Brak danych", konsFunded: false, minDni: "3 na fazę", szybka: false, skalowanie: true,
        celPct: [10, 5], ddPct: 10, dzienPct: 5,
        konta: [ { r: 2500, cena: 19 }, { r: 5000, cena: null }, { r: 10000, cena: null }, { r: 25000, cena: null },
                 { r: 50000, cena: null, ddPct: 8, dzienPct: 4 }, { r: 100000, cena: null, ddPct: 8, dzienPct: 4 } ] },
      { nazwa: "Hyper Growth (1-Step)", dd: "statyczny", ddOpis: "Statyczny", kons: "Brak danych", konsFunded: false, minDni: "0", szybka: false, skalowanie: true,
        uwaga: "Limit dzienny wstrzymuje handel do końca dnia, ale nie zamyka konta.",
        celPct: [10], ddPct: 6, dzienPct: 3,
        konta: [ { r: 5000, cena: null }, { r: 10000, cena: null }, { r: 20000, cena: null } ] },
      { nazwa: "Pro Growth (1-Step)", dd: "statyczny", ddOpis: "Statyczny", kons: "Brak danych", konsFunded: false, minDni: "3 dni z zyskiem", szybka: false, skalowanie: true,
        celPct: [10], ddPct: 6, dzienPct: 3,
        konta: [ { r: 5000, cena: 52 }, { r: 10000, cena: null }, { r: 20000, cena: null }, { r: 50000, cena: null } ] }
    ]
  }
];
