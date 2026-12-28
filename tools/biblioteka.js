/*
  Treści Biblioteki (edgecapital.pl/biblioteka/). Każdy artykuł: slug, tytul, opis (meta + lead),
  grupa, czas (min czytania), powiazane [slugi], przenies (adres, gdy treść ma własną stronę; zostaje przekierowanie), cta ("quiz" | "propy" | "kalkulator" | "matematyka"), html.
  Po zmianie uruchom: node tools/generuj-strony.js
*/
module.exports = [
{
  slug: "jak-dziala-prop-firma", przenies: "../jak-to-dziala/", grupa: "Podstawy", czas: 5, cta: "quiz",
  tytul: "Jak działa prop firma i challenge? Prosto, krok po kroku",
  opis: "Czym jest prop firma, za co płacisz, czym różni się ewaluacja od konta funded i skąd prop firmy biorą pieniądze na wypłaty.",
  powiazane: ["drawdown-statyczny-trailing", "regula-konsystencji", "wyplaty-z-prop-firmy"]
},
{
  slug: "drawdown-statyczny-trailing", grupa: "Reguły", czas: 6, cta: "propy",
  tytul: "Drawdown statyczny, trailing EOD i trailing intraday: różnice na przykładzie",
  opis: "Najważniejsza reguła prop firmy wyjaśniona na liczbach: jak liczy się drawdown statyczny, trailing EOD i trailing intraday na koncie 50K.",
  powiazane: ["dzienny-limit-straty", "jak-nie-spalic-konta", "jak-dziala-prop-firma"],
  html: `
<p><b>Maksymalny drawdown</b> to granica straty. Gdy saldo lub equity konta spadnie do tego poziomu, konto przepada. Kluczowe jest to, <b>czy ta granica stoi w miejscu, czy idzie za Twoim zyskiem</b>.</p>
<p>Przykład dla wszystkich trzech typów: konto 50 000 USD, drawdown 2 000 USD.</p>
<h2>Drawdown statyczny</h2>
<p>Granica jest liczona od salda startowego i <b>nigdy się nie przesuwa</b>. Tu wynosi 48 000 USD. Jeśli zarobisz 3 000 USD, masz już 5 000 USD zapasu do granicy.</p>
<p>To najbardziej przyjazny typ: każdy zysk zwiększa Twój bufor bezpieczeństwa. Spotkasz go częściej w firmach CFD (np. FTMO 2-Step: 10% od salda startowego).</p>
<h2>Trailing EOD (end of day)</h2>
<p>Granica <b>podnosi się za najwyższym saldem z zamknięcia dnia</b>.</p>
<table class="ltable"><thead><tr><th>Dzień</th><th>Saldo na koniec dnia</th><th>Granica drawdownu</th></tr></thead><tbody>
<tr><td>Start</td><td>50 000</td><td>48 000</td></tr>
<tr><td>1</td><td>51 000</td><td>49 000</td></tr>
<tr><td>2</td><td>50 400</td><td>49 000 (nie spada)</td></tr>
<tr><td>3</td><td>52 500</td><td>50 000</td></tr></tbody></table>
<p>W trakcie dnia możesz chwilowo zejść niżej z zyskiem niezrealizowanym, liczy się zamknięcie. U wielu firm granica przestaje rosnąć, gdy dojdzie do salda startowego (czasem +100 USD). Od tego momentu działa jak statyczna.</p>
<h2>Trailing intraday (w czasie rzeczywistym)</h2>
<p>Granica idzie za <b>najwyższym equity w trakcie dnia, także z niezrealizowanego zysku</b>. Jeśli pozycja była na +1 500 USD, a zamknąłeś ją na +200 USD, granica i tak podniosła się o 1 500 USD.</p>
<p>To najtrudniejszy typ dla traderów, którzy pozwalają pozycjom „oddychać”. Oddanie części zysku na otwartej pozycji zjada drawdown, nawet jeśli dzień kończysz na plusie.</p>
<h2>Który wybrać?</h2>
<ul>
<li><b>Statyczny:</b> najwięcej swobody, dobry na start i dla swing traderów.</li>
<li><b>Trailing EOD:</b> rozsądny kompromis, jeśli zamykasz dzień z kontrolowanym wynikiem.</li>
<li><b>Trailing intraday:</b> tylko jeśli szybko realizujesz zysk i rzadko oddajesz ruch.</li>
</ul>
<div class="tip"><b>W porównywarce</b> zaznacz filtr „Statyczny drawdown”, żeby zobaczyć tylko takie konta.</div>`
},
{
  slug: "dzienny-limit-straty", grupa: "Reguły", czas: 4, cta: "kalkulator",
  tytul: "Dzienny limit straty: jak się liczy i jak go nie przekroczyć",
  opis: "Czym jest daily loss limit w prop firmie, od czego się go liczy, czym różni się limit twardy od miękkiego i jak ustawić ryzyko, żeby go nie dotknąć.",
  powiazane: ["drawdown-statyczny-trailing", "jak-nie-spalic-konta", "minimalna-liczba-dni"],
  html: `
<p><b>Limit dzienny</b> (daily loss limit) to maksymalna strata, jaką możesz ponieść jednego dnia. Na koncie 100K z limitem 5% to 5 000 USD.</p>
<h2>Od czego się go liczy?</h2>
<p>Najczęściej od <b>salda lub equity na początku dnia</b> (u firm CFD zwykle o północy czasu serwera). Wlicza się strata zrealizowana i niezrealizowana, czyli otwarte pozycje też. Dokładną definicję każda firma opisuje w help center i warto ją przeczytać przed zakupem.</p>
<h2>Twardy czy miękki?</h2>
<ul>
<li><b>Twardy:</b> przekroczenie oznacza utratę konta.</li>
<li><b>Miękki:</b> firma zamyka pozycje i blokuje handel do końca dnia, ale konto zostaje. Następnego dnia handlujesz dalej.</li>
</ul>
<p>Niektóre konta futures nie mają limitu dziennego na ewaluacji, za to mają ostrzejszy drawdown, np. trailing intraday.</p>
<h2>Jak go nie dotknąć</h2>
<ul>
<li>Ustal <b>własny stop dzienny</b> na poziomie 50–60% limitu firmy. Przy limicie 2 000 USD kończysz dzień po stracie 1 000–1 200 USD.</li>
<li>Licz ryzyko na transakcję tak, żeby <b>3–4 straty z rzędu</b> nie zbliżyły Cię do limitu. Pomoże w tym <a href="../kalkulator/">kalkulator wielkości pozycji</a>.</li>
<li>Uważaj na publikacje danych makro: poślizg na stopie potrafi zabrać więcej, niż zakładałeś.</li>
</ul>`
},
{
  slug: "regula-konsystencji", grupa: "Reguły", czas: 4, cta: "propy",
  tytul: "Reguła konsystencji: co to jest i jak policzyć, ile musisz zarobić",
  opis: "Reguła konsystencji w prop firmie na przykładzie: dlaczego jeden mocny dzień może zablokować wypłatę i jak policzyć wymagany zysk.",
  powiazane: ["wyplaty-z-prop-firmy", "jak-nie-spalic-konta", "minimalna-liczba-dni"],
  html: `
<p><b>Reguła konsystencji</b> ogranicza, jaką część całego zysku może stanowić Twój najlepszy dzień. Firmy chcą w ten sposób odsiać wyniki z jednego „strzału”.</p>
<h2>Przykład: reguła 40%</h2>
<p>Masz 5 000 USD zysku, z czego najlepszy dzień dał 2 500 USD. To 50% całości, więcej niż dopuszczalne 40%.</p>
<p>Żeby spełnić regułę, całkowity zysk musi wynosić co najmniej <b>2 500 / 0,4 = 6 250 USD</b>. Musisz więc dorobić jeszcze 1 250 USD, i to bez kolejnego dnia większego niż 2 500 USD.</p>
<div class="tip"><b>Wzór:</b> wymagany zysk = najlepszy dzień ÷ limit konsystencji. Przy 30%: 2 500 / 0,3 ≈ 8 333 USD.</div>
<h2>Na ewaluacji czy w funded?</h2>
<p>W porównywarce podajemy konsystencję w formacie <b>„ewaluacja / funded”</b>. Reguła w funded jest bardziej uciążliwa, bo blokuje wypłatę już zarobionych pieniędzy. Dlatego mamy osobny filtr „Bez konsystencji w funded”.</p>
<h2>Jak sobie z nią radzić</h2>
<ul>
<li>Trzymaj <b>stałe ryzyko</b> na transakcję i nie podwajaj pozycji po dobrym dniu.</li>
<li>Ustal <b>dzienny cel zysku</b>, po którym kończysz handel.</li>
<li>Jeśli Twoja strategia daje kilka dużych dni w miesiącu, wybieraj konta bez tej reguły.</li>
</ul>`
},
{
  slug: "minimalna-liczba-dni", grupa: "Reguły", czas: 3, cta: "propy",
  tytul: "Minimalna liczba dni handlu: po co jest i jak ją liczyć",
  opis: "Co oznacza minimalna liczba dni handlowych w challenge'u prop firmy, co liczy się jako dzień i czy warto wybierać konta bez tego wymogu.",
  powiazane: ["jak-dziala-prop-firma", "regula-konsystencji", "dzienny-limit-straty"],
  html: `
<p>Część firm wymaga, żeby ewaluacja trwała co najmniej kilka dni handlowych, np. <b>4 dni na etap</b>. Nawet jeśli cel zysku osiągniesz pierwszego dnia, musisz otworzyć transakcję w kolejnych dniach, żeby zaliczyć etap.</p>
<h2>Co liczy się jako dzień?</h2>
<p>Zwykle dzień, w którym otworzyłeś co najmniej jedną transakcję. Część firm futures liczy tylko <b>dni z minimalnym zyskiem</b>, np. 150 USD. To ważne przy wypłatach w funded, gdzie „dni kwalifikujące” są warunkiem wypłaty.</p>
<h2>Czy brak minimum jest lepszy?</h2>
<p>Daje swobodę, ale kusi do szybkiego „przejścia na siłę”. Jeśli zaliczasz w jeden dzień dzięki dużej pozycji, w funded zwykle trafisz na konsystencję albo limity, które ten styl zablokują. Lepiej przejść ewaluację tak, jak potem chcesz handlować.</p>`
},
{
  slug: "wyplaty-z-prop-firmy", grupa: "Wypłaty i koszty", czas: 5, cta: "propy",
  tytul: "Wypłaty z prop firmy: progi, podział zysku, cykle i metody",
  opis: "Jak działają wypłaty z konta funded: podział zysku, minimalne kwoty i dni, cykle wypłat, limity, bufor i metody wypłaty (przelew, krypto, Rise).",
  powiazane: ["regula-konsystencji", "koszt-resetu-i-aktywacji", "skalowanie-konta"],
  html: `
<p>Wypłaty decydują, czy prop firma jest dla Ciebie opłacalna. Zaliczony challenge nic nie daje, jeśli zysku nie da się wygodnie wypłacić.</p>
<h2>Na co patrzeć</h2>
<ul>
<li><b>Podział zysku (profit split):</b> jaki procent zysku dostajesz, np. 80%, 90% albo 100% pierwszych 10 000 USD.</li>
<li><b>Warunki:</b> np. 5 dni z zyskiem min. 150 USD, minimalna kwota wypłaty, spełniona konsystencja.</li>
<li><b>Cykl:</b> na żądanie, co tydzień, co 14 dni. Pierwsza wypłata bywa możliwa dopiero po kilkunastu dniach.</li>
<li><b>Limity:</b> maksymalna kwota pierwszych wypłat albo maksymalna liczba wypłat z konta.</li>
<li><b>Bufor:</b> niektóre firmy każą zostawić część zysku na koncie (np. nad poziomem drawdownu), zanim pozwolą wypłacać.</li>
<li><b>Czas realizacji:</b> od kilku godzin do kilku dni roboczych.</li>
<li><b>Metody:</b> przelew, krypto (USDT, USDC), Rise, Skrill, PayPal. Sprawdź prowizje i to, czy metoda działa w Polsce.</li>
</ul>
<h2>Przykład</h2>
<p>Zarobiłeś 4 000 USD na koncie funded z podziałem 90%. Jeśli firma pozwala wypłacić tylko 50% zysku na raz, pierwsza wypłata to 4 000 × 50% × 90% = <b>1 800 USD</b>. Reszta zostaje na koncie jako bufor.</p>
<div class="tip"><b>Podatki:</b> wypłaty z prop firm trzeba rozliczyć. Zasady zależą od Twojej sytuacji, więc skonsultuj je z doradcą podatkowym. Ten artykuł nie jest poradą podatkową.</div>`
},
{
  slug: "koszt-resetu-i-aktywacji", grupa: "Wypłaty i koszty", czas: 4, cta: "matematyka",
  tytul: "Reset, aktywacja i subskrypcja: ile naprawdę kosztuje konto funded",
  opis: "Ukryte koszty prop tradingu: resety, opłaty aktywacyjne, miesięczne subskrypcje i jak policzyć realny koszt zdobycia konta funded.",
  powiazane: ["jak-dziala-prop-firma", "wyplaty-z-prop-firmy", "jak-nie-spalic-konta"],
  html: `
<p>Cena na stronie firmy to dopiero początek. Realny koszt konta funded to suma wszystkich prób i opłat, zanim zaczniesz wypłacać.</p>
<h2>Rodzaje opłat</h2>
<ul>
<li><b>Opłata za ewaluację:</b> jednorazowa (typowa dla CFD) albo <b>miesięczna subskrypcja</b> (częsta w futures). Przy subskrypcji płacisz co miesiąc, dopóki nie zaliczysz.</li>
<li><b>Reset:</b> po złamaniu reguły zaczynasz od nowa za niższą cenę niż nowe konto.</li>
<li><b>Opłata aktywacyjna:</b> płatna po zaliczeniu, za uruchomienie konta funded. Bywa wyższa niż sama ewaluacja.</li>
</ul>
<h2>Jak policzyć realny koszt</h2>
<p>Jeśli Twoja szansa na zaliczenie jednej próby to 30%, średnio potrzebujesz około <b>1 / 0,3 ≈ 3,3 próby</b>. Przy koncie za 150 USD i aktywacji za 130 USD:</p>
<p class="calc-ex">3,3 × 150 + 130 ≈ <b>625 USD</b> za jedno konto funded</p>
<p>Do tego dochodzi szansa, że konto funded przepadnie przed pierwszą wypłatą. Dlatego warto patrzeć na <b>koszt za 1 000 USD drawdownu</b> (pokazujemy go w każdej karcie porównywarki) i policzyć swoją sytuację w <a href="../kalkulator/#szanse">matematyce challenge'u</a>.</p>
<div class="tip"><b>Rabaty:</b> prop firmy regularnie dają 30–90% zniżki. Kupowanie w promocji potrafi obniżyć koszt kilkukrotnie. Zapisz się na <a href="../#alerty">alerty o promocjach</a>.</div>`
},
{
  slug: "skalowanie-konta", grupa: "Wypłaty i koszty", czas: 3, cta: "propy",
  tytul: "Skalowanie konta w prop firmie: jak rośnie kapitał",
  opis: "Czym jest plan skalowania w prop firmie, jakie warunki trzeba spełnić i czym różni się od kupowania wielu kont.",
  powiazane: ["wyplaty-z-prop-firmy", "jak-dziala-prop-firma", "futures-czy-cfd"],
  html: `
<p><b>Skalowanie</b> to zwiększanie kapitału na Twoim koncie funded po spełnieniu warunków, np. zysku 10% w ciągu kilku miesięcy i co najmniej kilku wypłat. Typowy wzrost to 25% konta na raz.</p>
<h2>Przykład</h2>
<p>Konto 100 000 USD, warunek: 10% zysku w 4 miesiące i 2 wypłaty. Po spełnieniu konto rośnie do 125 000 USD, a czasem rośnie też podział zysku.</p>
<h2>Skalowanie czy wiele kont?</h2>
<p>Firmy futures często nie mają planu skalowania, za to pozwalają mieć kilka kont naraz (np. do 20) i kopiować na nie transakcje. Firmy CFD częściej skalują jedno konto. Pierwsze podejście daje szybszy wzrost, drugie jest prostsze w zarządzaniu ryzykiem.</p>
<p>W porównywarce znajdziesz konta ze skalowaniem po filtrze „Skalowanie konta”.</p>`
},
{
  slug: "kontrakty-bezterminowe", grupa: "Podstawy", czas: 4, cta: "propy",
  tytul: "Kontrakty bezterminowe (perpetuals): czym są i ile kosztuje ich trzymanie",
  opis: "Czym kontrakty bezterminowe różnią się od futures i CFD, jak działa funding i jak nalicza go Vest Markets, Breakout i E8 Markets.",
  powiazane: ["futures-czy-cfd", "jak-dziala-prop-firma", "drawdown-statyczny-trailing"],
  html: `
<p>Kontrakt bezterminowy (<i>perpetual futures</i>, w skrócie „perp”) działa jak futures, ale <b>nigdy nie wygasa</b>. Zarabiasz albo tracisz na zmianie ceny, możesz grać na wzrost i na spadek, a pozycji nie trzeba przenosić na kolejną serię.</p>
<h2>Po co jest funding?</h2>
<p>Zwykły futures ma termin wygaśnięcia, więc jego cena wraca do ceny rynku. Kontrakt bezterminowy nie ma terminu, dlatego giełda pilnuje ceny opłatą zwaną <b>funding</b>. Traderzy płacą ją sobie nawzajem:</p>
<ul>
<li>kontrakt droższy niż rynek: kupujący (long) płacą sprzedającym (short),</li>
<li>kontrakt tańszy niż rynek: sprzedający płacą kupującym.</li>
</ul>
<p>Funding liczy się od wartości całej pozycji, a nie od depozytu. Przy krótkich transakcjach prawie go nie widać. Przy trzymaniu przez kilka dni to realny koszt albo zysk.</p>
<h2>Jak to wygląda w prop firmach</h2>
<table class="ltable"><thead><tr><th>Firma</th><th>Opłata za trzymanie pozycji</th></tr></thead><tbody>
<tr><td>Vest Markets</td><td>Funding rozliczany co godzinę między long i short</td></tr>
<tr><td>Breakout</td><td>Stała opłata 0,033% wartości pozycji dziennie, pobierana w częściach co 4 godziny od otwarcia</td></tr>
<tr><td>E8 Markets</td><td>Funding z Hyperliquid, rozliczany co godzinę (tylko konta z kontraktami bezterminowymi)</td></tr></tbody></table>
<p>Przykład dla Breakout: pozycja warta 10 000 USD kosztuje 3,30 USD za dobę, a przez 5 dni 16,50 USD.</p>
<h2>Perpetuals, futures czy CFD?</h2>
<table class="ltable"><thead><tr><th></th><th>Bezterminowe</th><th>Futures CME</th><th>CFD</th></tr></thead><tbody>
<tr><td>Wygasanie</td><td>Nie</td><td>Co miesiąc lub kwartał</td><td>Zwykle nie</td></tr>
<tr><td>Koszt trzymania</td><td>Funding</td><td>Brak osobnej opłaty</td><td>Swap za noc</td></tr>
<tr><td>Skąd cena</td><td>Platforma</td><td>Giełda CME</td><td>Broker</td></tr>
<tr><td>Wielkość pozycji</td><td>Także ułamki</td><td>Całe mini i mikro</td><td>Loty i ich części</td></tr></tbody></table>
<h2>Na co uważać</h2>
<ul>
<li>Gdy płacisz funding, saldo spada, więc jesteś bliżej <a href="drawdown-statyczny-trailing.html">drawdownu</a>.</li>
<li>Cena może się trochę różnić od wykresu CME. Stop ustawiaj według wykresu platformy, na której handlujesz.</li>
<li>Prowizja jest zwykle procentem wartości pozycji, a nie stałą kwotą za kontrakt.</li>
</ul>
<div class="tip"><b>W skrócie:</b> kontrakt bezterminowy to futures bez daty wygaśnięcia. Zamiast rolowania masz funding, więc przy dłuższych pozycjach sprawdź jego wysokość.</div>
<p class="small muted">Zasady opłat sprawdzone 22.12.2026 w dokumentacji <a href="https://docs.vestmarkets.com/trading/funding-mechanism" target="_blank" rel="noopener nofollow">Vest</a>, <a href="https://intercom.help/breakoutprop/en/articles/14211148-how-are-swap-fees-charged-on-the-breakout-terminal" target="_blank" rel="noopener nofollow">Breakout</a> i <a href="https://help.e8markets.com/en/articles/16769844-what-are-perpetual-futures" target="_blank" rel="noopener nofollow">E8 Markets</a>.</p>`
},
{
  slug: "futures-czy-cfd", grupa: "Podstawy", czas: 5, cta: "quiz",
  tytul: "Futures czy CFD w prop tradingu? Różnice, które mają znaczenie",
  opis: "Porównanie prop firm futures i CFD: instrumenty, godziny handlu, koszty, sposób liczenia reguł i dla kogo jest każdy rodzaj.",
  powiazane: ["jak-dziala-prop-firma", "drawdown-statyczny-trailing", "skalowanie-konta"],
  html: `
<table class="ltable"><thead><tr><th></th><th>Futures</th><th>CFD</th></tr></thead><tbody>
<tr><td>Instrumenty</td><td>Kontrakty z CME: ES, NQ, YM, RTY, ropa, złoto, waluty, obligacje</td><td>Forex, indeksy (US500, US100, GER40), surowce, krypto, akcje</td></tr>
<tr><td>Wielkość pozycji</td><td>Kontrakty mini i micro, np. 1 MNQ = 2 USD za punkt</td><td>Loty, można dobrać bardzo drobno</td></tr>
<tr><td>Typowy drawdown</td><td>Kwota w USD, często trailing</td><td>Procent konta, często statyczny</td></tr>
<tr><td>Opłaty</td><td>Często subskrypcja miesięczna i aktywacja</td><td>Zwykle jednorazowa, często zwracana przy pierwszej wypłacie</td></tr>
<tr><td>Koszty transakcyjne</td><td>Prowizja za kontrakt</td><td>Spread i prowizja za lot</td></tr>
<tr><td>Godziny</td><td>Prawie całą dobę, przerwa dzienna i weekendowa</td><td>Zależnie od instrumentu, krypto bywa 24/7</td></tr></tbody></table>
<h2>Dla kogo futures?</h2>
<p>Dla traderów indeksów US, którzy chcą przejrzystego rynku giełdowego, wolumenu i orderflow. Uważaj na trailing drawdown i reguły wypłat w funded.</p>
<h2>Dla kogo CFD?</h2>
<p>Dla tych, którzy handlują forex, złotem, DAX-em albo wieloma rynkami naraz, i chcą drobno dobierać wielkość pozycji. Statyczny drawdown w procentach daje więcej spokoju.</p>
<p>W <a href="../#quiz">porównywarce</a> przełączysz się między firmami futures i CFD.</p>`
},
{
  slug: "jak-nie-spalic-konta", grupa: "Masz problem?", czas: 6, cta: "kalkulator",
  tytul: "Jak nie spalić konta prop: 7 najczęstszych błędów",
  opis: "Dlaczego traderzy tracą konta prop firm: za duże ryzyko, overtrading, revenge trading, news, nieznajomość reguł. Jak każdy z tych błędów naprawić.",
  powiazane: ["drawdown-statyczny-trailing", "dzienny-limit-straty", "koszt-resetu-i-aktywacji"],
  html: `
<p>Większość kont nie przepada przez złą strategię, tylko przez kilka powtarzalnych błędów. Oto najczęstsze i co z nimi zrobić.</p>
<h2>1. Za duże ryzyko na transakcję</h2>
<p>Ryzykowanie 1 000 USD na koncie z drawdownem 2 000 USD oznacza, że dwie straty kończą test. Bezpieczny punkt startu to <b>5–10% drawdownu na transakcję</b>. Wielkość pozycji policzysz w <a href="../kalkulator/">kalkulatorze</a>.</p>
<h2>2. Pośpiech, żeby zaliczyć szybko</h2>
<p>Cel zysku nie ma terminu u większości firm. Presja „przejdę w 2 dni” prowadzi do większych pozycji i spalonego konta.</p>
<h2>3. Overtrading</h2>
<p>Więcej transakcji to więcej prowizji i więcej okazji do błędu. Ustal maksymalną liczbę transakcji dziennie i trzymaj się jej.</p>
<h2>4. Revenge trading</h2>
<p>Po stracie chcesz się „odegrać” i podwajasz pozycję. Zasada: po 2 stratach z rzędu kończysz dzień.</p>
<h2>5. Handel na danych makro</h2>
<p>CPI, NFP czy decyzje Fed potrafią przeskoczyć stop o wiele punktów. Część firm zabrania handlu tuż przed publikacją. Sprawdź kalendarz przed sesją.</p>
<h2>6. Nieznajomość reguł</h2>
<p>Trailing intraday, limit pozycji, zakaz trzymania przez weekend, konsystencja. Najwięcej kont przepada przez regułę, o której trader nie wiedział. Przeczytaj <a href="../opinie/">opis reguł swojej firmy</a>.</p>
<h2>7. Brak dziennika</h2>
<p>Bez zapisu transakcji nie wiesz, który błąd się powtarza. Notuj wejście, wyjście, powód i emocje. Po 20 transakcjach zobaczysz wzorzec.</p>
<div class="tip"><b>Plan na jutro:</b> stały procent ryzyka, własny stop dzienny o połowę niższy niż limit firmy, maksymalnie 3 transakcje i koniec po 2 stratach.</div>`
}
];

