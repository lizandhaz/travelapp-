# Overnight report 2 (4–5 December 2026)

All of tonight's work is on the branch **`overnight-polish-2`**. Nothing is on `main`, nothing was merged or published to your phone, and the database wasn't touched. Each change is its own commit, so any one of them can be undone on its own (the commit names are listed below).

**Checks after every change:** type check, lint and the tests (190, all passing) ran after each commit. The phone build (`expo export`) ran at the start, after the dead-code removal, and at the end, and passed each time. Every screen was screenshotted before I started (signed in with a full account, as a brand-new user with nothing, and signed out). I then compared the screens I changed, and kept a design change only when it clearly looked better.

---

## Summary

**Overall state: good.** Nothing crashed in any of the 43 screens and states I opened. The app looks calm and consistent, and the postcard and stamp identity holds together. Most of what I found were small rough edges: text cut off with "…", spacing gaps, screen-reader gaps, and code written several times over. One security item could be fixed in the app (joining a board from a link without asking). Two others need a database update, so I've only written them up.

**Biggest improvements tonight**
1. **Invite links now ask before joining.** Opening a board invite link joined you straight away, and anyone can send a link. It now asks "Join this board?" first.
2. **Keyboard fixes in two more places.** A board's "Add to Crete" / "Add a place" sheet and the full-screen map's "Where are you staying?" box could sit under the iPhone keyboard. Both now make room for it, using the same fix as Add a trip on 4 Dec.
3. **Nothing cut off.** I checked every screen for text ending in "…" and fixed the real cases:
   - hotel cards' "Prices & details" link
   - Top picks' "SERENGETI & KILIMANJARO, …"
   - "CITY BREA…" on taste stamps
   - long hotel names
   - long country names on small phones
4. **Screen readers and big text.** Turned-over postcards are now read aloud. Score and taste stamps no longer burst at the largest text sizes. Headings are marked as headings, small map controls are easier to tap, and two colour pairs now pass the contrast minimum.
5. **Tidier code with fewer places for bugs to hide.**
   - Real people's faces: five copies became one component, which fixed "Went with" ignoring profile pictures.
   - Page sheets: four copies became one.
   - "First name" helpers: seven copies became one.
   - About 200 lines of dead code are gone.

**Top 10 to do next** (details under "Still to do")
1. **High, needs a database update:** `my_blocks()` can show the name of anyone you've blocked, including an under-18 you don't know.
2. **High, needs a database update:** a crafted request can attach another person's "shared Want to go" id, which then reveals who else holds it.
3. **Medium:** rotate the test-account password, and delete the three test accounts before launch.
4. **Medium:** inactive tab icons are too faint (2.5:1 contrast). They need a slightly darker `tabIdle` colour, which is your call because it's a theme colour.
5. **Medium:** Saved, You, People, Postcards and the travel map each have their own hand-written "couldn't load" message, and People has none. They should share one with a Try again button.
6. **Medium:** Explore's "Best matches" aren't ordered by your score when results match equally well (8.2, 7.9, 7.8, then 9.2).
7. **Low, needs a database update:** the old "friends" functions are still callable and ignore blocks. They should be switched off.
8. **Low:** the two bottom sheets (comment on a trip, invite to Want to go) ignore the iPhone's bottom safe area.
9. **Low:** month labels are capitalised in different places ("Jun 2026" vs "JUN 2026"), so screen readers read some letter by letter.
10. **Low:** twelve copies of "ignore accents" helpers. A shared one would stop search and scores disagreeing about "Zoë".

---

## What I changed, by screen

The screenshots are in `docs/overnight-2/`.

### Board invite links (join page)
- **What:** opening an invite link while signed in now shows "Join this board?" with **Join the board** and **Not now**. Before, it joined straight away. Signed-out links work as before: after you join or log in you land on the same question.
- **Why:** a link can come from anyone, and joining shows your name and face to everyone on the board.
- **Files:** `src/app/join/[code].tsx`, `CLAUDE.md`. Commit "Invite links: ask "Join this board?" before joining".
- **Screenshot:** `docs/overnight-2/join-confirm.jpg`

![Join confirm](docs/overnight-2/join-confirm.jpg)

