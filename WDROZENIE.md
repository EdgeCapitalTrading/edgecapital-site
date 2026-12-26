# edgecapital.pl – jak uruchomić stronę

Strona jest statyczna (HTML, CSS, JS, bez serwera i bazy danych). Wystarczy wrzucić cały folder na dowolny hosting plików.

## Co jest w folderze

- `index.html` – strona główna (wykres, kryteria i porównywarka, alerty)
- `kalkulator/`, `jak-to-dziala/` i `o-nas/` – podstrony generowane z `tools/strony.js` (`node tools/generuj-strony.js`)
- `assets/firms.js` – **dane prop firm. Tu wpisujesz ceny, kody rabatowe i linki afiliacyjne** (pola `cena`, `kod`, `rabat`, `link`)
- `assets/app.js` – logika kryteriów i porównywarki; `assets/wykres.js` – symulacja na stronie głównej; `assets/kalkulator.js` – kalkulator konta futures
- `assets/styles.css` – wygląd
- `assets/favicon.svg` – ikonka w karcie przeglądarki

Lokalnie wystarczy otworzyć `index.html` dwuklikiem.

## Opcja A (polecana, za darmo): GitHub Pages + domena z OVHcloud

1. Załóż repozytorium na GitHubie (np. `edgecapital-site`) i wgraj zawartość folderu (przez „Add file → Upload files”).
2. W repozytorium: **Settings → Pages → Source: Deploy from a branch → main / root → Save**.
3. W tym samym miejscu w polu **Custom domain** wpisz `edgecapital.pl` i zapisz.
4. W panelu OVHcloud: **Web Cloud → Nazwy domen → edgecapital.pl → Strefa DNS**:
   - usuń istniejące rekordy **A** i **AAAA** dla samej domeny (pole subdomeny puste) oraz rekord dla `www`, które wskazują na parking OVH,
   - dodaj 4 rekordy **A** dla pustej subdomeny:
     `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - dodaj rekord **CNAME** dla subdomeny `www` → `TWOJ-LOGIN.github.io.` (z kropką na końcu).
5. Poczekaj na propagację DNS (zwykle od kilkunastu minut do kilku godzin), potem w GitHub Pages zaznacz **Enforce HTTPS**.

Aktualizacja strony: edytujesz plik na GitHubie (np. `assets/firms.js`), zapisujesz, po minucie zmiana jest na żywo.

Instrukcja OVH do rekordów: https://docs.ovhcloud.com/pl/guides/web-cloud/domains/dns-zone-records

## Opcja B: hosting WWW w OVHcloud (jeśli wykupiłeś też hosting)

1. W panelu OVH: **Web Cloud → Hosting → FTP-SSH** – tam masz login, serwer i ustawisz hasło FTP.
2. Połącz się programem FileZilla i wgraj zawartość folderu do katalogu `www`.
3. Domena wykupiona razem z hostingiem jest zwykle podpięta automatycznie. Certyfikat SSL (Let's Encrypt) włączysz w zakładce **Multisite**.

## Przed publikacją

- Uzupełnij w `assets/firms.js` ceny, kody i linki afiliacyjne (bez linku przycisk „Przejdź do…” się nie wyświetla).
- Sprawdź reguły firm w ich help center. Dane są z grudnia 2026.
- Stopka zawiera zastrzeżenie, że to serwis edukacyjny, a nie doradztwo ani fundusz, oraz oznaczenie linków afiliacyjnych. Zostaw je.

## Strony z opiniami i Biblioteka (SEO)

Strony `opinie/*.html`, `biblioteka/*.html`, `sitemap.xml` i `robots.txt` są generowane z `assets/firms.js` i `tools/biblioteka.js` (treści artykułów i słowniczek).
Po każdej zmianie w firms.js albo biblioteka.js (reguły, ceny, kody, linki) uruchom:

    node tools/generuj-strony.js

i wgraj zmienione pliki razem z firms.js. Po pierwszym wdrożeniu dodaj `https://edgecapital.pl/sitemap.xml` w Google Search Console.
