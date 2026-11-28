-- Two kinds of board (owner, Nov 2026): a destination board is about one place ("Crete 2027") and holds that place's
-- hotels, restaurants and things to do; the place is the board's theme, not an item in it. A collection board holds
-- several places ("Summer 2027", "Honeymoon ideas"), each with its saved spots underneath.
--
-- The destination of a destination board is its place item (kind 'place'), or the place its spots are in. The app
-- shows it as the board's theme, so taste, the travel map and sharing keep working as before.
--
-- Existing boards are sorted automatically: everything on the board is in one place (a single place, and/or spots
-- whose place is that place) → 'destination'; two or more places, or an empty board → 'collection' (how boards
-- looked until now). Want to go is always a collection. Safe to run twice.

alter table public.boards add column if not exists layout text;

-- Sort existing boards without touching their "last changed" time (so their order on Saved stays the same).
-- A board that becomes a one-place board shows its destination's photo by default (owner: "the cover doesn't look like
-- Crete"), so a cover picked before boards had a type is cleared there; people can pick another in Edit. This only
-- happens on the first run (while layout is still empty), so running the file again never clears a cover picked later.
alter table public.boards disable trigger boards_touch;

update public.boards b
set cover = case when b.kind <> 'wish' and (
    select count(distinct lower(btrim(case when i.kind = 'place' then i.name else i.parent_name end)))
    from public.board_items i
    where i.board_id = b.id
      and coalesce(btrim(case when i.kind = 'place' then i.name else i.parent_name end), '') <> ''
  ) = 1 then null else b.cover end,
  layout = case
  when b.kind <> 'wish' and (
    -- Each board's places: its place items' names, and the places its spots are in.
    select count(distinct lower(btrim(case when i.kind = 'place' then i.name else i.parent_name end)))
    from public.board_items i
    where i.board_id = b.id
      and coalesce(btrim(case when i.kind = 'place' then i.name else i.parent_name end), '') <> ''
  ) = 1 then 'destination'
  else 'collection'
end
where b.layout is null;

update public.boards set layout = 'collection' where layout is null;



alter table public.boards enable trigger boards_touch;

alter table public.boards alter column layout set default 'collection';
alter table public.boards alter column layout set not null;

do $$ begin
  alter table public.boards add constraint boards_layout check (layout in ('destination', 'collection'));
exception when duplicate_object then null; end $$;

-- Want to go holds every place you want to go, so it's always a collection.
do $$ begin
  alter table public.boards add constraint boards_wish_is_collection check (kind <> 'wish' or layout = 'collection');
exception when duplicate_object then null; end $$;

-- People can change a board's type (as well as its name, who can see it and its cover).
grant update (name, visibility, cover, layout) on public.boards to authenticated;