### Boards
- **"Add to Crete" / "Add a place" sheet:** it now uses the shared page sheet, which measures the keyboard itself. The old sheet used a method that gets the keyboard's size wrong in iPhone page sheets.
  - Files: `src/app/list/[id].tsx`, new `src/components/PageSheet.tsx`.
  - Screenshot: `board-add-sheet.jpg`.
- **Slow refreshes:** a shared board quietly reloads every 15 seconds. A slow reload that finished after you'd added, removed or hearted something used to put the old board back for a moment. Now only the newest load counts, and a quiet reload no longer clears an error you haven't read. File: `src/app/list/[id].tsx`.
- **Read-only boards:** on a board you can look at but not edit, an empty toolbar row left a blank band under the photo. The row is now left out when there's nothing in it. File: `src/app/list/[id].tsx`.
- The members, invite and note sheets moved onto the same shared page sheet. They look the same, and their close link now has a 44-point tap height. File: `src/components/BoardSharing.tsx`.

![Board add sheet](docs/overnight-2/board-add-sheet.jpg)

### Place pages
- **Hotel cards:** two in three cards are narrower, so "Prices & details →" was cut to "Prices & details …". The link now says **"See the stay →"**, the same words the map card uses, and it fits on every card.
  - Long hotel names get three lines instead of two ("Nana Princess Suites, Villas & Spa").
  - Files: `src/components/place.tsx`.
  - Screenshot: `hotel-cards.jpg`.
- **Taste stamps:** names under the small stamps were held to the stamp's width, giving "CITY BREA…". A name may now run a little wider than its stamp. File: `src/components/TasteStamp.tsx`. Screenshot: `taste-stamp-names.jpg`.
- **Place name on the photo:** it gets a soft shadow so it stays readable on bright photos, and it's marked as a heading for screen readers. Files: `src/app/place/[slug].tsx`, `src/constants/theme.ts` (`PHOTO_TEXT_SHADOW`). Screenshot: `place-name-shadow.jpg`.
- **Full-screen map:** typing in "Where are you staying?" now makes room for the keyboard, and the map shrinks while it's up. Before, the box was hidden under the keyboard. File: `src/components/place.tsx`.
- **"Same spot:" names on the map's card:** these were links inside one clipped line, so a long name hid the others and screen readers couldn't reach them. Each is now its own small button that wraps onto the next line.
- **Tap areas:** the Stay / Eat / Do switch and the restaurant price chips have larger invisible tap areas. The switch is also named for screen readers.

![Hotel cards](docs/overnight-2/hotel-cards.jpg)
![Taste stamp names](docs/overnight-2/taste-stamp-names.jpg)
![Place name shadow (before left, after right)](docs/overnight-2/place-name-shadow.jpg)

### Home
- **Top picks:** the small label under a place is now the country, following the postcard rule ("Hydra / GREECE"). A country on its own shows once ("Tanzania"), where before it said "SERENGETI & KILIMANJARO, …". File: `src/app/(tabs)/index.tsx`. Screenshot: `top-picks-label.jpg`.
- **Feed postcards:** once turned over, a postcard tells screen readers what the back says: their words, where they stayed and ate, and the top tip. Before, the back couldn't be read at all. File: `src/components/FeedPostcards.tsx`.

![Top picks label](docs/overnight-2/top-picks-label.jpg)

### Trip pages
- **No internet:** your trip page and Edit trip now show "Couldn't connect…" with a **Try again** button, instead of only the error text. Supabase retries for about 20 seconds before giving up. Files: `src/app/trip/[id]/index.tsx`, `src/app/trip/[id]/edit.tsx`. Screenshot: `trip-offline.jpg`.
- **"Went with":** tagged friends now show their profile picture (it always showed initials). File: `src/components/TripPeople.tsx`.
- **Comments:** they're kept in order by their own id rather than their position, so deleting one can't mix up the rows. File: `src/components/TripActions.tsx`.
- The HOTEL / VILLA tag under "Where you stayed" uses the theme's sage instead of a hand-mixed old colour.

![Trip offline](docs/overnight-2/trip-offline.jpg)

