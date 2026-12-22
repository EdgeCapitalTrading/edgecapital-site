-- Edge Capital: konta użytkowników. Uruchom raz w Supabase: SQL Editor → New query → wklej całość → Run.
-- Każdy użytkownik ma jeden wiersz z dziennikiem (EdgeJournal) i kontami prop (menedżer kont).
-- Dostęp: zalogowany użytkownik widzi i zmienia tylko swój wiersz (Row Level Security).

create table if not exists public.dane_uzytkownika (
  user_id   uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  dziennik  jsonb,
  konta     jsonb,
  zmieniono timestamptz not null default clock_timestamp(),
  constraint dane_rozmiar check (coalesce(octet_length(dziennik::text), 0) + coalesce(octet_length(konta::text), 0) < 5000000)
);

alter table public.dane_uzytkownika enable row level security;

drop policy if exists "wlasne dane: odczyt" on public.dane_uzytkownika;
drop policy if exists "wlasne dane: dodanie" on public.dane_uzytkownika;
drop policy if exists "wlasne dane: zmiana" on public.dane_uzytkownika;
drop policy if exists "wlasne dane: usuniecie" on public.dane_uzytkownika;
create policy "wlasne dane: odczyt" on public.dane_uzytkownika for select to authenticated using ((select auth.uid()) = user_id);
create policy "wlasne dane: dodanie" on public.dane_uzytkownika for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "wlasne dane: zmiana" on public.dane_uzytkownika for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "wlasne dane: usuniecie" on public.dane_uzytkownika for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.dane_uzytkownika from anon;
grant select, insert, update, delete on public.dane_uzytkownika to authenticated;

-- Czas zmiany zawsze z serwera (po nim przeglądarki wykrywają zmiany z innego urządzenia).
create or replace function public.dane_zmieniono() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.zmieniono := clock_timestamp();
  return new;
end $$;

drop trigger if exists dane_zmieniono on public.dane_uzytkownika;
create trigger dane_zmieniono before insert or update on public.dane_uzytkownika
  for each row execute function public.dane_zmieniono();

-- Usunięcie konta przez samego użytkownika (przycisk „Usuń konto” na /konto/). Dane znikają razem z kontem.
create or replace function public.usun_moje_konto() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Brak zalogowanego użytkownika'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.usun_moje_konto() from public, anon;
grant execute on function public.usun_moje_konto() to authenticated;
