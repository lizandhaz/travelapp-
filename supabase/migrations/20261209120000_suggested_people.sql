-- Popular on COVA (owner, 1 Dec 2026: "if they have no friends, do popular on cova … users with similar taste and are
-- popular on cova"). Home's feed suggests people to follow while you follow nobody.
--
-- suggested_people(p_limit) gives public, adult profiles (rule 3: under-18s are never suggested to anyone), most
-- followed first, leaving out:
--   * you, and anyone you already follow or have asked to follow
--   * anyone blocked either way
-- For each: name, handle, profile picture path (a public adult's picture is already viewable, can_see_photo),
-- accepted followers, and, only if they share their trips with everyone, how many trips they share and the places on
-- them (main place of each, at most 30). The app compares those places with your taste to pick who to show and why.
-- "Just me" trips are never counted or named.

create or replace function public.suggested_people(p_limit integer default 40)
returns table (id uuid, name text, handle text, avatar_path text, followers integer, trips integer, places text[], follows_you boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Not signed in';
  end if;
  return query
    with candidates as (
      select p.id, p.name, p.handle, p.avatar_path, p.created_at,
             public.shares_with_everyone(p.id, 'trips') as shares
      from public.profiles p
      where p.id <> v_me
        and p.is_public
        and public.is_adult(p.id)
        and not public.blocked_between(v_me, p.id)
        and not exists (select 1 from public.follows f where f.follower_id = v_me and f.followee_id = p.id)
    )
    select c.id, c.name, c.handle, c.avatar_path,
           (select count(*)::integer from public.follows f where f.followee_id = c.id and f.status = 'accepted'),
           case when c.shares then (select count(*)::integer from public.trips t where t.owner_id = c.id and t.visibility = 'friends') else 0 end,
           case when c.shares then coalesce((
             select array_agg(x.place) from (
               select d.name as place
               from public.trips t
               join public.trip_stops s on s.trip_id = t.id and s.position = 0
               join public.destinations d on d.id = s.destination_id
               where t.owner_id = c.id and t.visibility = 'friends'
               order by t.trip_month desc
               limit 30
             ) x), '{}'::text[]) else '{}'::text[] end,
           public.follows_accepted(c.id, v_me)
    from candidates c
    order by 5 desc, 6 desc, c.created_at desc
    limit least(greatest(coalesce(p_limit, 40), 1), 100);
end;
$$;
revoke execute on function public.suggested_people(integer) from public, anon;
grant execute on function public.suggested_people(integer) to authenticated;