### Profiles
- **Trip tiles on small phones:** on a 320-point-wide phone, long country names under the small trip postcards were cut ("UNITED ARAB EMIR…"). They now wrap onto two lines. File: `src/components/FeedPostcards.tsx`. Screenshot: `small-phone-tiles.jpg`.
- Profile names are marked as headings for screen readers.

![Small phone tiles](docs/overnight-2/small-phone-tiles.jpg)

### Travel map
- **Empty map:** with nothing on it, the map said how to add places three times, plus "Tap a pin…" with no pins to tap. It now says it once under Been and once under Want to go, and shows the pin hint only when there are pins.
  - Files: `src/app/map.tsx`, `src/components/TravelMap.tsx`.
  - Screenshot: `empty-map.jpg`.
- Map pins and "Show all" have larger invisible tap areas.

![Empty map](docs/overnight-2/empty-map.jpg)

### Postcards (notifications)
- Faces use the shared face component. Someone the database won't name ("Someone") shows "?" rather than a misleading "S".
- The unread count on the paper-plane button is now white on terracotta. The old cream was just under the contrast minimum.

### Add a trip
- The × that removes a photo has a larger tap area.
- "Who did you go with?" first names use the shared helper.

### Log in, Join, and EXAMPLE tags
- The Log in and Join headings are marked as headings.
- Error boxes use the theme's blush instead of hand-mixed old colours.
- EXAMPLE tags use the deep stamp olive on sand. The old grey was just under the contrast minimum.

### Throughout
- **Big text:** score stamps, taste stamps, badges, EXAMPLE tags and map pin names stop growing past 1.3–1.4× at the phone's largest text sizes, so numbers stay inside their perforated stamps.
- **Scores on screen:** they all go through `formatScore`. Eleven labels used a slightly different rounding, which could show 8.8 in one place and 8.9 in another.
- **Rounded corners:** pill corners use the theme's `radius.pill`. This makes no visible change.

---

## Bugs fixed, and how to test each

