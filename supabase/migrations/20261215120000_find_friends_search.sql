-- Find friends (owner, 5 Dec 2026: "a simple search-first screen", like Instagram's search). One search as you type:
--
-- find_people(q): people by first name, last name, full name or @username, from the first letter. Capitals and common
-- accents are ignored ("zoe" finds Zoë), and from three letters small slips are forgiven: a missing or extra letter
-- ("hariet" finds Harriet; pg_trgm word similarity), two letters swapped ("jhon" finds John), or from four letters one
-- wrong letter (two from seven letters; fuzzystrmatch). Ranked: exact matches first, then names or usernames starting with what's typed, then everyone else;
-- within each, people you follow each other with, then people you follow, then people who follow you, then people with
-- friends in common, then the closest spelling. Each person comes with your follow status, whether they follow you,
-- how many people you follow follow them, and the name of one of them ("Followed by Harriet").
--
-- Privacy (as search_people_follows): never you, never anyone blocked either way; under-18s only for people who already
-- follow them or whom they follow (rule 3). Private accounts can be found, but only their name, username and (if you
-- know each other) picture: their trips and boards stay behind profile_card's rules. Pictures only for people you know
-- or public profiles, as in search_people_to_invite (and as storage's can_see_photo allows).
--
-- Fast with many people: each name's plain form is kept in its own column (profiles.name_plain, filled in by the
-- database whenever a name changes), with trigram indexes on it and on the username; slips are only looked for when
-- what's typed finds few people; and friends in common are counted only for the best 200 candidates.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists fuzzystrmatch with schema extensions;

-- name_plain runs plain_name() whenever someone changes their name, as that person, so signed-in people need to be
-- allowed to run it (it only lower-cases and drops accents; without this, renaming yourself would fail).
grant execute on function public.plain_name(text) to authenticated;

alter table public.profiles add column if not exists name_plain text generated always as (public.plain_name(name)) stored;
create index if not exists profiles_name_plain_trgm on public.profiles using gin (name_plain extensions.gin_trgm_ops);
create index if not exists profiles_handle_trgm on public.profiles using gin (handle extensions.gin_trgm_ops);

create or replace function public.find_people(p_query text)
returns table (
  id uuid,
  handle text,
  name text,
  avatar_path text,
  is_public boolean,
  status text,
  follows_you boolean,
  mutuals integer,
  followed_by text,
  match_rank integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_q text := public.plain_name(btrim(regexp_replace(regexp_replace(coalesce(p_query, ''), '^\s*@', ''), '\s+', ' ', 'g')));
  v_like text;
  v_len integer;
  v_swaps text[];
  v_slips integer;
  v_fuzzy boolean := false;
begin
  if v_me is null then
    raise exception 'Not signed in';
  end if;
  v_len := char_length(v_q);
  if v_len < 1 or v_len > 60 then
    return;
  end if;
  v_like := replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_');
  v_slips := case when v_len >= 7 then 2 else 1 end;
  -- What's typed with two neighbouring letters swapped, for "jhon" → john.
  select coalesce(array_agg(overlay(v_q placing substr(v_q, i + 1, 1) || substr(v_q, i, 1) from i for 2)), '{}')
    into v_swaps from generate_series(1, v_len - 1) i;
  -- Slips (swapped or wrong letters) are only looked for when what's typed finds few people as it is.
  if v_len >= 3 then
    v_fuzzy := (select count(*) from (
                  select 1 from public.profiles p
                  where p.name_plain like '%' || v_like || '%' or p.handle like '%' || v_like || '%'
                  limit 10) x) < 10;
  end if;

  return query
    with my_out as (select f.followee_id as uid, f.status from public.follows f where f.follower_id = v_me),
    my_in as (select f.follower_id as uid from public.follows f where f.followee_id = v_me and f.status = 'accepted'),
    blocked as (select b.blocked_id as uid from public.blocks b where b.blocker_id = v_me
                union select b.blocker_id from public.blocks b where b.blocked_id = v_me),
    candidates as (
      select p.id, p.handle, p.name, p.avatar_path, p.is_public, p.name_plain as pname
      from public.profiles p
      where p.id <> v_me
        and (
          p.name_plain like v_like || '%'
          or p.name_plain like '% ' || v_like || '%'
          or p.handle like v_like || '%'
          or (v_len >= 2 and (p.name_plain like '%' || v_like || '%' or p.handle like '%' || v_like || '%'))
          or (v_len >= 3 and (v_q operator(extensions.<%) p.name_plain or v_q operator(extensions.<%) p.handle))
          or (v_fuzzy and exists (
                select 1 from unnest(string_to_array(p.name_plain, ' ') || p.handle) w
                where left(w, v_len) = any (v_swaps)
                   or (v_len >= 4 and left(w, 1) = left(v_q, 1)
                       and extensions.levenshtein_less_equal(left(w, v_len), v_q, v_slips) <= v_slips)))
        )
    ),
    allowed as (
      select c.*,
             (o.status = 'accepted') is true as i_follow,
             i.uid is not null as follows_me,
             o.status as my_status,
             case
               when c.handle = v_q or c.pname = v_q then 4                                    -- the whole name or username
               when v_q = any (string_to_array(c.pname, ' ')) then 3                           -- a whole first or last name
               when c.pname like v_like || '%' or c.pname like '% ' || v_like || '%' or c.handle like v_like || '%' then 2
               when c.pname like '%' || v_like || '%' or c.handle like '%' || v_like || '%' then 1
               else 0                                                                           -- a small slip
             end as tier
      from candidates c
      left join my_out o on o.uid = c.id
      left join my_in i on i.uid = c.id
      left join public.profile_private pp on pp.id = c.id
      where c.id not in (select uid from blocked)
        -- Rule 3: under-18s only for people they already follow or who follow them.
        and (pp.date_of_birth <= (current_date - interval '18 years')::date or o.status = 'accepted' or i.uid is not null)
    ),
    best as (
      select a.*,
             case when a.i_follow and a.follows_me then 3 when a.i_follow then 2 when a.follows_me then 1 else 0 end as closeness
      from allowed a
      order by (case when a.tier >= 3 then 3 when a.tier = 2 then 2 else 1 end) desc,
               (case when a.i_follow and a.follows_me then 3 when a.i_follow then 2 when a.follows_me then 1 else 0 end) desc,
               a.tier desc
      limit 200
    ),
    scored as (
      select b.*,
             (select count(*)::integer
                from public.follows f
                join my_out mine on mine.uid = f.follower_id and mine.status = 'accepted'
               where f.followee_id = b.id and f.status = 'accepted') as in_common,
             (select pr.name
                from public.follows f
                join my_out mine on mine.uid = f.follower_id and mine.status = 'accepted'
                join public.profiles pr on pr.id = f.follower_id
               where f.followee_id = b.id and f.status = 'accepted'
                 and f.follower_id not in (select uid from blocked)
               order by (f.follower_id in (select uid from my_in)) desc, f.created_at
               limit 1) as one_in_common,
             greatest(extensions.word_similarity(v_q, b.pname), extensions.word_similarity(v_q, b.handle)) as spelling
      from best b
    )
    select s.id, s.handle, s.name,
           case when s.i_follow or s.follows_me or s.is_public then s.avatar_path end,
           s.is_public,
           case s.my_status when 'accepted' then 'following' when 'pending' then 'requested' else 'none' end,
           s.follows_me,
           s.in_common,
           s.one_in_common,
           s.tier
    from scored s
    order by (case when s.tier >= 3 then 3 when s.tier = 2 then 2 else 1 end) desc,
             s.closeness desc,
             s.in_common desc,
             s.tier desc,
             s.spelling desc,
             lower(s.name)
    limit 25;
end;
$$;
revoke execute on function public.find_people(text) from public, anon;
grant execute on function public.find_people(text) to authenticated;
