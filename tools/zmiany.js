/*
  Dziennik zmian u prop firm: strona /zmiany/ i sekcja „Ostatnie zmiany” na stronach opinii.
  Po dopisaniu wpisu uruchom: node tools/generuj-strony.js

  Wpisuj tylko zmiany po stronie firmy, potwierdzone u źródła. Poprawki naszych błędów w firms.js tu nie trafiają.
  Kolejność wpisów jest dowolna, strona sortuje je po dacie. Adres wpisu to /zmiany/#firma-data, np. /zmiany/#ftmo-futures-2026-12-22.

  firma:   nazwa dokładnie jak w assets/firms.js
  data:    "RRRR-MM-DD"
  dataTyp: "obowiazuje" (firma podała, od kiedy), "ogloszono" (data publikacji u firmy) albo "wykryto" (dzień naszego sprawdzenia, gdy firma daty nie podała)
  typ:     "cena" (ceny i promocje), "reguly", "wyplaty" albo "oferta" (konta dodane i wycofane)
  tytul:   jedno zdanie, co się zmieniło
  zmiany:  [[co, było, jest], ...]
  kogo:    kogo dotyczy zmiana (opcjonalnie)
  uwaga:   dopisek (opcjonalnie)
  zrodlo:  adres strony, na której widać zmianę
  nieoficjalne: true, gdy źródłem nie jest strona firmy (np. ceny Apex, Lucid i Bulenox z serwisów porównawczych)
*/
"use strict";
module.exports = [
  {
    firma: "Phidias", data: "2026-12-25", dataTyp: "wykryto", typ: "cena",
    tytul: "Kod XMAS zamiast SNOWBALL, ceny bez zmian",
    zmiany: [
      ["Kod promocyjny", "SNOWBALL", "XMAS"],
      ["Koniec promocji podany przez firmę", "23 grudnia, 23:00", "31 grudnia, 23:00"]
    ],
    uwaga: "Rabat to nadal do 80% przy płatności jednorazowej. Godziny według czasu polskiego.",
    zrodlo: "https://phidiaspropfirm.com/accounts"
  },
  {
    firma: "Tradeify", data: "2026-12-24", dataTyp: "wykryto", typ: "cena",
    tytul: "Rabat 35% z kodem FINAL na trzy plany",
    zmiany: [["Select, Growth Gauntlet i Miami", "30% z kodem DEC", "35% z kodem FINAL"]],
    uwaga: "Lightning zostaje z kodem DEC i rabatem 30%. Firma podaje koniec na 1 stycznia, 05:59 czasu polskiego.",
    zrodlo: "https://tradeify.co"
  },
  {
    firma: "FTMO Futures", data: "2026-12-22", dataTyp: "obowiazuje", typ: "wyplaty",
    tytul: "Wypłata zależy od konsystencji, a nie od liczby dni z zyskiem",
    zmiany: [
      ["Growth, warunek wypłaty w funded", "4 dni z wymaganym zyskiem", "najlepszy dzień to max 40% zysku"],
      ["Pro, warunek wypłaty w funded", "5 dni z wymaganym zyskiem", "najlepszy dzień to max 50% zysku"]
    ],
    kogo: "Ewaluacje kupione od 22 grudnia, od 10:00 czasu polskiego. Wcześniejsze ewaluacje i konta funded zostają na starych zasadach.",
    zrodlo: "https://ftmo.com/en/futures/blog/trading-updates/futures-trading-update-22-dec-2026/"
  },
  {
    firma: "Tradeify", data: "2026-12-21", dataTyp: "wykryto", typ: "oferta",
    tytul: "Growth Gauntlet zastąpił plan Growth",
    zmiany: [
      ["Cena katalogowa 25K / 50K / 100K / 150K", "99 / 145 / 255 / 369 USD", "69 / 105 / 189 / 299 USD"],
      ["Konsystencja w funded", "35%", "40%"],
      ["Dni do wypłaty", "5 dni z zyskiem", "bez minimum, wypłata co 3 dni"],
      ["Liczba wypłat z konta", "bez limitu", "max 5, potem konto się zamyka"],
      ["Reset ewaluacji", "płatny", "brak, trzeba kupić nowe konto"]
    ],
    kogo: "Nowe zakupy. Kupione wcześniej konta Growth zostają na swoich zasadach.",
    uwaga: "Tradeify podaje, że zmiana jest z grudnia 2026, ale nie podaje dnia.",
    zrodlo: "https://help.tradeify.co/en/articles/19080820-growth-gauntlet-faq"
  },
  {
    firma: "FTMO Futures", data: "2026-11-19", dataTyp: "ogloszono", typ: "wyplaty",
    tytul: "Wypłaty także w kryptowalutach",
    zmiany: [["Wypłata w krypto", "niedostępna", "dostępna przez Confirmo"]],
    uwaga: "Opłatę sieciową płaci trader. Pozostałe warunki wypłat się nie zmieniły.",
    zrodlo: "https://ftmo.com/en/futures/blog/trading-updates/futures-trading-update-19-nov-2026/"
  },
  {
    firma: "FTMO Futures", data: "2026-11-05", dataTyp: "obowiazuje", typ: "reguly",
    tytul: "Mniejszy drawdown w Growth 100K i 150K",
    zmiany: [
      ["Growth 100K, max drawdown", "3 500 USD", "3 000 USD"],
      ["Growth 150K, max drawdown", "5 000 USD", "4 500 USD"],
      ["Growth 100K, min. zysk w dniu liczonym do wypłaty", "250 USD", "300 USD"],
      ["Growth 150K, min. zysk w dniu liczonym do wypłaty", "300 USD", "450 USD"]
    ],
    kogo: "Ewaluacje utworzone od 5 listopada. Wcześniejsze zostają na starych wartościach.",
    uwaga: "Dla ewaluacji kupionych od 22 grudnia wymóg dni z zyskiem już nie obowiązuje.",
    zrodlo: "https://ftmo.com/en/futures/blog/trading-updates/futures-trading-update-5-nov-2026/"
  },
  {
    firma: "FundedNext Futures", data: "2026-07-10", dataTyp: "obowiazuje", typ: "oferta",
    tytul: "Konta Rapid i Bolt wycofane ze sprzedaży",
    zmiany: [["Zakup i reset kont Rapid i Bolt", "możliwy", "niemożliwy"]],
    uwaga: "Rapid Daily i Rapid Pro z naszej porównywarki to osobne plany i są w sprzedaży.",
    zrodlo: "https://helpfutures.fundednext.com/en/articles/14282890-what-is-the-consistency-rule-in-the-fundednext-futures-rapid-challenge-and-fundednext-account"
  },
  {
    firma: "Tradeify", data: "2026-03-23", dataTyp: "ogloszono", typ: "reguly",
    tytul: "Wyższy cel w Select 50K i koniec abonamentów",
    zmiany: [
      ["Select 50K, cel zysku", "2 500 USD", "3 000 USD"],
      ["Sposób płatności", "abonament", "jednorazowo"]
    ],
    kogo: "Nowe zakupy. Starsze konta Select 50K zachowują cel 2 500 USD, także po resecie, a abonamenty trwają do anulowania.",
    zrodlo: "https://tradeify.co/post/tradeify-3-0-here-and-everything-just-changed"
  },
  {
    firma: "Apex", data: "2026-03-01", dataTyp: "obowiazuje", typ: "oferta",
    tytul: "Dotychczasowe konta zastąpione przez EOD i Intraday",
    zmiany: [
      ["Konta w sprzedaży", "dotychczasowe Evaluation i PA", "EOD i Intraday"],
      ["Reset ewaluacji", "dostępny", "tylko na starych kontach (Legacy)"]
    ],
    kogo: "Nowe zakupy. Konta kupione przed 1 marca działają na starych zasadach.",
    uwaga: "Apex zastrzega, że stare konta mogą wracać w wybranych promocjach.",
    zrodlo: "https://apextraderfunding.com/help-center/legacy-products/legacy-products-overview/"
  }
];
