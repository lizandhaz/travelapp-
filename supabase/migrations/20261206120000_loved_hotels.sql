-- Hotels you love (owner, Nov 2026: "I love Ikos on Crete, but I couldn't find it or add it anywhere").
-- One row per person per hotel: picked from the app's hotel search, or added yourself when the app doesn't know it
-- (custom = true). Saved to your account so it follows you to a new phone. Private to its owner: nobody else,
-- followers included, can read it.
--
-- Hotels people add themselves are flagged for the owner to review: review_status starts as 'new' and only the
-- owner changes it in the Supabase dashboard (Table Editor → loved_hotels, filter custom = true): 'added' once it's in
-- the app's hotel lists, 'not_added' if it isn't a real place to stay. People can't set or change it.
-- Safe to run twice.

create table if not exists public.loved_hotels (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  -- The place it's in ("Crete", or what someone typed for a hotel they added).
  place_name text not null default '' check (char_length(place_name) <= 120),
  country text not null default '' check (char_length(country) <= 80),
  -- The app's place page, when there is one ("crete").
  place_slug text check (place_slug is null or place_slug ~ '^[a-z0-9-]{1,60}$'),
  custom boolean not null default false,
  review_status text check (review_status in ('new', 'added', 'not_added')),
  created_at timestamptz not null default now()
);

-- The same hotel in the same place only once per person, ignoring case and spaces.
create unique index if not exists loved_hotels_once
  on public.loved_hotels (owner_id, lower(btrim(name)), lower(btrim(place_name)));
create index if not exists loved_hotels_review on public.loved_hotels (review_status) where custom;

alter table public.loved_hotels enable row level security;

drop policy if exists "Owners see their loved hotels" on public.loved_hotels;
create policy "Owners see their loved hotels"
  on public.loved_hotels for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "Owners add loved hotels" on public.loved_hotels;
create policy "Owners add loved hotels"
  on public.loved_hotels for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners remove loved hotels" on public.loved_hotels;
create policy "Owners remove loved hotels"
  on public.loved_hotels for delete to authenticated
  using ((select auth.uid()) = owner_id);

revoke all on public.loved_hotels from anon;
revoke all on public.loved_hotels from authenticated;
-- Add, read and remove; never edit (unlove and love again instead), so review_status stays the owner's.
grant select, delete on public.loved_hotels to authenticated;
grant insert (name, place_name, country, place_slug, custom) on public.loved_hotels to authenticated;

-- Tidies names, starts a hotel someone added as 'new' for review, and keeps each person to 200.
create or replace function public.loved_hotels_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.name := regexp_replace(btrim(new.name), '\s+', ' ', 'g');
  new.place_name := regexp_replace(btrim(coalesce(new.place_name, '')), '\s+', ' ', 'g');
  new.country := btrim(coalesce(new.country, ''));
  new.review_status := case when new.custom then 'new' else null end;
  new.created_at := now();
  if (select count(*) from public.loved_hotels where owner_id = new.owner_id) >= 200 then
    raise exception 'You can love up to 200 hotels';
  end if;
  return new;
end;
$$;

revoke all on function public.loved_hotels_before_insert() from public;

drop trigger if exists loved_hotels_before_insert on public.loved_hotels;
create trigger loved_hotels_before_insert
  before insert on public.loved_hotels
  for each row execute function public.loved_hotels_before_insert();
