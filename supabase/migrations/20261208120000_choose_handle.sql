-- Choose your own handle (owner, Nov 2026: "@lizaberdour4651 looks auto-generated").
--
-- Handles were made at sign-up (name + four digits) and couldn't be changed. People still can't write the handle
-- column directly; they change it only through set_handle(), which tidies it, checks the rules, says plainly when a
-- handle is taken or reserved, and limits how often it can change (so handles can't be churned or squatted).
-- Safe to run twice.

-- Each change, so the limit can be counted. Nobody reads or writes this through the app: only set_handle() does.
create table if not exists public.handle_changes (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  old_handle text not null,
  new_handle text not null,
  changed_at timestamptz not null default now()
);
create index if not exists handle_changes_user_idx on public.handle_changes (user_id, changed_at desc);
alter table public.handle_changes enable row level security;
revoke all on public.handle_changes from anon, authenticated;

-- Change your own handle. Returns the handle as saved ("liz_travels").
-- Rules: 3–30 characters, lowercase letters, numbers and underscores (the same rule the table has always had);
-- capitals, spaces around it and a leading "@" are tidied away rather than refused. Not one of a few reserved words.
-- Not someone else's. At most 5 changes in 30 days.
create or replace function public.set_handle(p_handle text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_new text := lower(btrim(coalesce(p_handle, '')));
  v_old text;
begin
  if v_me is null then
    raise exception 'Not signed in';
  end if;
  v_new := regexp_replace(v_new, '^@+', '');

  select handle into v_old from public.profiles where id = v_me;
  if v_old is null then
    raise exception 'No profile';
  end if;
  if v_new = v_old then
    return v_old;
  end if;

  if v_new !~ '^[a-z0-9_]{3,30}$' then
    raise exception 'HANDLE_INVALID: 3 to 30 letters, numbers or underscores';
  end if;
  if v_new = any (array['admin', 'administrator', 'support', 'help', 'official', 'staff', 'team', 'cova', 'covaapp', 'cova_app',
                        'postcard', 'postcards', 'moderator', 'security', 'privacy', 'settings', 'someone', 'everyone', 'you', 'null', 'undefined']) then
    raise exception 'HANDLE_RESERVED: that handle isn''t available';
  end if;
  if exists (select 1 from public.profiles where handle = v_new and id <> v_me) then
    raise exception 'HANDLE_TAKEN: that handle is taken';
  end if;
  if (select count(*) from public.handle_changes where user_id = v_me and changed_at > now() - interval '30 days') >= 5 then
    raise exception 'HANDLE_LIMIT: you''ve changed your handle a few times lately. Try again in a few weeks';
  end if;

  begin
    update public.profiles set handle = v_new where id = v_me;
  exception when unique_violation then
    -- Someone took it in the same moment.
    raise exception 'HANDLE_TAKEN: that handle is taken';
  end;
  insert into public.handle_changes (user_id, old_handle, new_handle) values (v_me, v_old, v_new);
  return v_new;
end;
$$;

revoke all on function public.set_handle(text) from public, anon;
grant execute on function public.set_handle(text) to authenticated;
