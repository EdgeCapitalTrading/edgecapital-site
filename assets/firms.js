/*
  Dane prop firm (konto ok. 50K). Źródło: research z grudnia 2026.
  EDYTUJ TUTAJ:
   - cena: cena challenge'u 50K w USD (liczba) albo null, jeśli nie uzupełniona
   - kod / rabat: Twój kod afiliacyjny i wysokość rabatu
   - link: Twój link afiliacyjny (gdy pusty, przycisk się nie pokazuje)
  Filtry:
   - indeksy: "ES","NQ","DAX"
   - dd: "statyczny" | "trailing"
   - konsystencjaFunded: true jeśli w fazie funded obowiązuje reguła konsystencji
   - szybkaWyplata: true jeśli pierwsza wypłata możliwa w ciągu ok. 1–2 dni
*/
window.EC_UPDATED = "grudzień 2026";
window.EC_FIRMS = [
  {
    nazwa: "Vest Markets", plan: "1-Step / Instant", typ: "Perpy",
    instrumenty: "Perpy ES, NQ, YM, RTY", indeksy: ["ES","NQ"],
    minDni: "0", cel: "5–20% (Instant: brak)",
    drawdown: "Statyczny 6–8% od equity", dd: "statyczny",
    konsystencja: "Brak / brak", konsystencjaFunded: false,
    wyplata: "Na żądanie, do 24 h, bez limitu", szybkaWyplata: true,
    metoda: "Tylko USDC (Base/Arbitrum)",
    plusy: "Brak konsystencji i limitów wypłat, perpy 24/5",
    minusy: "Brak DAX-a, wypłaty w krypto, brak licencji, krótka historia",
    cena: null, kod: "", rabat: "", link: ""
  },
  {
    nazwa: "Phidias", plan: "Express to Live", typ: "Futures",
    instrumenty: "Futures CME", indeksy: ["ES","NQ"],
    minDni: "0", cel: "2 500 USD",
    drawdown: "Statyczny 650 USD", dd: "statyczny",
    konsystencja: "Brak / 30% na koncie CASH", konsystencjaFunded: true,
    wyplata: "Firma deklaruje do 24 h", szybkaWyplata: true,
    metoda: "Rise, potem bank",
    plusy: "Statyczny DD, brak konsystencji w ewaluacji",
    minusy: "Bardzo ciasny drawdown, max 5 kont",
    cena: null, kod: "", rabat: "", link: "https://phidiaspropfirm.com"
  },
  {
    nazwa: "Apex", plan: "od 1.03.2026", typ: "Futures",
    instrumenty: "Futures CME", indeksy: ["ES","NQ"],
    minDni: "0", cel: "3 000 USD",
    drawdown: "2 000 USD, trailing intraday lub EOD", dd: "trailing",
    konsystencja: "Brak / 50%", konsystencjaFunded: true,
    wyplata: "5 dni kwalifikujących, max 6 wypłat", szybkaWyplata: false,
    metoda: "Plane, przelew",
    plusy: "Do 20 kont, copy trading w tym samym kierunku",
    minusy: "Reguła 50%, drabinka limitów wypłat, obowiązkowy stop",
    cena: null, kod: "", rabat: "", link: "https://apextraderfunding.com"
  },
  {
    nazwa: "FundedNext", plan: "Rapid Daily / Pro", typ: "Futures",
    instrumenty: "Futures CME", indeksy: ["ES","NQ"],
    minDni: "1", cel: "3 000 USD",
    drawdown: "2 000 USD EOD trailing", dd: "trailing",
    konsystencja: "Brak / Daily brak, Pro 40%", konsystencjaFunded: false,
    wyplata: "Daily codziennie, Pro co 3 dni; ok. 1 000–1 250 USD na cykl", szybkaWyplata: true,
    metoda: "Brak danych",
    plusy: "Wypłaty codziennie, Daily bez konsystencji",
    minusy: "Limit wypłaty na cykl",
    cena: null, kod: "", rabat: "", link: "https://fundednext.com"
  },
  {
    nazwa: "Tradeify", plan: "Growth", typ: "Futures",
    instrumenty: "Futures CME", indeksy: ["ES","NQ"],
    minDni: "0", cel: "3 000 USD",
    drawdown: "2 000 USD EOD trailing", dd: "trailing",
    konsystencja: "Brak / 35%", konsystencjaFunded: true,
    wyplata: "5 dni po 150 USD+, limit 1 500 USD", szybkaWyplata: false,
    metoda: "Bank lub Slay Markets",
    plusy: "Copy trading na własnych kontach",
    minusy: "Konsystencja 35%, limit pierwszej wypłaty",
    cena: null, kod: "", rabat: "", link: "https://tradeify.co"
  },
  {
    nazwa: "Lucid", plan: "Pro / Flex", typ: "Futures",
    instrumenty: "Futures CME", indeksy: ["ES","NQ"],
    minDni: "0–1", cel: "3 000 USD",
    drawdown: "Trailing", dd: "trailing",
    konsystencja: "Pro 30–40%, Flex brak (5 dni z zyskiem)", konsystencjaFunded: true,
    wyplata: "Cykl ok. 2 dni roboczych", szybkaWyplata: true,
    metoda: "Bank lub USDT",
    plusy: "Flex bez konsystencji w funded, szybki cykl",
    minusy: "Zakaz hedgingu także między firmami",
    cena: null, kod: "", rabat: "", link: "https://lucidtrading.com"
  },
  {
    nazwa: "Bulenox", plan: "Qualification / Fast Track", typ: "Futures",
    instrumenty: "Futures CME", indeksy: ["ES","NQ"],
    minDni: "0", cel: "3 000 USD",
    drawdown: "2 250–2 500 USD, trailing RT lub EOD", dd: "trailing",
    konsystencja: "Brak / 40% (Fast Track 20–30%)", konsystencjaFunded: true,
    wyplata: "Master: 10 dni, 1 500 USD; Fast Track: ten sam dzień, 2 000 USD", szybkaWyplata: false,
    metoda: "Brak danych",
    plusy: "Fast Track z wypłatą tego samego dnia",
    minusy: "1 profil na gospodarstwo, limity wypłat",
    cena: null, kod: "", rabat: "", link: "https://bulenox.com"
  },
  {
    nazwa: "FTMO", plan: "1-Step (CFD)", typ: "CFD",
    instrumenty: "CFD: GER40, US500, US100", indeksy: ["ES","NQ","DAX"],
    minDni: "0 (w praktyce 2)", cel: "10%",
    drawdown: "10% EOD trailing, dzienny 3%", dd: "trailing",
    konsystencja: "50% / 50%", konsystencjaFunded: true,
    wyplata: "14 dni od pierwszej transakcji", szybkaWyplata: false,
    metoda: "Przelew lub krypto",
    plusy: "Jedyna opcja z DAX-em, ugruntowana marka",
    minusy: "14 dni do wypłaty, reguła 50%",
    cena: null, kod: "", rabat: "", link: "https://ftmo.com"
  }
];
