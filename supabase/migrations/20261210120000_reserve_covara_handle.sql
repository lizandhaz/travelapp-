-- The app is now called COVARA (owner, 3 Dec 2026): "covara" (and covaraapp, covara_app) join the handles nobody can
-- choose, so no one can pass themselves off as the app. Same set_handle() as 20261208120000_choose_handle.sql otherwise.
-- (Anyone who already chose one of these keeps it; the owner can change it in the Supabase dashboard if needed.)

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
                        'covara', 'covaraapp', 'covara_app',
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