/* Słowniczek: [termin, definicja, slug artykułu albo ""] */
module.exports.slowniczek = [
  ["Challenge / ewaluacja", "Płatny test, w którym musisz osiągnąć cel zysku bez łamania reguł.", "jak-dziala-prop-firma"],
  ["Konto funded", "Konto po zaliczonej ewaluacji, z którego możesz wypłacać zysk.", "jak-dziala-prop-firma"],
  ["Cel zysku (profit target)", "Zysk, który musisz osiągnąć, żeby zaliczyć etap.", "jak-dziala-prop-firma"],
  ["Max drawdown", "Granica straty całego konta. Jej przekroczenie kończy konto.", "drawdown-statyczny-trailing"],
  ["Drawdown statyczny", "Granica straty liczona od salda startowego, nie przesuwa się.", "drawdown-statyczny-trailing"],
  ["Trailing drawdown", "Granica straty, która podnosi się za Twoim najwyższym saldem lub equity.", "drawdown-statyczny-trailing"],
  ["Limit dzienny (daily loss)", "Maksymalna strata jednego dnia.", "dzienny-limit-straty"],
  ["Konsystencja", "Limit udziału najlepszego dnia w całym zysku.", "regula-konsystencji"],
  ["Min. dni handlu", "Najmniejsza liczba dni z transakcją potrzebna do zaliczenia etapu.", "minimalna-liczba-dni"],
  ["Podział zysku (profit split)", "Procent zysku, który dostajesz przy wypłacie.", "wyplaty-z-prop-firmy"],
  ["Reset", "Ponowne rozpoczęcie ewaluacji po złamaniu reguły, za niższą opłatą.", "koszt-resetu-i-aktywacji"],
  ["Opłata aktywacyjna", "Opłata za uruchomienie konta funded po zaliczeniu testu.", "koszt-resetu-i-aktywacji"],
  ["Skalowanie", "Zwiększenie kapitału konta funded po spełnieniu warunków.", "skalowanie-konta"],
  ["EOD", "End of day, czyli liczone na zamknięcie dnia.", "drawdown-statyczny-trailing"],
  ["Equity", "Saldo konta razem z wynikiem otwartych pozycji.", "dzienny-limit-straty"],
  ["Kontrakt bezterminowy (perpetual, perps)", "Futures bez daty wygaśnięcia, potocznie „perps”. Zamiast rolowania pozycji płacisz albo dostajesz funding.", "kontrakty-bezterminowe"],
  ["Funding", "Regularna opłata między kupującymi i sprzedającymi, która trzyma cenę kontraktu bezterminowego blisko rynku.", "kontrakty-bezterminowe"],
  ["Mini / micro kontrakt", "Wielkości kontraktów futures, np. NQ = 20 USD za punkt, MNQ = 2 USD za punkt.", "futures-czy-cfd"]
];
