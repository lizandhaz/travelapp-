-- Shared boards (owner, 4 Dec 2026: "invite friends to join a board and edit it with me").
--
-- A board's owner can invite people they know (they follow each other one way or the other, accepted) as an
-- editor (add and remove places, hotels and restaurants, write notes) or a viewer (look, and heart places).
-- The invited person accepts or declines in Postcards or Saved. The owner can also share a join code with
-- friends who aren't on the app yet: once they've signed up, Saved → "Join a board" → the code.
--
-- Rules:
--   * Only the owner renames the board, changes its cover, who's on it or their roles, and deletes it.
--     Anyone can leave. Places someone added stay when they leave (or delete their account).
--   * Your "Want to go" can't be shared this way (it already has "Going with someone?").
--   * A board stays visible only to its owner and members, plus the owner's followers if it's set to Followers.
--     Members see each other's names, except an under-18 they don't already know shows as "A member" (rule 3);
--     an under-18 joins by code only if they and the owner already follow each other one way or the other.
--   * At most 20 people on a board (members and open invites). Join codes are unguessable, can be turned off or
--     replaced, and someone who keeps trying wrong codes is stopped for an hour.
--   * If the owner deletes the board, every member gets a Postcard saying so; it disappears for everyone.
--   * Blocking someone takes them off your boards and you off theirs.
--
-- Items still belong to the board's owner (owner_id), so taste, the travel map, account deletion and everything
-- else that reads boards work as before; added_by says who put it there. Safe to run twice.

-- ───────────────────────── 1. Who added it, notes ─────────────────────────
alter table public.board_items add column if not exists added_by uuid references auth.users (id) on delete set null;
alter table public.board_items add column if not exists note text;
alter table public.board_items add column if not exists note_by uuid references auth.users (id) on delete set null;
do $$ begin
  alter table public.board_items add constraint board_items_note check (note is null or char_length(note) between 1 and 280);
exception when duplicate_object then null; end $$;
-- Everything already on a board was put there by its owner (or, on Want to go, shared by a friend: still theirs).
update public.board_items set added_by = owner_id where added_by is null;

-- ───────────────────────── 2. Members ─────────────────────────
create table if not exists public.board_members (
  board_id uuid not null references public.boards (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'editor' check (role in ('editor', 'viewer')),
  -- 'invited' until they accept; declining deletes the row.
  status text not null default 'invited' check (status in ('invited', 'member')),
  invited_by uuid references auth.users (id) on delete set null,
  via_code boolean not null default false,
  created_at timestamptz not null default now(),
  joined_at timestamptz,
  primary key (board_id, user_id)
);
create index if not exists board_members_user on public.board_members (user_id);

-- Join codes live in their own table so nobody who can read a board (its followers, say) can read its code.
create table if not exists public.board_invites (
  board_id uuid primary key references public.boards (id) on delete cascade,
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  created_at timestamptz not null default now()
);

-- Wrong codes, to slow down guessing (10 an hour each).
create table if not exists public.board_code_tries (
  user_id uuid not null references auth.users (id) on delete cascade,
  tried_at timestamptz not null default now()
);
create index if not exists board_code_tries_user on public.board_code_tries (user_id, tried_at desc);

-- "Trips with Haz was deleted": kept for the members, as Postcards.
create table if not exists public.board_notices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('board_deleted')),
  board_name text not null,
  -- A copy of the name (not a link: the person may be deleting their account at that moment).
  actor_name text,
  created_at timestamptz not null default now()
);
create index if not exists board_notices_user on public.board_notices (user_id, created_at desc);

