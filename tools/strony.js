/*
  Treść podstron „Kalkulator”, „Jak to działa” i „O nas”. Nagłówek, menu i stopkę dodaje tools/generuj-strony.js.
  Liczby w przykładzie pochodzą z assets/firms.js.
*/
module.exports = function (d) {
  var usd = d.usd, esc = d.esc, SITE = "https://edgecapital.pl";
  var okruszki = function (n) { return '<nav class="crumbs small muted" aria-label="Ścieżka"><a href="../">Edge Capital</a> › ' + n + "</nav>\n"; };

  var kalkulator = okruszki("Kalkulator") + `<h1>Kalkulator konta futures</h1>
<p class="lead-s">Wybierz konto, a cel, drawdown i limity wczytają się same. Zobaczysz, ile kontraktów możesz wziąć, jaką masz szansę na zaliczenie i ile średnio kosztuje dojście do konta funded.</p>

<section id="konto" class="kblok">
  <h2>1. Twoje konto</h2>
  <div class="panel kram">
    <div class="kwybor">
      <label>Firma <select id="kFirma"></select></label>
      <div><span class="klabel" id="kPlanL">Plan</span><div id="kPlan" class="seg" role="group" aria-labelledby="kPlanL"></div></div>
      <div><span class="klabel" id="kRozL">Wielkość konta</span><div id="kRozmiar" class="seg" role="group" aria-labelledby="kRozL"></div></div>
    </div>
    <dl id="kFakty" class="kfakty"></dl>
    <div id="kOgrSkrot"></div>
    <details class="kogr-d">
      <summary>Wszystkie ograniczenia tego konta</summary>
      <div id="kOgrLista"></div>
    </details>
    <p id="kLinki" class="klinki"></p>
  </div>
</section>

<section id="pozycja" class="kblok">
  <h2>2. Wielkość pozycji</h2>
  <div class="calc">
    <form class="panel" autocomplete="off" onsubmit="return false">
      <label class="kpole">Instrument <select id="kInstr"></select></label>
      <label class="kpole"><span>Stop (<span id="kStopJ">punkty</span>)</span> <input id="kStop" type="number" inputmode="decimal" min="0" step="0.25" value="40"></label>
      <label class="kpole">Ryzyko na transakcję (USD) <input id="kRyzyko" type="number" inputmode="decimal" min="0" step="5" value="200"></label>
    </form>
    <div class="panel result" aria-live="polite">
      <p class="muted small">Twoja pozycja</p>
      <p id="kWynik" class="big">–</p>
      <p id="kWynikOpis" class="kopis"></p>
      <dl id="kWiersze" class="kwiersze"></dl>
      <p id="kUwaga" class="uwaga" hidden></p>
    </div>
  </div>
  <p class="muted small knota">Pozycja jest zaokrąglona w dół, bez prowizji i poślizgu. Limit kontraktów dotyczy startu konta. W funded bywa niższy i rośnie razem z zyskiem.</p>
</section>

<section id="szanse" class="kblok">
  <h2>3. Szansa na zaliczenie</h2>
  <div class="calc">
    <form class="panel" autocomplete="off" onsubmit="return false">
      <label class="kpole">Win rate (%) <input id="kWR" type="number" inputmode="decimal" min="1" max="99" value="40"></label>
      <label class="kpole">R:R, czyli ile razy zysk jest większy od straty <input id="kRR" type="number" inputmode="decimal" min="0.1" step="0.1" value="1.8"></label>
      <label class="kpole">Transakcji dziennie <input id="kDzien" type="number" inputmode="numeric" min="1" max="20" value="2"></label>
    </form>
    <div class="panel result" aria-live="polite">
      <p id="kSzansaDla" class="muted small"></p>
      <div class="kstat">
        <div><p class="muted small">Szansa na zaliczenie</p><p id="kSzansa" class="big">–</p></div>
        <div><p class="muted small">Średni koszt do konta funded</p><p id="kKoszt" class="big">–</p><p id="kProby" class="muted small"></p></div>
        <div><p class="muted small">Czas do zaliczenia</p><p id="kCzas" class="mid">–</p><p id="kCzasOpis" class="muted small"></p></div>
      </div>
      <p id="kEdge" class="kopis"></p>
    </div>
  </div>
</section>

<section id="kRanking" class="kblok">
  <h2>Inne konta przy tych samych założeniach</h2>
  <p id="kRankOpis" class="lead-s"></p>
  <div id="kSort" class="seg" role="group" aria-label="Kolejność"></div>
  <table class="krank">
    <thead><tr><th></th><th>Konto</th><th>Szansa</th><th>Średni koszt</th></tr></thead>
    <tbody id="kLista"></tbody>
  </table>
  <button type="button" id="kWszystkie" class="cmpbtn kwiecej" hidden></button>
  <details class="kjak">
    <summary>Jak to liczymy?</summary>
    <p>Dla każdego konta symulujemy do 10 000 prób z Twoim win rate, R:R i ryzykiem. Próba kończy się zaliczeniem, gdy saldo dojdzie do celu, albo porażką, gdy spadnie do drawdownu. Uwzględniamy rodzaj drawdownu, limit dzienny, konsystencję w ewaluacji, minimum dni i limit czasu, na przykład 30 dni w Apex. Zakładamy, że przestajesz handlować na dany dzień, zanim kolejna strata złamałaby limit dzienny. Jeśli już jedna strata wyczerpałaby ten limit, liczymy konto z ryzykiem obniżonym do 90% limitu i piszemy o tym przy wyniku.</p>
    <p>Średni koszt to cena konta (z promocją, jeśli trwa) razy średnia liczba prób. Przy abonamencie liczymy każdy zaczęty miesiąc, czyli 21 dni handlu. Jeśli konto ma opłatę aktywacyjną, też ją doliczamy.</p>
    <p>Szansa nie obejmuje zasad, które zależą od Twojego stylu albo działają dopiero w funded: konsystencji w funded, warunków wypłaty, newsów, trzymania pozycji przez noc, limitu kontraktów i braku aktywności. Znajdziesz je przy każdym koncie pod „Wszystkie ograniczenia”. Godziny podajemy w czasie polskim. Przez kilka tygodni w marcu oraz na przełomie października i listopada wypadają godzinę wcześniej.</p>
    <p>To symulacja, a nie prognoza. Nie obejmuje też prowizji, poślizgu, błędów w dyscyplinie ani zysku, który miałeś na otwartej pozycji i oddałeś. Na kontach z trailingiem intraday prawdziwa szansa jest przez to niższa.</p>
  </details>
</section>
`;

  /* ---------- Jak to działa ---------- */
  var f = d.FIRMS.filter(function (x) { return x.nazwa === "Tradeify"; })[0], p = f.plany[0];
  var a = p.konta.filter(function (x) { return x.r === 50000; })[0], cena = d.cenaTeraz(a);

  // wykres: przykładowa ewaluacja konta 50K z trailingiem EOD
  function wykres() {
    var dni = [0, 600, 300, 1100, 700, 1500, 2100, 1700, 2400, a.cel + 50], prog = [], szczyt = 0;
    dni.forEach(function (x) { szczyt = Math.max(szczyt, x); prog.push(Math.min(szczyt - a.dd, 0)); });
    var W = 560, H = 300, L = 8, P = 8, x = function (i) { return L + i * (W - L - P) / (dni.length - 1); };
    var min = -a.dd - 700, max = a.cel + 550, y = function (v) { return Math.round((H - (v - min) / (max - min) * H) * 10) / 10; };
    var linia = dni.map(function (v, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v); }).join("");
    var sch = "M" + x(0) + " " + y(prog[0]);
    for (var i = 1; i < prog.length; i++) sch += "H" + x(i).toFixed(1) + "V" + y(prog[i]);
    return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Przykład: saldo konta 50K rośnie przez 9 dni do celu ' + usd(50000 + a.cel) + ", a próg straty podnosi się za nim z " + usd(50000 - a.dd) + " do " + usd(50000) + '">' +
      '<line x1="0" x2="' + W + '" y1="' + y(0) + '" y2="' + y(0) + '" class="w-start"/>' +
      '<line x1="0" x2="' + W + '" y1="' + y(a.cel) + '" y2="' + y(a.cel) + '" class="w-cel"/>' +
      '<path d="' + sch + "V" + H + "H" + x(0) + 'Z" class="w-pole"/><path d="' + sch + '" class="w-prog"/><path d="' + linia + '" class="w-saldo"/>' +
      '<circle cx="' + x(dni.length - 1) + '" cy="' + y(dni[dni.length - 1]) + '" r="5" class="w-koniec"/>' +
      '<text x="8" y="' + (y(a.cel) - 9) + '">Cel ' + usd(50000 + a.cel) + '</text><text x="8" y="' + (y(0) - 9 + 28) + '">Start ' + usd(50000) + '</text><text x="8" y="' + (y(-a.dd) + 22) + '">Próg straty ' + usd(50000 - a.dd) + "</text></svg>";
  }

  // drugi przykład: CFD, dwa etapy i statyczny drawdown
  var f2 = d.FIRMS.filter(function (x) { return x.nazwa === "FTMO"; })[0], p2 = f2.plany.filter(function (x) { return x.nazwa === "2-Step"; })[0];
  var a2 = p2.konta.filter(function (x) { return x.r === 50000; })[0], kw = function (pct) { return a2.r * pct / 100; };
  var cel1 = kw(p2.celPct[0]), cel2 = kw(p2.celPct[1]), dd2 = kw(p2.ddPct), dzien2 = kw(p2.dzienPct);
  function wykres2() {
    var fazy = [{ cel: cel1, s: [0, 900, 400, 1700, -300, 1500, 2900, 2300, 3900, cel1 + 80] }, { cel: cel2, s: [0, -700, 300, 1100, 600, 1700, cel2 + 80] }];
    var W = 560, H = 300, G = 24, sz = (W - G) / 2, min = -dd2 - 1300, max = cel1 + 1900;
    var y = function (v) { return Math.round((H - (v - min) / (max - min) * H) * 10) / 10; };
    return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Przykład: na etapie 1 saldo dochodzi do ' + usd(a2.r + cel1) + ", na etapie 2 startuje znów od " + usd(a2.r) + " i dochodzi do " + usd(a2.r + cel2) + ". Próg straty cały czas wynosi " + usd(a2.r - dd2) + '">' +
      fazy.map(function (z, i) {
        var x0 = i * (sz + G), x1 = x0 + sz, x = function (k) { return (x0 + 6 + k * (sz - 12) / (z.s.length - 1)).toFixed(1); }, n = z.s.length - 1;
        return '<rect x="' + x0 + '" y="' + y(-dd2) + '" width="' + sz + '" height="' + (H - y(-dd2)) + '" class="w-pole"/>' +
          '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + y(0) + '" y2="' + y(0) + '" class="w-start"/>' +
          '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + y(z.cel) + '" y2="' + y(z.cel) + '" class="w-cel"/>' +
          '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + y(-dd2) + '" y2="' + y(-dd2) + '" class="w-prog"/>' +
          '<path d="' + z.s.map(function (v, k) { return (k ? "L" : "M") + x(k) + " " + y(v); }).join("") + '" class="w-saldo"/>' +
          '<circle cx="' + x(n) + '" cy="' + y(z.s[n]) + '" r="5" class="w-koniec"/>' +
          '<text x="' + (x0 + 6) + '" y="' + (y(z.cel) - 9) + '">Etap ' + (i + 1) + ": " + usd(a2.r + z.cel) + "</text>";
      }).join("") +
      '<text x="6" y="' + (y(-dd2) + 24) + '">Próg straty ' + usd(a2.r - dd2) + "</text></svg>";
  }

  var pytania = [
    ["Czy mogę stracić więcej niż cenę konta?", "Nie. Ryzykujesz to, co zapłacisz firmie: opłatę za konto, ewentualne resety i aktywację. Strat na koncie nie pokrywasz z własnej kieszeni."],
    ["Czy to są prawdziwe pieniądze?", "Ewaluacja to konto symulowane. Konto funded u większości firm też jest symulowane, ale wypłaty z niego są prawdziwe."],
    ["Ile trwa zaliczenie?", "Od jednego dnia do kilku tygodni. Zależy od celu, Twojego ryzyka i tego, czy plan ma minimalną liczbę dni albo regułę konsystencji."],
    ["Co, jeśli złamię regułę?", "Konto przepada. Możesz kupić nowe albo, jeśli firma na to pozwala, zapłacić za reset."],
    ["Od jakiego konta zacząć?", "Od takiego, na którym zwykła strata to 5–10% drawdownu, a cena nie boli przy dwóch lub trzech próbach. Rozmiar konta ma mniejsze znaczenie niż wielkość drawdownu."]
  ];
  var regula = function (n, t, l) { return '<li><b>' + n + "</b><p>" + t + "</p>" + (l ? '<a href="' + l[0] + '">' + l[1] + "</a>" : "") + "</li>"; };

  var jak = okruszki("Jak to działa") + `<h1>Jak działa prop firma?</h1>
<p class="lead-s">Prop firma daje Ci konto do handlu, a Ty dzielisz się zyskiem. Najpierw musisz pokazać, że umiesz zarabiać bez łamania reguł. Oto cała droga, krok po kroku.</p>

<ol class="jkroki">
  <li><h2>Kupujesz konto</h2><p>Płacisz jednorazowo albo co miesiąc. To jedyne pieniądze, które ryzykujesz.</p></li>
  <li><h2>Zaliczasz ewaluację</h2><p>Dochodzisz do celu zysku i nie przekraczasz drawdownu. Zwykle to jeden etap, czasem dwa.</p></li>
  <li><h2>Dostajesz konto funded</h2><p>Handlujesz dalej, ale zysk możesz już wypłacać. Część reguł się zmienia.</p></li>
  <li><h2>Wypłacasz zysk</h2><p>Najczęściej 80–90% jest Twoje. Firma określa, kiedy i ile możesz wypłacić.</p></li>
</ol>

<section class="kblok jprzyklad">
  <div>
    <h2>Przykład 1: futures, jeden etap</h2>
    <p>${esc(f.nazwa)} ${esc(p.nazwa)} 50K kosztuje ${d.kwota(f, cena)}. Nie handlujesz jednak za 50 000 USD. Liczą się trzy inne kwoty:</p>
    <dl class="kwiersze">
      <div><dt>Cel zysku</dt><dd>${usd(a.cel)}<small>tyle musisz zarobić</small></dd></div>
      <div><dt>Max drawdown</dt><dd>${usd(a.dd)}<small>tyle możesz stracić</small></dd></div>
      <div><dt>Limit dzienny</dt><dd>${usd(a.dzien)}<small>najwięcej jednego dnia</small></dd></div>
    </dl>
    <p>Twoim prawdziwym kapitałem jest drawdown, czyli ${usd(a.dd)}. Pod niego dobieraj wielkość pozycji.</p>
  </div>
  <figure class="jwykres">
    ${wykres()}
    <figcaption><span class="lg saldo">Saldo na koniec dnia</span><span class="lg cel">Cel</span><span class="lg prog">Próg straty</span><p>Przykład z drawdownem trailing EOD. Próg straty idzie w górę za saldem i zatrzymuje się na kwocie startowej. Dojście do progu zamyka konto.</p></figcaption>
  </figure>
</section>

<section class="kblok jprzyklad">
  <div>
    <h2>Przykład 2: CFD, dwa etapy</h2>
    <p>${esc(f2.nazwa)} ${esc(p2.nazwa)} 50K kosztuje ${d.kwota(f2, d.cenaTeraz(a2))}. Zaliczasz dwa etapy, a drugi ma niższy cel:</p>
    <dl class="kwiersze">
      <div><dt>Cel na etapie 1</dt><dd>${usd(cel1)}<small>${p2.celPct[0]}% konta</small></dd></div>
      <div><dt>Cel na etapie 2</dt><dd>${usd(cel2)}<small>${p2.celPct[1]}% konta, saldo liczy się od nowa</small></dd></div>
      <div><dt>Max drawdown</dt><dd>${usd(dd2)}<small>${p2.ddPct}% konta, statyczny</small></dd></div>
      <div><dt>Limit dzienny</dt><dd>${usd(dzien2)}<small>${p2.dzienPct}% konta</small></dd></div>
    </dl>
    <p>Masz więcej miejsca na błąd i próg, który się nie przesuwa. W zamian zarabiasz na cel dwa razy, a każdy etap trwa co najmniej ${parseInt(p2.minDni, 10)} dni handlu.</p>
  </div>
  <figure class="jwykres">
    ${wykres2()}
    <figcaption><span class="lg saldo">Saldo na koniec dnia</span><span class="lg cel">Cel</span><span class="lg prog">Próg straty</span><p>Przykład ze statycznym drawdownem. Próg straty zostaje na ${usd(a2.r - dd2)}, nawet gdy zarabiasz. Zysk powiększa więc Twój zapas.</p></figcaption>
  </figure>
</section>

<section class="kblok">
  <h2>Na czym najczęściej przepadają konta</h2>
  <ul class="jreguly">
    ${regula("Trailing drawdown", "Próg straty rośnie razem z zyskiem. Możesz być na plusie i stracić konto, bo oddałeś część zysku.", ["../biblioteka/drawdown-statyczny-trailing.html", "Statyczny czy trailing"])}
    ${regula("Limit dzienny", "Jedna zła sesja kończy konto albo zatrzymuje handel do jutra, zależnie od firmy.", ["../biblioteka/dzienny-limit-straty.html", "Jak liczyć limit dzienny"])}
    ${regula("Konsystencja", "Jeden dzień nie może dać zbyt dużej części zysku, np. ponad 40%. Najczęściej blokuje to wypłatę.", ["../biblioteka/regula-konsystencji.html", "Reguła konsystencji"])}
    ${regula("Za duża pozycja", "Konto 50K kusi rozmiarem, a kilka strat z rzędu zdarza się każdemu.", ["../kalkulator/", "Policz swoją pozycję"])}
  </ul>
</section>

<section class="kblok">
  <h2>Ile to naprawdę kosztuje</h2>
  <p class="jtekst">Większość osób nie zalicza za pierwszym razem. Jeśli konto kosztuje 100 USD, a Twoja szansa to 1 na 4, dojście do funded kosztuje średnio 400 USD. Do tego może dojść opłata aktywacyjna. Dlatego najtańsze konto nie zawsze wychodzi najtaniej.</p>
  <p><a class="btn primary" href="../kalkulator/#szanse">Policz swoją szansę i koszt</a></p>
</section>

<section class="kblok">
  <h2>Na czym zarabia prop firma</h2>
  <p class="jtekst">Głównie na opłatach za ewaluacje i resety. Część firm kopiuje też na rynek zlecenia najlepszych traderów. Warto o tym pamiętać: firma zarabia, gdy kupujesz kolejne konta, a Ty dopiero wtedy, gdy wypłacasz. Przed zakupem czytaj więc przede wszystkim zasady wypłat.</p>
</section>

<section class="kblok">
  <h2>Futures czy CFD?</h2>
  <table class="ltable jtab">
    <thead><tr><th></th><th>Futures</th><th>CFD</th></tr></thead>
    <tbody>
      <tr><th scope="row">Rynek</th><td>Giełda CME, wspólne ceny</td><td>Ceny brokera współpracującego z firmą</td></tr>
      <tr><th scope="row">Instrumenty</th><td>Indeksy, złoto, ropa, waluty</td><td>Forex, indeksy, metale, krypto, akcje</td></tr>
      <tr><th scope="row">Ewaluacja</th><td>Zwykle jeden etap</td><td>Jeden lub dwa etapy</td></tr>
      <tr><th scope="row">Drawdown</th><td>Najczęściej trailing</td><td>Najczęściej statyczny</td></tr>
    </tbody>
  </table>
  <p><a class="oplink" href="../biblioteka/futures-czy-cfd.html">Pełne porównanie futures i CFD →</a></p>
</section>

<section class="kblok">
  <h2>Częste pytania</h2>
  ${pytania.map(function (x) { return '<details class="opfaq"><summary>' + x[0] + "</summary><p>" + x[1] + "</p></details>"; }).join("\n  ")}
</section>

<aside class="libcta"><div><b>Porównaj reguły prop firm</b><p>Ustaw rynek, wielkość konta i cenę, a zobaczysz firmy, które spełniają te kryteria.</p></div><a class="btn primary" href="../#quiz">Ustaw kryteria</a></aside>
<p class="small muted op-src">Treść edukacyjna, a nie rekomendacja inwestycyjna. Reguły firm się zmieniają, więc przed zakupem sprawdź je na stronie wybranej firmy.</p>
`;

  // Liczby na stronie „O nas” liczą się z danych, żeby się nie zestarzały
  var marki = d.FIRMS.map(function (f) { return f.nazwa.split(" ")[0]; }).filter(function (n, i, a) { return a.indexOf(n) === i; }).length;
  var kont = d.FIRMS.reduce(function (s, f) { return s + f.plany.reduce(function (t, p) { return t + p.konta.length; }, 0); }, 0);
  var narzedzia = [
    ["Porównywarka", "Reguły, ceny i koszt drawdownu obok siebie. Firm: " + marki + ", wariantów kont: " + kont + ".", "../#propy", "Porównaj"],
    ["Opinie o firmach", "Plusy, minusy, wypłaty i ceny każdej firmy osobno.", "../opinie/", "Czytaj"],
    ["Kody rabatowe", "Nasze i publiczne kody, z warunkami i datą sprawdzenia.", "../kody-rabatowe/", "Zobacz kody"],
    ["Kalkulator", "Wielkość pozycji, szansa na zaliczenie i średni koszt.", "../kalkulator/", "Policz"],
    ["Moje konta i dziennik", "Koszty, wypłaty i transakcje. Dane zostają w Twojej przeglądarce.", "../konta/", "Otwórz"],
    ["Biblioteka", "Drawdown, konsystencja i wypłaty wyjaśnione po polsku.", "../biblioteka/", "Czytaj"]
  ];
  var oNas = okruszki("O nas") + `<h1>Dobro Tradera na pierwszym miejscu</h1>
<p class="lead-s">Edge Capital prowadzi trader, a nie prop firma. Pokazujemy wprost, za co płacisz, jakie reguły obowiązują i na czym możesz stracić konto.</p>

<section class="kblok olist">
  <h2>Dlaczego powstał Edge Capital</h2>
  <div>
    <p>Handel na CFD ma w Polsce złą opinię. Kiedy jednak tłumaczę ludziom, czym są prop firmy, widzę, że naprawdę zaczyna ich to interesować.</p>
    <p>Jeśli masz przewagę na rynku, prop firma może pozwolić Ci rosnąć szybciej niż własne konto u brokera. Ryzykujesz przy tym opłaty, które znasz z góry, a nie cały swój kapitał. Sama przewaga jednak nie wystarczy: trzeba jeszcze zmieścić się w regułach, a większość osób nie przechodzi challenge'u.</p>
    <p>Sam handluję od 9 lat, przede wszystkim na głównych indeksach. Dzięki prop firmom mogłem zacząć handlować na większych kontach niż własne, dlatego wiem, jak ważny jest wybór firmy, której można zaufać.</p>
    <p>Moim celem jest stworzenie serwisu dla Traderów, z którego sam będę korzystał. Początkujący mogą tu zrozumieć zasady, zanim zapłacą za challenge. Doświadczeni Traderzy szybko porównają reguły i ceny, a w <a href="../dziennik/">dzienniku</a> przeanalizują swoje zagrania.</p>
    <p>Buduję tę markę na lata, dlatego zaufanie użytkowników jest dla mnie priorytetem. O tym, którą firmę wyróżniam, decydują koszt i warunki konta, a nie to, czy serwis ma z nią współpracę.</p>
    <p class="opodpis">Założyciel Edge Capital</p>
  </div>
</section>

<section class="kblok">
  <h2>Czym się różnimy</h2>
  <p class="jtekst">W wielu porównywarkach trudno sprawdzić, czy o kolejności firm decyduje prowizja. Stawiamy na przejrzystość: zasady są jawne, a każdą firmę oceniamy tak samo, według opublikowanych reguł. Prowizja nie wpływa na kolejność w porównywarce ani na ocenę.</p>
  <ol class="jkroki ozasady">
    <li><h3>Prowizja nie ustala kolejności</h3><p>Porównywarka domyślnie układa firmy alfabetycznie. O najlepszej promocji decyduje koszt konta, a nie umowa z firmą.</p></li>
    <li><h3>Każda firma ma minusy</h3><p>Wypisujemy je przy wszystkich, także tam, gdzie możemy zarobić.</p></li>
    <li><h3>Pokazujemy też cudze kody</h3><p>Na stronie z kodami nasze kody stoją w jednej kolejce z publicznymi promocjami, z których nic nie mamy. Kolejność ustala wysokość rabatu, a nasze kody mają podpis.</p></li>
    <li><h3>Dane mają datę</h3><p>Przy każdej firmie widzisz, kiedy ją sprawdziliśmy. Gdy czegoś nie wiemy, piszemy „brak danych”.</p></li>
  </ol>
</section>

<section class="kblok">
  <h2>Na czym zarabiamy</h2>
  <p class="jtekst">Część linków i kodów może być partnerska. Jeśli kupisz przez nie konto, firma może zapłacić nam prowizję. W porównywarce są też firmy, z którymi nie mamy żadnej umowy.</p>
  <p class="jtekst">To konflikt interesów: możemy zarobić, gdy kupujesz challenge, nawet jeśli go nie zaliczysz. Dlatego mówimy o tym wprost i zachęcamy, żeby <a href="../kalkulator/#szanse">najpierw policzyć szansę i koszt</a>. Czasem najlepszą decyzją jest nie kupować wcale.</p>
</section>

<section class="kblok">
  <h2>Czego tu nie znajdziesz</h2>
  <ul class="jreguly">
    <li><b>Moich wyciągów z konta</b><p>Nie pokazuję kwot i nie obiecuję Ci zysków. Oceniaj serwis po tym, co możesz sprawdzić: regułach, cenach i datach.</p></li>
    <li><b>Testu każdej firmy</b><p>Nie handlowałem we wszystkich firmach, które opisujemy. Opisy opieramy na opublikowanych regułach.</p></li>
  </ul>
</section>

<section class="kblok">
  <h2>Co możesz tu zrobić</h2>
  <p class="jtekst">Wszystko jest dziś bezpłatne i działa bez zakładania konta.</p>
  <div class="cards liblist">${narzedzia.map(function (n) { return '<a class="card opcard" href="' + n[2] + '"><h3>' + n[0] + '</h3><p class="small muted">' + n[1] + '</p><span class="opmore">' + n[3] + " →</span></a>"; }).join("")}</div>
</section>

<aside class="libcta"><div><b>Widzisz błąd albo nieaktualną regułę?</b><p>Napisz na kontakt@edgecapital.pl. Sprawdzimy to i poprawimy.</p></div><a class="btn primary" href="mailto:kontakt@edgecapital.pl">Napisz do nas</a></aside>
<p class="small muted op-src">Edge Capital to serwis edukacyjny. Nic na tej stronie nie jest rekomendacją inwestycyjną. Handel futures i CFD wiąże się z wysokim ryzykiem utraty środków.</p>
`;

  return [
    { katalog: "kalkulator", tytul: "Kalkulator konta prop futures: wielkość pozycji i szansa na zaliczenie · Edge Capital",
      opis: "Policz wielkość pozycji na koncie prop futures (NQ, ES, złoto, ropa i inne), szansę na zaliczenie challenge'u i średni koszt. Porównaj konta.",
      skrypty: ["firms.js", "kalkulator.js"], html: kalkulator },
    { katalog: "jak-to-dziala", tytul: "Jak działa prop firma i challenge? Krok po kroku · Edge Capital",
      opis: "Czym jest prop firma, jak wygląda ewaluacja, konto funded i wypłata. Przykład na koncie 50K, najczęstsze błędy, prawdziwy koszt i różnica między futures a CFD.",
      ld: { "@context": "https://schema.org", "@graph": [
        { "@type": "FAQPage", "mainEntity": pytania.map(function (x) { return { "@type": "Question", "name": x[0], "acceptedAnswer": { "@type": "Answer", "text": x[1] } }; }) },
        { "@type": "BreadcrumbList", "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Edge Capital", "item": SITE + "/" },
          { "@type": "ListItem", "position": 2, "name": "Jak działa prop firma", "item": SITE + "/jak-to-dziala/" }] }] },
      html: jak },
    { katalog: "o-nas", tytul: "O nas: kto prowadzi Edge Capital i na czym zarabia",
      opis: "Kto stoi za Edge Capital, jakimi zasadami kieruje się porównywarka prop firm, na czym zarabiamy i czego u nas nie znajdziesz.",
      ld: { "@context": "https://schema.org", "@graph": [
        { "@type": "AboutPage", "name": "O nas", "url": SITE + "/o-nas/", "inLanguage": "pl", "about": { "@type": "Organization", "name": "Edge Capital", "url": SITE + "/", "email": "kontakt@edgecapital.pl" } },
        { "@type": "BreadcrumbList", "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Edge Capital", "item": SITE + "/" },
          { "@type": "ListItem", "position": 2, "name": "O nas", "item": SITE + "/o-nas/" }] }] },
      html: oNas }
  ];
};
