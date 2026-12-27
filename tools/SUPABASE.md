# Supabase: logowanie i synchronizacja dziennika

Dziennik działa bez konta (dane w przeglądarce). Po zalogowaniu magic linkiem
dane dziennika i menedżera kont synchronizują się z kontem użytkownika
w Supabase (tabela `public.user_data`, jeden wiersz JSON na użytkownika, RLS).

## Konfiguracja jednorazowa w panelu Supabase

1. **SQL**: Supabase → SQL Editor → wklej zawartość `tools/supabase-schema.sql`
   → Run. Tworzy tabelę `user_data` z Row Level Security: użytkownik ma dostęp
   wyłącznie do własnego wiersza.
2. **Adresy przekierowań**: Supabase → Authentication → URL Configuration:
   - Site URL: `https://edgecapital.pl`
   - Redirect URLs:
     - `https://edgecapital.pl/dziennik/`
     - `http://localhost:*/dziennik/` (testy lokalne)

## Jak działa synchronizacja

- Klient: `assets/supabase-sync.js` (supabase-js z CDN, publishable key —
  klucz publiczny, bezpieczeństwo zapewniają polityki RLS).
- Payload: `{ v: 1, journal: <ec_journal_v1>, konta: <ec.konta.v1>, savedAt }`
  zapisywany w `user_data.data`.
- Po zalogowaniu: pusta chmura + dane lokalne → wgrywamy lokalne; obie strony
  z danymi → wygrywa nowsza wersja (`updated_at` w chmurze vs lokalny
  znacznik ostatniej zmiany `ec_sync_local_updated_at`).
- Zmiany lokalne wysyłane są z opóźnieniem ok. 2 s (debounce), tylko gdy
  użytkownik jest zalogowany. Błąd sieci nie blokuje dziennika lokalnego,
  panel konta pokazuje wtedy „brak synchronizacji”.
- Logowanie nie jest zgodą marketingową; alerty mailowe (Kitt) to osobna zgoda.
