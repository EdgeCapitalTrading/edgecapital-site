-- Edge Capital: konta użytkowników. Supabase → SQL Editor → New query → wklej całość → Run.
-- Skrypt można uruchomić wiele razy. Na istniejącym projekcie (tabela user_data z wersji dziennika od Muse)
-- niczego nie usuwa, tylko dokłada: czas zmiany ustawiany przez serwer, limit rozmiaru i usuwanie konta.
-- Każdy użytkownik ma jeden wiersz: data = { v: 1, journal: <dziennik>, konta: <menedżer kont>, savedAt }.

create table if not exists public.user_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

-- Użytkownik widzi i zmienia wyłącznie własny wiersz.
drop policy if exists "user_data_select_own" on public.user_data;
drop policy if exists "user_data_insert_own" on public.user_data;
drop policy if exists "user_data_update_own" on public.user_data;
drop policy if exists "user_data_delete_own" on public.user_data;
create policy "user_data_select_own" on public.user_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_data_insert_own" on public.user_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_data_update_own" on public.user_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "user_data_delete_own" on public.user_data for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.user_data from anon;
grant select, insert, update, delete on public.user_data to authenticated;

-- Limit 5 MB na użytkownika (ochrona przed zapchaniem bazy).
alter table public.user_data drop constraint if exists user_data_rozmiar;
alter table public.user_data add constraint user_data_rozmiar check (octet_length(data::text) < 5000000);

-- Czas zmiany zawsze z serwera: po nim przeglądarki wykrywają zapis z innego urządzenia.
create or replace function public.user_data_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists user_data_updated_at on public.user_data;
create trigger user_data_updated_at before insert or update on public.user_data
  for each row execute function public.user_data_updated_at();

-- Usunięcie konta przez samego użytkownika (przycisk „Usuń konto” na /konto/). Dane znikają razem z kontem.
create or replace function public.usun_moje_konto() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Brak zalogowanego użytkownika'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.usun_moje_konto() from public, anon;
grant execute on function public.usun_moje_konto() to authenticated;
