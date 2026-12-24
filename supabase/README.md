# Konta użytkowników: uruchomienie Supabase

Logowanie i rejestracja na edgecapital.pl działają na Supabase (darmowy plan wystarczy na start).
Dopóki w `assets/config.js` nie ma adresu projektu, strona nie pokazuje przycisku logowania.

## 1. Projekt (5 minut)

1. Załóż konto na supabase.com i kliknij **New project**.
2. Nazwa: `edgecapital`, region: **Central EU (Frankfurt)**, ustaw hasło do bazy i zapisz je u siebie (nie wysyłaj go nikomu).
3. **SQL Editor → New query**: wklej całą zawartość `supabase/schema.sql` i kliknij **Run**. Powinno pokazać „Success”.

## 2. Adresy strony

**Authentication → URL Configuration:**
- Site URL: `https://edgecapital.pl`
- Redirect URLs: dodaj `https://edgecapital.pl/konto/` oraz `https://www.edgecapital.pl/konto/`

## 3. E-maile z edgecapital.pl przez Resend (wymagane przed startem)

Wbudowana poczta Supabase wysyła tylko 2 e-maile na godzinę na cały projekt i nie pozwala w darmowym planie zmienić treści na polską.
Dlatego potwierdzenia i linki do logowania wysyłamy przez Resend: darmowo do 3000 e-maili miesięcznie i 100 dziennie, 1 domena.
Brevo odpada, bo jego zasady wykluczają wszystko, co dotyczy forexu („All forex trading related”) i nie robią wyjątku dla e-maili transakcyjnych.

1. Załóż konto na resend.com. W **Domains → Add Domain** wpisz `edgecapital.pl` i dodaj pokazane rekordy w strefie DNS w OVH (Web Cloud → Nazwy domen → edgecapital.pl → Strefa DNS). Poczekaj, aż Resend pokaże domenę jako zweryfikowaną.
2. W Resend: **API Keys → Create API Key**, uprawnienie „Sending access”, tylko dla domeny edgecapital.pl. Skopiuj klucz i wklej go od razu w Supabase (krok 3). Nie wysyłaj go nikomu.
3. W Supabase: **Authentication → Emails → SMTP Settings**, włącz **Enable custom SMTP**:
   - Sender email: `konto@edgecapital.pl`, sender name: `Edge Capital`
   - Host: `smtp.resend.com`, port: `465`
   - Username: `resend`, password: klucz API z Resend
4. **Authentication → Rate Limits**: limit e-maili ustaw na 30 na godzinę (wystarczy na start).
5. **Authentication → Emails → Templates**: wklej polskie treści z sekcji niżej.

## 4. Klucze do strony

**Project Settings → API Keys**: skopiuj **Project URL** i **Publishable key** (`sb_publishable_…`).
Oba są jawne i mogą trafić do czatu albo do `assets/config.js`.

**Nigdy nie wysyłaj i nie wklejaj nigdzie klucza „Secret” (`sb_secret_…`) ani „service_role”.** Daje on pełny dostęp do bazy z pominięciem zabezpieczeń.

## 5. Opcjonalnie: logowanie przez Google

Authentication → Sign In / Providers → Google. Wymaga projektu w Google Cloud (OAuth client ID). Po włączeniu ustaw `google: true` w `assets/config.js`.

## Darmowy plan: o czym pamiętać

- Do 50 000 aktywnych użytkowników miesięcznie i 500 MB bazy.
- Projekt bez żadnego ruchu przez tydzień zostaje wstrzymany. Przy działającej stronie to się nie zdarza, a w razie czego wznawia się go jednym kliknięciem w panelu.
- Darmowy plan nie ma automatycznych kopii bazy. Przy płatnym Pro (25 USD miesięcznie) są codzienne kopie.

## Polskie treści e-maili

**Confirm signup**, temat: `Potwierdź konto w Edge Capital`
```html
<h2>Witaj w Edge Capital</h2>
<p>Kliknij, aby potwierdzić adres e-mail i zalogować się:</p>
<p><a href="{{ .ConfirmationURL }}">Potwierdzam adres e-mail</a></p>
<p>Jeśli to nie Ty zakładałeś konto, zignoruj tę wiadomość.</p>
```

**Magic Link**, temat: `Twój link do logowania w Edge Capital`
```html
<h2>Logowanie do Edge Capital</h2>
<p><a href="{{ .ConfirmationURL }}">Zaloguj się</a></p>
<p>Link działa przez godzinę i tylko raz. Jeśli to nie Ty prosiłeś o logowanie, zignoruj tę wiadomość.</p>
```

**Reset Password**, temat: `Ustaw nowe hasło w Edge Capital`
```html
<h2>Nowe hasło</h2>
<p><a href="{{ .ConfirmationURL }}">Ustaw nowe hasło</a></p>
<p>Jeśli to nie Ty prosiłeś o zmianę hasła, zignoruj tę wiadomość. Twoje obecne hasło dalej działa.</p>
```

**Change Email Address**, temat: `Potwierdź nowy adres e-mail`
```html
<h2>Zmiana adresu e-mail</h2>
<p><a href="{{ .ConfirmationURL }}">Potwierdzam zmianę na {{ .NewEmail }}</a></p>
```
