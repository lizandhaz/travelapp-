-- Inviting people to a board by typing their name (owner, 4 Dec 2026).
--
-- 1. search_people_to_invite(q): people to invite as you type. People you know (you follow them or they follow you)
--    from the first letter; from two letters, anyone else on the app who's an adult, if you're an adult too (rule 3:
--    under-18s are never found by people who don't already know them, and an under-18 only invites people they know,
--    as with join codes). Never you, and never anyone blocked either way.
-- 2. invite_to_board: as before (20261212120000_shared_boards.sql), but an adult may now also invite another adult they
--    don't know yet, up to 50 such invites a day. Everything else is unchanged.

-- Lower case, common accents dropped, so "zoe" finds "Zoë". Not callable by users.
create or replace function public.plain_name(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select lower(translate(coalesce(p_text, ''),
    'ÀÁÂÃÄÅàáâãäåÈÉÊËèéêëÌÍÎÏìíîïÒÓÔÕÖØòóôõöøÙÚÛÜùúûüÑñÇçÝýÿ',
    'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOOooooooUUUUuuuuNnCcYyy'));
$$;
revoke execute on function public.plain_name(text) from public, anon, authenticated;

create or replace function public.search_people_to_invite(p_query text)
returns table (id uuid, handle text, name text, avatar_path text, i_follow boolean, follows_you boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_q text := public.plain_name(btrim(regexp_replace(coalesce(p_query, ''), '^\s*@', '')));
  v_like text;
  v_adult boolean;
begin
  if v_me is null then
    raise exception 'Not signed in';
  end if;
  if char_length(v_q) < 1 or char_length(v_q) > 60 then
    return;
  end if;
  v_like := replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_');
  v_adult := public.is_adult(v_me);
  return query
    with found as (
      select p.id, p.handle, p.name, p.avatar_path, p.is_public,
             public.follows_accepted(v_me, p.id) as i_follow,
             public.follows_accepted(p.id, v_me) as follows_you,
             public.plain_name(p.name) as pname
      from public.profiles p
      where p.id <> v_me
        and not public.blocked_between(v_me, p.id)
    )
    select f.id, f.handle, f.name,
           case when f.i_follow or f.follows_you or f.is_public then f.avatar_path end,
           f.i_follow, f.follows_you
    from found f
    where (
        -- One letter: the start of a name, a word in it, or a handle.
        f.pname like v_like || '%' or f.pname like '% ' || v_like || '%' or f.handle like v_like || '%'
        or (char_length(v_q) >= 2 and (f.pname like '%' || v_like || '%' or f.handle like '%' || v_like || '%'))
      )
      and (
        f.i_follow or f.follows_you
        or (char_length(v_q) >= 2 and v_adult and public.is_adult(f.id))
      )
    order by (f.i_follow and f.follows_you) desc, f.i_follow desc, f.follows_you desc,
             (f.handle = v_q) desc,
             (f.pname like v_like || '%' or f.pname like '% ' || v_like || '%') desc,
             (f.handle like v_like || '%') desc,
             lower(f.name)
    limit 20;
end;
$$;
revoke execute on function public.search_people_to_invite(text) from public, anon;
grant execute on function public.search_people_to_invite(text) to authenticated;

create or replace function public.invite_to_board(p_board uuid, p_users uuid[], p_role text default 'editor')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_board public.boards := public.own_shareable_board(p_board);
  v_user uuid;
  v_new integer := 0;
  v_rows integer;
  v_strangers integer;
begin
  if p_role not in ('editor', 'viewer') then
    raise exception 'Choose editor or viewer';
  end if;
  if coalesce(array_length(p_users, 1), 0) = 0 then
    return 0;
  end if;
  if array_length(p_users, 1) > 20 then
    raise exception 'A board can have up to 20 people';
  end if;
  foreach v_user in array (select array_agg(distinct u) from unnest(p_users) u) loop
    if v_user = v_me then
      continue;
    end if;
    if not exists (select 1 from public.profiles where id = v_user) or public.blocked_between(v_me, v_user) then
      raise exception 'That person isn''t on the app';
    end if;
    if not public.i_know(v_user) then
      -- Someone you don't know yet: only between adults (rule 3), and not too many a day.
      if not (public.is_adult(v_me) and public.is_adult(v_user)) then
        raise exception 'You can invite people you follow or who follow you';
      end if;
      if not exists (select 1 from public.board_members where board_id = v_board.id and user_id = v_user) then
        select count(*) into v_strangers
        from public.board_members m
        where m.invited_by = v_me and m.created_at > now() - interval '1 day' and not public.i_know(m.user_id);
        if v_strangers >= 50 then
          raise exception 'You’ve invited a lot of new people today. Try again tomorrow.';
        end if;
      end if;
    end if;
    if (select count(*) from public.board_members where board_id = v_board.id) >= 20
       and not exists (select 1 from public.board_members where board_id = v_board.id and user_id = v_user) then
      raise exception 'A board can have up to 20 people';
    end if;
    insert into public.board_members (board_id, user_id, role, status, invited_by)
    values (v_board.id, v_user, p_role, 'invited', v_me)
    on conflict (board_id, user_id) do nothing;
    get diagnostics v_rows = row_count;
    v_new := v_new + v_rows;
  end loop;
  return v_new;
end;
$$;
revoke execute on function public.invite_to_board(uuid, uuid[], text) from public, anon;
grant execute on function public.invite_to_board(uuid, uuid[], text) to authenticated;
