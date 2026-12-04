-- Three test accounts for the developer account switcher (owner, 4 Dec 2026: "3 seeded test accounts that follow
-- each other, with some trips, boards and loved hotels … switch between them instantly without typing passwords").
--
-- * Test Liz (@test_liz), Test Haz (@test_haz) and Test Susan (@test_susan), all adults with PRIVATE profiles, so they
--   never appear in "Popular on …" suggestions (public adults only) and only people they follow see their trips.
-- * They sign in with a password instead of an emailed code, so no email is ever sent to them. Only a one-way
--   bcrypt hash of that password is here (the repo is public); the password itself lives only in the Expo project's
--   "preview" environment (EXPO_PUBLIC_TEST_ACCOUNTS_KEY), so only the preview app can use it. See CLAUDE.md,
--   "Test accounts".
-- * Everything is backdated 100 days, so the test accounts never count towards Trending (last 60 days).
-- * Safe to run twice: if any of the three already exists, nothing is changed.
-- * To remove them later: sign in as each one and use Settings → Delete account, or a new migration that deletes
--   the three ids below from auth.users (everything else goes with them).

create or replace function pg_temp.seed_as(p_user uuid)
returns void
language sql
as $$
  select set_config('request.jwt.claim.sub', coalesce(p_user::text, ''), true),
         set_config('request.jwt.claims', case when p_user is null then '' else json_build_object('sub', p_user, 'role', 'authenticated')::text end, true);
$$;

do $seed$
declare
  v_hash constant text := '$2a$10$0STMuS3BqySVxTLVbEzk7OOtNENqqgwqjwC.Lp.uRI9UIARfHmTg.';
  v_liz constant uuid := '7e570000-0000-4000-8000-00000000011a';
  v_haz constant uuid := '7e570000-0000-4000-8000-00000000022b';
  v_susan constant uuid := '7e570000-0000-4000-8000-00000000033c';
  v_then constant timestamptz := now() - interval '100 days';
  v_col text;
  v_trip uuid;
  v_board uuid;
  v_item uuid;
  v_santorini uuid;
  v_croatia uuid;
  r record;
begin
  if exists (
    select 1 from auth.users
    where id in (v_liz, v_haz, v_susan)
       or lower(email) in ('test-liz@example.com', 'test-haz@example.com', 'test-susan@example.com')
  ) then
    raise notice 'Test accounts are already there; nothing changed.';
    return;
  end if;

  -- 1. The logins. The handle_new_user trigger makes each profile from the name and date of birth (13+ check included).
  for r in
    select * from (values
      (v_liz, 'test-liz@example.com', 'Test Liz', '1990-05-14', 'test_liz'),
      (v_haz, 'test-haz@example.com', 'Test Haz', '1988-09-02', 'test_haz'),
      (v_susan, 'test-susan@example.com', 'Test Susan', '1995-03-21', 'test_susan')
    ) as t(id, email, name, dob, handle)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', r.id, 'authenticated', 'authenticated', r.email, v_hash, v_then,
      '{"provider": "email", "providers": ["email"]}'::jsonb,
      jsonb_build_object('name', r.name, 'date_of_birth', r.dob),
      v_then, v_then, '', '', '', ''
    );
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (r.id::text, r.id, jsonb_build_object('sub', r.id::text, 'email', r.email, 'email_verified', true), 'email', v_then, v_then, v_then);

    -- A clear handle instead of the made-up "testliz4821", if nobody has it.
    update public.profiles set handle = r.handle, created_at = v_then
    where id = r.id and not exists (select 1 from public.profiles p where p.handle = r.handle);
  end loop;

  -- The sign-in service can't read empty (null) text in these columns, whichever of them this version has.
  foreach v_col in array array['email_change_token_current', 'phone_change', 'phone_change_token', 'reauthentication_token'] loop
    if exists (select 1 from information_schema.columns where table_schema = 'auth' and table_name = 'users' and column_name = v_col) then
      execute format('update auth.users set %I = coalesce(%I, %L) where id in (%L, %L, %L)', v_col, v_col, '', v_liz, v_haz, v_susan);
    end if;
  end loop;

  -- 2. They all follow each other.
  insert into public.follows (follower_id, followee_id, status, created_at, responded_at)
  select a, b, 'accepted', v_then, v_then
  from unnest(array[v_liz, v_haz, v_susan]) a, unnest(array[v_liz, v_haz, v_susan]) b
  where a <> b;

  -- 3. Trips, saved the same way the app saves them (as each person), shared with followers.
  perform pg_temp.seed_as(v_liz);
  v_trip := public.save_trip('{"month": "2025-06", "score": 9.1, "visibility": "friends", "companions": "partner", "would_return": true,
    "note": "Our favourite week of the year. Swam every morning and ate far too much.",
    "stops": [{"name": "Crete", "country": "Greece", "nights": 7}],
    "stay": {"name": "Daios Cove", "type": "Hotel", "score": 9.3, "would_return": true},
    "restaurants": ["Tamam", "To Maridaki"], "tip": "Hire a car for a day and drive to Balos lagoon early."}'::jsonb
    || jsonb_build_object('with_people', jsonb_build_array(v_haz)));
  update public.trips set created_at = v_then + interval '1 day' where id = v_trip;
  v_trip := public.save_trip('{"month": "2024-10", "score": 8.4, "visibility": "friends", "companions": "friends", "would_return": true,
    "note": "Pastéis de nata every single day.", "stops": [{"name": "Lisbon", "country": "Portugal", "nights": 4}],
    "stay": {"name": "Memmo Alfama", "type": "Hotel", "score": 8.6},
    "restaurants": ["Cervejaria Ramiro", "Manteigaria"], "tip": "Take the train to Sintra on a weekday."}'::jsonb);
  update public.trips set created_at = v_then where id = v_trip;
  v_trip := public.save_trip('{"month": "2024-04", "score": 9.4, "visibility": "friends", "companions": "partner", "would_return": true,
    "stops": [{"name": "Kyoto", "country": "Japan", "nights": 6}],
    "stay": {"name": "Four Seasons Hotel Kyoto", "type": "Hotel", "score": 9.5, "would_return": true},
    "restaurants": ["Gion Okumura"], "tip": "Arashiyama bamboo grove before 8am."}'::jsonb);
  update public.trips set created_at = v_then - interval '1 day' where id = v_trip;

  perform pg_temp.seed_as(v_haz);
  v_trip := public.save_trip('{"month": "2025-08", "score": 8.7, "visibility": "friends", "companions": "family", "would_return": true,
    "note": "Hot, busy and brilliant with the kids.", "stops": [{"name": "Mallorca", "country": "Spain", "nights": 10}],
    "stay": {"name": "Cap Rocat", "type": "Hotel", "score": 9.0},
    "restaurants": ["Ca''n Joan de s''Aigo"], "tip": "Take the vintage train to Sóller."}'::jsonb);
  update public.trips set created_at = v_then + interval '2 days' where id = v_trip;
  v_trip := public.save_trip('{"month": "2025-02", "score": 9.0, "visibility": "friends", "companions": "friends", "would_return": true,
    "stops": [{"name": "Verbier", "country": "Switzerland", "nights": 5}],
    "stay": {"name": "W Verbier", "type": "Hotel", "score": 8.8},
    "restaurants": ["Cabane Mont Fort", "La Marlenaz"], "tip": "Ski Mont Fort first thing, before the queues."}'::jsonb);
  update public.trips set created_at = v_then where id = v_trip;
  v_trip := public.save_trip('{"month": "2024-05", "score": 7.8, "visibility": "friends", "companions": "partner", "would_return": false,
    "note": "Lovely, but it rained for three days.", "stops": [{"name": "Paris", "country": "France", "nights": 3}],
    "stay": {"name": "Hôtel des Grands Boulevards", "type": "Hotel", "score": 7.5},
    "restaurants": ["Clamato", "Bouillon Pigalle"]}'::jsonb);
  update public.trips set created_at = v_then - interval '2 days' where id = v_trip;

  perform pg_temp.seed_as(v_susan);
  v_trip := public.save_trip('{"month": "2025-09", "score": 8.9, "visibility": "friends", "companions": "friends", "would_return": true,
    "note": "Sunsets in Oia are as good as everyone says.", "stops": [{"name": "Santorini", "country": "Greece", "nights": 5}],
    "stay": {"name": "Canaves Oia", "type": "Hotel", "score": 9.2, "would_return": true},
    "restaurants": ["Metaxi Mas", "Lucky''s Souvlakis"], "tip": "Walk Fira to Oia in the morning, not the afternoon."}'::jsonb);
  update public.trips set created_at = v_then + interval '3 days' where id = v_trip;
  v_trip := public.save_trip('{"month": "2025-03", "score": 8.1, "visibility": "friends", "companions": "solo",
    "stops": [{"name": "Marrakech", "country": "Morocco", "nights": 4}],
    "stay": {"name": "El Fenn", "type": "Hotel", "score": 8.9},
    "restaurants": ["Café des Épices"], "tip": "Book a hammam for your first afternoon."}'::jsonb);
  update public.trips set created_at = v_then where id = v_trip;

  -- 4. Boards. Want to go for each (followers can see it), then one or two boards of their own.
  perform pg_temp.seed_as(v_liz);
  insert into public.boards (owner_id, name, kind, visibility, layout, created_at, updated_at)
  values (v_liz, 'Want to go', 'wish', 'friends', 'collection', v_then, v_then) returning id into v_board;
  insert into public.board_items (board_id, place_slug, name, country, created_at) values
    (v_board, 'maldives', 'Maldives', 'Maldives', v_then),
    (v_board, 'zanzibar', 'Zanzibar', 'Tanzania', v_then);

  -- Liz's board shared with Haz (can edit) and Susan (can view), with things added by both, a note and hearts.
  insert into public.boards (owner_id, name, kind, visibility, layout, created_at, updated_at)
  values (v_liz, 'Trips with Haz', 'list', 'private', 'collection', v_then, v_then) returning id into v_board;
  insert into public.board_members (board_id, user_id, role, status, invited_by, created_at, joined_at) values
    (v_board, v_haz, 'editor', 'member', v_liz, v_then, v_then),
    (v_board, v_susan, 'viewer', 'member', v_liz, v_then, v_then);
  insert into public.board_items (board_id, place_slug, name, country, created_at)
  values (v_board, 'santorini', 'Santorini', 'Greece', v_then) returning id into v_santorini;
  insert into public.board_items (board_id, kind, name, country, parent_name, parent_slug, created_at)
  values (v_board, 'stay', 'Canaves Oia', 'Greece', 'Santorini', 'santorini', v_then);
  perform pg_temp.seed_as(v_haz);
  insert into public.board_items (board_id, place_slug, name, country, created_at)
  values (v_board, 'croatia', 'Croatia', 'Croatia', v_then + interval '1 hour') returning id into v_croatia;
  update public.board_items set note = 'Go in June, before the crowds', note_by = v_haz where id = v_croatia;
  insert into public.board_item_votes (item_id) values (v_croatia), (v_santorini);
  perform pg_temp.seed_as(v_liz);
  insert into public.board_item_votes (item_id) values (v_croatia);
  perform pg_temp.seed_as(v_susan);
  insert into public.board_item_votes (item_id) values (v_croatia);

  perform pg_temp.seed_as(v_haz);
  insert into public.boards (owner_id, name, kind, visibility, layout, created_at, updated_at)
  values (v_haz, 'Want to go', 'wish', 'friends', 'collection', v_then, v_then) returning id into v_board;
  insert into public.board_items (board_id, place_slug, name, country, created_at) values
    (v_board, 'borabora', 'Bora Bora', 'French Polynesia', v_then),
    (v_board, 'kyoto', 'Kyoto', 'Japan', v_then);
  -- Haz has invited Liz to this one and she hasn't answered yet (a Postcard with Accept / Decline).
  insert into public.boards (owner_id, name, kind, visibility, layout, created_at, updated_at)
  values (v_haz, 'Ski trips', 'list', 'friends', 'collection', v_then, v_then) returning id into v_board;
  insert into public.board_items (board_id, place_slug, name, country, created_at) values
    (v_board, 'verbier', 'Verbier', 'Switzerland', v_then),
    (v_board, 'zermatt', 'Zermatt', 'Switzerland', v_then);
  insert into public.board_members (board_id, user_id, role, status, invited_by, created_at)
  values (v_board, v_liz, 'editor', 'invited', v_haz, now());

  perform pg_temp.seed_as(v_susan);
  insert into public.boards (owner_id, name, kind, visibility, layout, created_at, updated_at)
  values (v_susan, 'Want to go', 'wish', 'friends', 'collection', v_then, v_then) returning id into v_board;
  insert into public.board_items (board_id, place_slug, name, country, created_at) values
    (v_board, 'copenhagen', 'Copenhagen', 'Denmark', v_then),
    (v_board, 'madeira', 'Madeira', 'Portugal', v_then);
  insert into public.boards (owner_id, name, kind, visibility, layout, created_at, updated_at)
  values (v_susan, 'Lisbon eats', 'list', 'friends', 'destination', v_then, v_then) returning id into v_board;
  insert into public.board_items (board_id, kind, name, country, parent_name, parent_slug, created_at) values
    (v_board, 'eat', 'Cervejaria Ramiro', 'Portugal', 'Lisbon', 'lisbon', v_then),
    (v_board, 'eat', 'Taberna da Rua das Flores', 'Portugal', 'Lisbon', 'lisbon', v_then);

  perform pg_temp.seed_as(null);

  -- 5. Loved hotels (the trigger stamps today's date, so set it back afterwards).
  insert into public.loved_hotels (owner_id, name, place_name, country, place_slug) values
    (v_liz, 'Daios Cove', 'Crete', 'Greece', 'crete'),
    (v_liz, 'Four Seasons Hotel Kyoto', 'Kyoto', 'Japan', 'kyoto'),
    (v_haz, 'Cap Rocat', 'Mallorca', 'Spain', 'mallorca'),
    (v_haz, 'W Verbier', 'Verbier', 'Switzerland', 'verbier'),
    (v_susan, 'Canaves Oia', 'Santorini', 'Greece', 'santorini'),
    (v_susan, 'El Fenn', 'Marrakech', 'Morocco', 'marrakech');
  update public.loved_hotels set created_at = v_then where owner_id in (v_liz, v_haz, v_susan);
exception
  -- If this database won't let a migration add logins, skip the whole thing rather than stop later updates.
  when insufficient_privilege then
    raise warning 'Test accounts not added: %', sqlerrm;
end
$seed$;

drop function if exists pg_temp.seed_as(uuid);