-- Hearts on places, hotels and restaurants on a shared board.
create table if not exists public.board_item_votes (
  item_id uuid not null references public.board_items (id) on delete cascade,
  board_id uuid not null references public.boards (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (item_id, user_id)
);
create index if not exists board_item_votes_board on public.board_item_votes (board_id);

-- ───────────────────────── 3. Helpers ─────────────────────────
-- My role on a board: 'owner', 'editor', 'viewer', or null (not on it, or only invited).
create or replace function public.board_role(p_board uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.boards b where b.id = p_board and b.owner_id = auth.uid()) then 'owner'
    else (select m.role from public.board_members m where m.board_id = p_board and m.user_id = auth.uid() and m.status = 'member')
  end;
$$;
revoke execute on function public.board_role(uuid) from public, anon;
grant execute on function public.board_role(uuid) to authenticated;

create or replace function public.is_board_member(p_board uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.board_role(p_board) is not null;
$$;
revoke execute on function public.is_board_member(uuid) from public, anon;
grant execute on function public.is_board_member(uuid) to authenticated;

create or replace function public.can_edit_board(p_board uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.board_role(p_board) in ('owner', 'editor'), false);
$$;
revoke execute on function public.can_edit_board(uuid) from public, anon;
grant execute on function public.can_edit_board(uuid) to authenticated;

-- How a person's name shows to me on a shared board: blocked either way → "Someone"; an under-18 I don't
-- already know → "A member" (rule 3); otherwise their name. (Not callable directly.)
create or replace function public.board_name_for(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_user is null then null
    when public.blocked_between(auth.uid(), p_user) then 'Someone'
    when not public.is_adult(p_user) and not public.i_know(p_user) then 'A member'
    else (select p.name from public.profiles p where p.id = p_user)
  end;
$$;
revoke execute on function public.board_name_for(uuid) from public, anon, authenticated;

-- Can I see this board? Mine; one I'm a member of; a Followers board of someone I follow; or a shared board on a
-- public profile (20261203120000_public_profiles.sql), as before.
create or replace function public.can_see_board(p_board uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.boards b
    where b.id = p_board
      and (b.owner_id = auth.uid()
           or exists (select 1 from public.board_members m where m.board_id = b.id and m.user_id = auth.uid() and m.status = 'member')
           or (b.visibility = 'friends'
               and (exists (select 1 from public.follows f
                            where f.follower_id = auth.uid() and f.followee_id = b.owner_id and f.status = 'accepted')
                    or public.shares_with_everyone(b.owner_id, 'boards'))))
  );
$$;
revoke execute on function public.can_see_board(uuid) from public, anon;
grant execute on function public.can_see_board(uuid) to authenticated;

-- ───────────────────────── 4. Row rules ─────────────────────────
alter table public.board_members enable row level security;
alter table public.board_invites enable row level security;
alter table public.board_code_tries enable row level security;
alter table public.board_notices enable row level security;
alter table public.board_item_votes enable row level security;

-- Your own invites and memberships, and everyone on boards you own. Changes only through the functions below.
drop policy if exists "See your memberships and your boards' members" on public.board_members;
create policy "See your memberships and your boards' members"
  on public.board_members for select to authenticated
  using (user_id = (select auth.uid()) or exists (select 1 from public.boards b where b.id = board_id and b.owner_id = (select auth.uid())));

drop policy if exists "See your board Postcards" on public.board_notices;
create policy "See your board Postcards"
  on public.board_notices for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Clear your board Postcards" on public.board_notices;
create policy "Clear your board Postcards"
  on public.board_notices for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Members see hearts" on public.board_item_votes;
create policy "Members see hearts"
  on public.board_item_votes for select to authenticated using (public.is_board_member(board_id));
drop policy if exists "Members heart places" on public.board_item_votes;
create policy "Members heart places"
  on public.board_item_votes for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_board_member(board_id));
drop policy if exists "Take back your heart" on public.board_item_votes;
create policy "Take back your heart"
  on public.board_item_votes for delete to authenticated using (user_id = (select auth.uid()));

-- Members see the board and (through can_see_board) everything on it.
drop policy if exists "Members see boards shared with them" on public.boards;
create policy "Members see boards shared with them"
  on public.boards for select to authenticated using (public.is_board_member(id));

-- Editors add and remove places, hotels and restaurants (the owner already can).
drop policy if exists "Editors add to shared boards" on public.board_items;
create policy "Editors add to shared boards"
  on public.board_items for insert to authenticated with check (public.can_edit_board(board_id));
drop policy if exists "Editors remove from shared boards" on public.board_items;
create policy "Editors remove from shared boards"
  on public.board_items for delete to authenticated using (public.can_edit_board(board_id));

revoke all on public.board_members, public.board_invites, public.board_code_tries, public.board_notices, public.board_item_votes from anon, authenticated;
grant select on public.board_members to authenticated;
grant select, delete on public.board_notices to authenticated;
grant select, insert, delete on public.board_item_votes to authenticated;

-- ───────────────────────── 5. Triggers ─────────────────────────
-- Every item belongs to its board's owner; added_by is whoever added it. Notes are set with set_board_item_note.
create or replace function public.stamp_board_item()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.owner_id := (select b.owner_id from public.boards b where b.id = new.board_id);
  new.added_by := coalesce(auth.uid(), new.added_by, new.owner_id);
  new.note := null;
  new.note_by := null;
  return new;
end;
$$;
revoke execute on function public.stamp_board_item() from public, anon, authenticated;
drop trigger if exists board_items_stamp on public.board_items;
create trigger board_items_stamp before insert on public.board_items
  for each row execute function public.stamp_board_item();

-- A heart is on the item's board.
create or replace function public.stamp_board_vote()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.board_id := (select i.board_id from public.board_items i where i.id = new.item_id);
  new.user_id := auth.uid();
  return new;
end;
$$;
revoke execute on function public.stamp_board_vote() from public, anon, authenticated;
drop trigger if exists board_votes_stamp on public.board_item_votes;
create trigger board_votes_stamp before insert on public.board_item_votes
  for each row execute function public.stamp_board_vote();

-- Deleting a board tells everyone on it.
create or replace function public.notify_board_deleted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.board_notices (user_id, kind, board_name, actor_name)
  select m.user_id, 'board_deleted', old.name, (select p.name from public.profiles p where p.id = old.owner_id)
  from public.board_members m
  where m.board_id = old.id and m.status = 'member'
    and exists (select 1 from auth.users u where u.id = m.user_id);
  return old;
end;
$$;
revoke execute on function public.notify_board_deleted() from public, anon, authenticated;
drop trigger if exists boards_notify_deleted on public.boards;
create trigger boards_notify_deleted before delete on public.boards
  for each row execute function public.notify_board_deleted();

-- Blocking someone takes them off your boards and you off theirs (invites too).
create or replace function public.unshare_boards_on_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.board_members m
  using public.boards b
  where b.id = m.board_id
    and ((b.owner_id = new.blocker_id and m.user_id = new.blocked_id)
         or (b.owner_id = new.blocked_id and m.user_id = new.blocker_id));
  return new;
end;
$$;
revoke execute on function public.unshare_boards_on_block() from public, anon, authenticated;
drop trigger if exists blocks_unshare_boards on public.blocks;
create trigger blocks_unshare_boards after insert on public.blocks
  for each row execute function public.unshare_boards_on_block();

-- ───────────────────────── 6. Inviting and answering ─────────────────────────
-- The board, if I own it and it can be shared; otherwise a plain error.
create or replace function public.own_shareable_board(p_board uuid)
returns public.boards
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v public.boards;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  select * into v from public.boards where id = p_board;
  if v.id is null or v.owner_id <> auth.uid() then
    raise exception 'Only the board''s owner can do that';
  end if;
  if v.kind = 'wish' then
    raise exception 'Your Want to go can''t be shared like this';
  end if;
  return v;
end;
$$;
revoke execute on function public.own_shareable_board(uuid) from public, anon, authenticated;

-- Invites people I know (follow either way, accepted) to my board. Returns how many new invites went out.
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
      raise exception 'You can invite people you follow or who follow you';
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

-- Accept (you're on the board) or decline (the invite goes) an invite.
create or replace function public.respond_board_invite(p_board uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.board_members where board_id = p_board and user_id = auth.uid() and status = 'invited') then
    raise exception 'That invite isn''t there any more';
  end if;
  if p_accept then
    update public.board_members set status = 'member', joined_at = now() where board_id = p_board and user_id = auth.uid();
  else
    delete from public.board_members where board_id = p_board and user_id = auth.uid();
  end if;
end;
$$;
revoke execute on function public.respond_board_invite(uuid, boolean) from public, anon;
grant execute on function public.respond_board_invite(uuid, boolean) to authenticated;

-- Leave a board you were invited to (what you added stays).
create or replace function public.leave_board(p_board uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.board_members where board_id = p_board and user_id = auth.uid();
  if not found then
    raise exception 'You''re not on that board';
  end if;
  delete from public.board_item_votes where board_id = p_board and user_id = auth.uid();
end;
$$;
revoke execute on function public.leave_board(uuid) from public, anon;
grant execute on function public.leave_board(uuid) to authenticated;

-- The owner takes someone off the board, or cancels their invite.
create or replace function public.remove_board_member(p_board uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_board public.boards := public.own_shareable_board(p_board);
begin
  delete from public.board_members where board_id = v_board.id and user_id = p_user;
  delete from public.board_item_votes where board_id = v_board.id and user_id = p_user;
end;
$$;
revoke execute on function public.remove_board_member(uuid, uuid) from public, anon;
grant execute on function public.remove_board_member(uuid, uuid) to authenticated;

-- The owner makes someone an editor or a viewer.
create or replace function public.set_board_member_role(p_board uuid, p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_board public.boards := public.own_shareable_board(p_board);
begin
  if p_role not in ('editor', 'viewer') then
    raise exception 'Choose editor or viewer';
  end if;
  update public.board_members set role = p_role where board_id = v_board.id and user_id = p_user;
  if not found then
    raise exception 'They''re not on this board';
  end if;
end;
$$;
revoke execute on function public.set_board_member_role(uuid, uuid, text) from public, anon;
grant execute on function public.set_board_member_role(uuid, uuid, text) to authenticated;

-- ───────────────────────── 7. Join codes ─────────────────────────
-- 8 letters and numbers, without ones easily mixed up (0/O, 1/I/L): about 850 billion possible codes.
create or replace function public.new_board_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_chars constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text;
begin
  loop
    v_code := '';
    for i in 1..8 loop
      v_code := v_code || substr(v_chars, 1 + get_byte(uuid_send(gen_random_uuid()), 0) % 31, 1);
    end loop;
    exit when not exists (select 1 from public.board_invites where code = v_code);
  end loop;
  return v_code;
end;
$$;
revoke execute on function public.new_board_code() from public, anon, authenticated;

-- The owner's join code: 'get' (made if there isn't one), 'new' (the old one stops working) or 'off'.
create or replace function public.board_invite_code(p_board uuid, p_action text default 'get')
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_board public.boards := public.own_shareable_board(p_board);
  v_code text;
begin
  if p_action = 'off' then
    delete from public.board_invites where board_id = v_board.id;
    return null;
  elsif p_action = 'new' then
    delete from public.board_invites where board_id = v_board.id;
  elsif p_action <> 'get' then
    raise exception 'Unknown action';
  end if;
  select code into v_code from public.board_invites where board_id = v_board.id;
  if v_code is null then
    v_code := public.new_board_code();
    insert into public.board_invites (board_id, code) values (v_board.id, v_code);
  end if;
  return v_code;
end;
$$;
revoke execute on function public.board_invite_code(uuid, text) from public, anon;
grant execute on function public.board_invite_code(uuid, text) to authenticated;

-- Join a board with its code (as an editor). Returns the board's id, or null for a wrong code (not an error, so the
-- wrong try is kept and counts towards the hourly limit).
create or replace function public.join_board_with_code(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_board public.boards;
begin
  if v_me is null then
    raise exception 'Not signed in';
  end if;
  if (select count(*) from public.board_code_tries where user_id = v_me and tried_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many tries. Please wait an hour and try again.';
  end if;
  select b.* into v_board from public.board_invites i join public.boards b on b.id = i.board_id where i.code = v_code;
  -- A wrong code, or one from someone blocked either way, gets the same answer.
  if v_board.id is null or public.blocked_between(v_me, v_board.owner_id) then
    insert into public.board_code_tries (user_id) values (v_me);
    delete from public.board_code_tries where tried_at < now() - interval '1 day';
    return null;
  end if;
  if v_board.owner_id = v_me then
    return v_board.id;
  end if;
  -- Rule 3: an under-18 (joining, or owning the board) only shares a board with someone they already follow, or
  -- who follows them.
  if (not public.is_adult(v_me) or not public.is_adult(v_board.owner_id))
     and not public.follows_accepted(v_me, v_board.owner_id) and not public.follows_accepted(v_board.owner_id, v_me) then
    raise exception 'To join this board, follow the person who sent you the code first';
  end if;
  if exists (select 1 from public.board_members where board_id = v_board.id and user_id = v_me and status = 'member') then
    return v_board.id;
  end if;
  if (select count(*) from public.board_members where board_id = v_board.id and user_id <> v_me) >= 20 then
    raise exception 'This board is full (20 people)';
  end if;
  insert into public.board_members (board_id, user_id, role, status, invited_by, via_code, joined_at)
  values (v_board.id, v_me, 'editor', 'member', v_board.owner_id, true, now())
  on conflict (board_id, user_id) do update set status = 'member', joined_at = now();
  return v_board.id;
end;
$$;
revoke execute on function public.join_board_with_code(text) from public, anon;
grant execute on function public.join_board_with_code(text) to authenticated;

-- ───────────────────────── 8. Notes ─────────────────────────
create or replace function public.set_board_item_note(p_item uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_board uuid := (select board_id from public.board_items where id = p_item);
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if v_board is null or not public.can_edit_board(v_board) then
    raise exception 'You can''t change notes on this board';
  end if;
  if char_length(v_note) > 280 then
    raise exception 'Notes can be up to 280 characters';
  end if;
  update public.board_items set note = v_note, note_by = case when v_note is null then null else auth.uid() end where id = p_item;
end;
$$;
revoke execute on function public.set_board_item_note(uuid, text) from public, anon;
grant execute on function public.set_board_item_note(uuid, text) to authenticated;

-- ───────────────────────── 9. Reading ─────────────────────────
-- Everyone on a board, for its members: the owner, members, open invites (the owner sees those), and people who
-- added, noted or hearted something and have since left ('former'), so "Added by Haz" still has a name.
create or replace function public.board_people(p_board uuid)
returns table (user_id uuid, name text, handle text, avatar_path text, role text, status text, joined_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with b as (select * from public.boards where id = p_board and public.is_board_member(p_board)),
  people as (
    select b.owner_id as uid, 'owner'::text as role, 'member'::text as status, b.created_at as joined_at from b
    union all
    select m.user_id, m.role, m.status, coalesce(m.joined_at, m.created_at)
    from public.board_members m join b on b.id = m.board_id
    where m.status = 'member' or b.owner_id = auth.uid()
    union all
    select x.uid, null, 'former', null
    from (select i.added_by as uid from public.board_items i join b on b.id = i.board_id
          union select i.note_by from public.board_items i join b on b.id = i.board_id
          union select v.user_id from public.board_item_votes v join b on b.id = v.board_id) x
    where x.uid is not null
      and x.uid <> (select owner_id from b)
      and not exists (select 1 from public.board_members m where m.board_id = p_board and m.user_id = x.uid)
  )
  select pe.uid, coalesce(public.board_name_for(pe.uid), 'Someone'),
         case when public.board_name_for(pe.uid) in ('Someone', 'A member') then null else pr.handle end,
         case when public.board_name_for(pe.uid) in ('Someone', 'A member') then null else pr.avatar_path end,
         pe.role, pe.status, pe.joined_at
  from people pe
  left join public.profiles pr on pr.id = pe.uid;
$$;
revoke execute on function public.board_people(uuid) from public, anon;
grant execute on function public.board_people(uuid) to authenticated;

-- Boards other people have shared with me (and invites waiting), for Saved.
create or replace function public.my_board_memberships()
returns table (board_id uuid, board_name text, role text, status text, owner_id uuid, owner_name text, owner_handle text,
               owner_avatar text, members bigint, created_at timestamptz, joined_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select m.board_id, b.name, m.role, m.status, b.owner_id, public.board_name_for(b.owner_id),
         case when public.board_name_for(b.owner_id) = 'A member' then null else p.handle end,
         case when public.board_name_for(b.owner_id) = 'A member' then null else p.avatar_path end,
         (select count(*) from public.board_members x where x.board_id = b.id and x.status = 'member'),
         m.created_at, m.joined_at
  from public.board_members m
  join public.boards b on b.id = m.board_id
  left join public.profiles p on p.id = b.owner_id
  where m.user_id = auth.uid() and not public.blocked_between(auth.uid(), b.owner_id)
  order by coalesce(m.joined_at, m.created_at) desc;
$$;
revoke execute on function public.my_board_memberships() from public, anon;
grant execute on function public.my_board_memberships() to authenticated;

-- Board Postcards, newest first (alongside my_postcards): invites waiting for me, people who joined my boards,
-- places others added to boards I'm on (one per person, board and day: "Haz added 3 places"), and boards that
-- were deleted.
create or replace function public.my_board_postcards()
returns table (kind text, actor_id uuid, name text, handle text, avatar_path text, board_id uuid, board_name text,
               count integer, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select b.id, b.name from public.boards b
    where b.kind = 'list'
      and (b.owner_id = auth.uid()
           or exists (select 1 from public.board_members m where m.board_id = b.id and m.user_id = auth.uid() and m.status = 'member'))
  ),
  events as (
    select 'board_invite'::text as kind, m.invited_by as actor, m.board_id, b.name as board_name, 1 as n, m.created_at
    from public.board_members m join public.boards b on b.id = m.board_id
    where m.user_id = auth.uid() and m.status = 'invited'
    union all
    select 'board_joined', m.user_id, m.board_id, b.name, 1, m.joined_at
    from public.board_members m join public.boards b on b.id = m.board_id
    where b.owner_id = auth.uid() and m.status = 'member' and m.joined_at > now() - interval '90 days'
    union all
    select 'board_added', i.added_by, i.board_id, mine.name, count(*)::integer, max(i.created_at)
    from public.board_items i join mine on mine.id = i.board_id
    where i.added_by is not null and i.added_by <> auth.uid() and i.created_at > now() - interval '30 days'
    group by i.added_by, i.board_id, mine.name, (i.created_at at time zone 'utc')::date
  )
  select e.kind, e.actor, coalesce(public.board_name_for(e.actor), 'Someone'),
         case when public.board_name_for(e.actor) in ('Someone', 'A member') then null else p.handle end,
         case when public.board_name_for(e.actor) in ('Someone', 'A member') then null else p.avatar_path end,
         e.board_id, e.board_name, e.n, e.created_at
  from events e
  left join public.profiles p on p.id = e.actor
  where not exists (select 1 from public.blocks bl where bl.blocker_id = auth.uid() and bl.blocked_id = e.actor)
  union all
  select n.kind, null, coalesce(n.actor_name, 'The owner'), null, null, null, n.board_name, 1, n.created_at
  from public.board_notices n
  where n.user_id = auth.uid() and n.created_at > now() - interval '90 days'
  order by created_at desc
  limit 100;
$$;
revoke execute on function public.my_board_postcards() from public, anon;
grant execute on function public.my_board_postcards() to authenticated;

-- ───────────────────────── 10. Faces ─────────────────────────
-- Photos: as before (20261203120000_public_profiles.sql), plus the profile picture of someone you share a board
-- with (not across a block, and not an under-18 you don't already know).
create or replace function public.can_see_photo(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
      select 1 from public.trips t
      where p_path = any (t.photo_paths)
        and t.visibility = 'friends'
        and (exists (select 1 from public.follows f
                     where f.follower_id = auth.uid() and f.followee_id = t.owner_id and f.status = 'accepted')
             or public.shares_with_everyone(t.owner_id, 'trips')))
    or exists (
      select 1 from public.profiles p
      where p.avatar_path = p_path
        and ((p.is_public and public.is_adult(p.id) and not public.blocked_between(auth.uid(), p.id))
             or exists (select 1 from public.follows f
                        where f.status = 'accepted'
                          and ((f.follower_id = auth.uid() and f.followee_id = p.id)
                               or (f.followee_id = auth.uid() and f.follower_id = p.id)))))
    or exists (
      select 1 from public.profiles p
      where p.avatar_path = p_path
        and not public.blocked_between(auth.uid(), p.id)
        and (public.is_adult(p.id) or public.i_know(p.id))
        and exists (
          select 1 from public.boards b
          where (b.owner_id = auth.uid()
                 or exists (select 1 from public.board_members m where m.board_id = b.id and m.user_id = auth.uid() and m.status = 'member'))
            and (b.owner_id = p.id
                 or exists (select 1 from public.board_members m where m.board_id = b.id and m.user_id = p.id and m.status = 'member'))));
$$;
revoke execute on function public.can_see_photo(text) from public, anon;
grant execute on function public.can_see_photo(text) to authenticated;
