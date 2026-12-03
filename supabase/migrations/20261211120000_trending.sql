-- Trending on Explore (owner, 3 Dec 2026: "rank places by activity on our app over the last 30 days … compare against
-- the previous period … ignore activity from the same user repeated many times … recalculate daily").
--
-- trending_counts() gives, per place, how many DIFFERENT people did each thing in the last 30 days and in the 30 days
-- before: posted a trip there, added it to Want to go, added it to another board, looked at its page. Counting
-- people rather than actions means one person posting ten trips or saving a place over and over counts once.
-- The app turns these counts into the ranking (src/lib/trending.ts), so the weights live in one place.
--
-- Privacy:
--   * only totals, never who
--   * a place is left out unless at least 3 different people were active on it in the last 30 days
--   * trips count only when shared (never "Just me"), and only at places from the shared starting list of place names
--     (destinations.created_by is null), so a private name like "Grandma's house" never comes out
--   * board and view counts only use the app's place pages (place_slug)
--
-- Worked out once a day: the first call each day computes and stores the day's counts in trending_daily; later calls
-- that day read them back. It also returns the counts from 7 days ago, for the "moved up since last week" arrows.
-- Nobody reads trending_daily directly.

create table if not exists public.trending_daily (
  day date primary key,
  counts jsonb not null,
  computed_at timestamptz not null default now()
);
alter table public.trending_daily enable row level security;
revoke all on public.trending_daily from public, anon, authenticated;

create or replace function public.trending_counts()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
  v_now timestamptz := now();
  v_counts jsonb;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;

  select counts into v_counts from public.trending_daily where day = v_today;
  if v_counts is null then
    with acts as (
      -- Trips: shared ones, at a starting-list place, by when they were posted. Key = the place's name.
      select 'name'::text as key_kind, lower(btrim(d.name)) as key, t.owner_id as who, 'trip'::text as what, t.created_at as at
      from public.trips t
      join public.trip_stops s on s.trip_id = t.id and s.position = 0
      join public.destinations d on d.id = s.destination_id
      where t.visibility = 'friends' and d.created_by is null and t.created_at >= v_now - interval '60 days'
      union all
      -- Want to go and other boards: places with a page, by when they were added.
      select 'slug', i.place_slug, i.owner_id, case when b.kind = 'wish' then 'want' else 'board' end, i.created_at
      from public.board_items i
      join public.boards b on b.id = i.board_id
      where i.place_slug is not null and coalesce(i.kind, 'place') = 'place' and i.created_at >= v_now - interval '60 days'
      union all
      -- Page views: the latest visit counts for this period, a first visit before that for the previous one.
      select 'slug', v.place_slug, v.owner_id, 'view', v.last_viewed_at
      from public.place_views v
      where v.last_viewed_at >= v_now - interval '30 days'
      union all
      select 'slug', v.place_slug, v.owner_id, 'view', v.first_viewed_at
      from public.place_views v
      where v.first_viewed_at >= v_now - interval '60 days' and v.first_viewed_at < v_now - interval '30 days'
    ),
    windowed as (
      select key_kind, key, who, what, (at >= v_now - interval '30 days') as recent from acts
    ),
    per_place as (
      select key_kind, key,
             count(distinct who) filter (where recent) as people,
             count(distinct who) filter (where recent and what = 'trip') as trips,
             count(distinct who) filter (where recent and what = 'want') as wants,
             count(distinct who) filter (where recent and what = 'board') as boards,
             count(distinct who) filter (where recent and what = 'view') as views,
             count(distinct who) filter (where not recent and what = 'trip') as p_trips,
             count(distinct who) filter (where not recent and what = 'want') as p_wants,
             count(distinct who) filter (where not recent and what = 'board') as p_boards,
             count(distinct who) filter (where not recent and what = 'view') as p_views
      from windowed
      group by key_kind, key
    )
    select jsonb_build_object(
      'day', v_today,
      'active_people', (select count(distinct who) from windowed where recent),
      'places', coalesce((
        select jsonb_agg(jsonb_build_object('kind', key_kind, 'key', key, 'trips', trips, 'wants', wants, 'boards', boards, 'views', views,
                                            'p_trips', p_trips, 'p_wants', p_wants, 'p_boards', p_boards, 'p_views', p_views) order by people desc)
        from per_place where people >= 3), '[]'::jsonb)
    ) into v_counts;

    insert into public.trending_daily (day, counts) values (v_today, v_counts) on conflict (day) do nothing;
    select counts into v_counts from public.trending_daily where day = v_today;
    -- Keep two months of days, no more.
    delete from public.trending_daily where day < v_today - 60;
  end if;

  return jsonb_build_object('today', v_counts, 'week_ago', (select counts from public.trending_daily where day = v_today - 7));
end;
$$;
revoke execute on function public.trending_counts() from public, anon;
grant execute on function public.trending_counts() to authenticated;