| Bug | How to test on your phone |
|---|---|
| Invite links joined the board without asking | Send yourself a board invite link (a board → person+ → Share an invite link) and open it on a phone that's signed in to another account. You should see "Join this board?" before anything happens. |
| A board's add sheet could hide under the keyboard | Open a board → **+ Add to …** → type. The box and its suggestions should stay above the keyboard. |
| Full-screen map: "Where are you staying?" hidden by the keyboard | A place page → On the map → **Full screen** → tap "Where are you staying?" and type. The map shrinks and the box stays visible. |
| "Went with" showed initials instead of pictures | Open a trip where you tagged a friend who has a profile picture (e.g. Test Liz's Crete trip with Haz, if Haz has a picture). |
| Trip page stuck on an error with no way to retry | Turn on Aeroplane mode, open one of your trips, and wait about 20 seconds: "Couldn't connect…" and **Try again**. Turn Aeroplane mode off and tap it. |
| Shared board briefly showed the old version after a change | Hard to see by eye: on a shared board, add and remove things quickly. They shouldn't flicker back. |
| Hotel card link cut off | Any place page → Where to stay: every card ends in "See the stay →" in full. |
| Top picks label cut off and repeating the name | Home → Top picks: "Tanzania" has no label, and other places show their country. |
| "CITY BREA…" under small taste stamps | Paris's page → Good for. |
| Country cut off on small trip tiles | You → Trips on a small phone (or with big text): long countries wrap. |
| "Same spot" names hidden | A place map → tap a pin that shares a spot with others. Each name is its own link. |
| Turned-over postcards silent for VoiceOver | Settings → Accessibility → VoiceOver on. On Home, double-tap a friend's postcard; it reads the back. |
| Stamps overflowing at the largest text size | Settings → Display & Brightness → Text Size (and Larger Text in Accessibility) at maximum, then look at place pages and You. |

---

## Duplicates removed

| What | Before | Now |
|---|---|---|
| Real person's face (picture or initials) | 5 copies (board sharing, invite search, Popular on COVA, Postcards, Went with) | `PersonFace` in `src/components/Avatar.tsx` |
| Page sheet (heading, close link, scroll, keyboard) | 4 copies (board sheets, board add sheet, Report or block, plus the full-screen map's own) | `src/components/PageSheet.tsx`; the map keeps its own layout but uses the same keyboard measuring |
| "Haz Smith" → "Haz" | 7 copies, some turning " Haz" into an empty name | `src/lib/names.ts` (with tests) |
| Unused code | `FlipPostcard` (+ its pieces), the old `TripActions` row, `getPostcard`, the prototype's `trendingThisMonth` list, `hasTasteDrawing`, `TONES` | Deleted |

---

## Still to do

| # | Severity | Problem | Where | Suggested fix | Size |
|---|---|---|---|---|---|
| 1 | **High** | `my_blocks()` returns the name and handle of anyone you've blocked. User ids can be found from comments, likes, hearts and board member lists, so someone could block a stranger (even an under-18) just to learn their name. | Database: `20261202120000_safety_block_report_delete.sql` | A new migration: show the name only for adults or people you knew when you blocked them; otherwise show "Someone". | Small |
| 2 | **High** | A crafted request can add a board item with someone else's `share_id`. `my_shared_wishes()` then returns the names of everyone holding that id, possibly including under-18s. | Database: `20261126120000_follows_boards_sharing.sql` | Clear `share_id` on insert in the `stamp_board_item` trigger, set it only in `share_wish_item`, and limit `my_shared_wishes` to people you know. | Small |
| 3 | Medium | The test accounts' password hash is in the public repo, and the password itself is inside every preview build. The accounts are real accounts on the live database. | `supabase/migrations/20261213120000_test_accounts.sql`, EAS preview env | Make sure the password is 20+ random characters, rotate it when a tester leaves, and delete the three accounts before launch. | Small |
| 4 | Medium | Inactive tab icons are 2.5:1 against the tab bar, below the 3:1 minimum for icons. | `src/constants/theme.ts` `tabIdle` | A slightly darker taupe (about `#807c6d`). Not changed, because it's a theme colour. | Small |
| 5 | Medium | Switches' "off" track is very faint (1.4:1). This matches iPhone's own default but fails the guideline. | Settings, travel map compare, Add a trip "Just me" | A darker off track (e.g. `muted`) if you'd like them clearer. | Small |
| 6 | Medium | Tab pages each have their own hand-written "couldn't load" message, and People shows nothing at all. | `saved.tsx`, `profile.tsx`, `people.tsx`, `postcards.tsx`, `map.tsx` | A shared in-page "Couldn't load · Try again" block like `LoadFailed`. | Medium |
| 7 | Medium | "Best matches" with equally good matches are ordered by how beachy (etc.) a place is, then by everyone's rating, not by your own score. "beach in May" shows 8.2, 7.9, 7.8, then 9.2. | `src/lib/tripQuery.ts` `searchPlaces` | Use your score as the tie-breaker. Not changed tonight: it's search ranking, next to the recommendation code. | Small |
| 8 | Low | The old friends functions (`search_people`, `send_friend_request`…) are still callable and ignore blocks. | Database | Revoke them in a migration. | Small |
| 9 | Low | `invite_to_board` and `follow_user` give a different error for under-18s, which hints at someone's age. | Database | Use one wording for every refusal. | Small |
| 10 | Low | The 50-a-day limit on inviting strangers can be dodged by cancelling invites (it counts live rows only). | Database `invite_to_board` | Count invites sent in a log table. | Small |
| 11 | Low | The comment and Want to go invite bottom sheets ignore the iPhone's bottom safe area (fixed 36-point padding). | `TripActions.tsx`, `InviteSheet.tsx` | Share one BottomSheet using the safe-area inset. | Small |
| 12 | Low | Month labels are capitalised in different places, so screen readers read some ("JUN") letter by letter. | `trip/[id]/index.tsx`, `TripCard.tsx`, `profile.tsx` | Keep months as "Jun 2026" in data and capitalise only in styling. | Small |
| 13 | Low | Twelve copies of "ignore accents and capitals" helpers. The engine and taste code use different ones. | `recommend.ts`, `taste.tsx`, `placeSearch.ts`… | One `plain()` in a small lib. Touches the recommendation code, so it was left. | Medium |
| 14 | Low | `budgetFit` in `hotels.ts` isn't used. | `src/lib/hotels.ts` | Delete (left because it's in the recommendation code). | Small |
| 15 | Low | `destination_id_for()` can be called directly by anyone signed in. | Database | Revoke execute; `save_trip` still uses it. | Small |
| 16 | Info | Under-18s' user ids and comment text are readable on public adults' trips (names show as "Someone"). | Database | Consider hiding comments by minors from people they don't know. | Medium |
| 17 | Info | Removing GPS from photos only happens in the app, so an old or modified app could upload GPS. | Storage | A server-side check or re-encode, before launch. | Large |
| 18 | Low | The "Shared with you" empty line says "plan together", and the new board page says "Plan it with". Rule 6 says no trip planning. | `saved.tsx`, `list/new.tsx` | Your call. You chose "Plan it with", so I left the wording. | Small |

---

## Ideas

- **A "What's new on this board" line.** Shared boards already know who added what. A small "Haz added 2 places since you last looked" under the photo would make boards feel alive without notifications.
- **A postcard-style "Couldn't connect" state** (a stamp with a cloud) for every offline screen, instead of plain text. It would fit the brand better.
- **Tap a country label to open that country's places.** It would make the small labels on postcards and Top picks useful, not just decorative.
- **Larger text preview in Settings → Try out**, like the postcard preview, so you can check big-text layouts without changing your phone's settings.

---

## Tried and undone, assumptions, and what I couldn't check

**Tried and undone**
- I ran Prettier on three files to tidy the board-sheet change. It reformatted every line, because the project doesn't use it, so I undid that and made the change by hand.
- While removing the unused `trendingThisMonth` list, my first attempt deleted the sample lists after it too. I spotted it straight away in the diff, restored the file and removed only the one list. That never reached a commit.

**Assumptions**
- **Invite links:** I assumed one extra tap after signing up is fine. Someone who joins through an invite link signs up, then taps "Join the board" once.
- **Hotel card link:** I chose "See the stay →" over a smaller font, to match the map card and avoid shrinking text.
- **Not changed as theme or brand decisions:** the tab icon colour (`tabIdle`), the switch track colour and the Button/Chip heights. They're listed above instead.
- **Left alone:** I didn't touch the recommendation code, its unused helper or search ranking, per your rules. Where I found issues there, they're listed above.
- **Push:** I pushed to the branch you named, `overnight-polish-2`.

**What I couldn't check**
- **A real iPhone.** All checks ran in the web version at phone sizes (390 and 320 points wide). The keyboard fixes copy the method that already works in Add a trip on iPhone, but they still need a quick test on your phone.
- **VoiceOver and big text:** I checked the labels and limits in code and in the web version, not with VoiceOver itself.
- **Real accounts:** I didn't sign in with the test accounts or any real account. Everything used stand-in data in the browser, so nothing real was read or changed.
- **The database:** no migrations were allowed tonight, so the database items above are untested suggestions. They should be tried on a local copy first, the same way the earlier migrations were.

**Your phone:** nothing was published, so the app on your phone is unchanged until you're happy for this branch to go in.

---

## Commits on `overnight-polish-2` (oldest first)

1. Invite links: ask "Join this board?" before joining
2. One face component for real people; "Went with" shows profile pictures
3. One page-sheet component; board "Add" sheet and map search stay above the keyboard
4. Trip pages: "Try again" when a trip can't load
5. Remove code nothing uses any more
6. Accessibility: postcard backs read aloud, stamps survive big text, headings marked
7. Bigger tap areas on small map and filter controls; "Same spot" names tappable one by one
8. Place pages: hotel cards' link no longer cut off ("See the stay →")
9. One firstName helper instead of seven copies
10. Scores on screen all go through formatScore
11. Cut-off text: Top picks label, taste stamp names, long hotel names
12. Shared boards: a slow background refresh can't undo what you just did
13. Empty travel map says how to add places once, not three times
14. Boards you can only look at: no empty gap under the photo
15. Trip tiles on small phones: long country names wrap instead of "…"
16. Comments keyed by their id
17. Error boxes and the stay tag use the current palette
18. Pill corners use the theme's radius.pill
19. CLAUDE.md: note tonight's shared pieces
20. This report
