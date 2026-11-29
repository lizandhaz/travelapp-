# Overnight report: COVA audit and polish

29–30 November 2026. All of tonight's work is on the branch **`overnight-polish`**. Nothing was merged into `main` and nothing was published to your phone.

---

## Summary

### Overall state

COVA is in good shape. Every screen opens without errors. The database rules are switched on for every table, and no secret keys are in the code. The design already follows the "travel journal" direction well.

Tonight was mostly about tightening. I removed things that appeared twice, replaced boxes with white space and thin lines, made small phones and "no internet" behave properly, and fixed a few real bugs. There are **27 separate changes**, each its own commit, so any one can be undone on its own.

### The biggest improvements

1. **Each button appears once.** "Want to go" was on destination pages three times; now it's once. Also only once now:
   - "Find friends" on Home
   - "New board" on Saved
   - "Tap to turn over" on the feed
   - "Priya stayed and gave it 9.1" on hotel pages
   - The month on trip pages
   - The "Privacy" label in Settings
2. **Calmer pages.**
   - The 156 hotels on "See all stays" are a clean list with thin lines instead of a box each.
   - Hotels and restaurants without a photo show as soft coloured cards instead of rows of identical blush squares.
   - Hotel pages have one main button instead of four stacked ones.
3. **Real bugs fixed.**
   - The Join screen's date-of-birth boxes ran off the screen in the web preview, and wouldn't have shared the row properly on a phone either.
   - Add a trip still promised "Trips are only shared once you're home", although you removed that rule.
   - Some screens had no way to retry with no internet; People showed a spinner that never stopped.
   - Explore showed London travel times to people who aren't in London.
4. **Privacy.** Someone signing in on the same phone used to inherit five things from the previous person; each is now kept per account:
   - your first-time setup answers
   - your score switches
   - your saved friends' trips
   - your likes on example trips
   - the "places I look at" switch
5. **Speed.** Searching hotels is about five times faster per letter typed. It had become slow once the 9,348 OpenStreetMap hotels were added.

### Top 10 things still to do

| # | Severity | What | Size |
|---|---|---|---|
| 1 | High | **Decide on pull request #204** (choose your own handle, plus the OpenStreetMap hotels). This branch is built on top of it, so it has to go in first (see "Important: how this branch fits"). | small (your decision) |
| 2 | High | **The privacy policy needs a legal check and a contact email** before real users join. | medium |
| 3 | High | **The app icon is still the old red "P" stamp.** The app is called COVA now. | medium |
| 4 | Medium | **Log-in codes only reach your own email** until a domain is verified in Resend, which limits testers. | small |
| 5 | Medium | **The very first hotel search after opening the app has a short pause** while it gets the hotel list ready. Preparing it quietly at start-up would remove that. | small |
| 6 | Medium | **Map pins on place pages are rough positions** taken from the prototype's drawings (plan Step E). | large |
| 7 | Medium | **Reports from users only appear in the Supabase dashboard.** An email alert for new reports would help with safety, since under-18s use the app. | medium |
| 8 | Low | **Very large text sizes haven't been tested on a real iPhone.** The app follows the phone's text-size setting, but some rows may get crowded. | medium |
| 9 | Low | **The tab bar is still the old oat-milk colour while every page is now white.** You might prefer white with a thin line, or to keep it as it is. | small |
| 10 | Low | **Inactive tab icons are slightly too faint.** Their contrast is 2.97 against the 3.0 guideline; the labels under them are fine. | small |

---

## Important: how this branch fits

- **It starts from pull request #204.** `overnight-polish` was made from `claude/friendly-euler-hep3ai` (pull request #204: choose your own handle, plus the OpenStreetMap hotel list). It includes those changes.
- **#204 must go in first.** It contains one database change (the handle rule), which still needs your OK. Merging `overnight-polish` would bring that change in too.
- **Tonight added no database changes.**
- **To see the polish on your phone,** either:
  1. Say OK to #204; I merge and publish it, then merge and publish this branch.
  2. Or ask me to make a version of this branch without #204.
- **To undo one change:** each change is a separate commit, listed at the end. Ask me to "undo the Saved change", for example, and I'll reverse just that commit.

---

## What I changed, screen by screen

Each picture shows the screen **before** on the left and **after** on the right, at iPhone size in the web preview.

### Destination page (e.g. Crete)

- **"Want to go" appeared three times:** on the photo, beside "I've been", and at the bottom beside "Save to a board". Now it appears once, beside "I've been".
  - The end of the page has a single "Save to a board" button, which includes Want to go.
- **The sample note appeared twice.** "Example page: … made up while COVA is in testing" and "Sample content for now." said the same thing; the second is gone.
- **"Good for" is now text.** It's a line ("Friends · Couples · Families") under a thin line, instead of three chips.
- **Small phones:** hotel and restaurant names in the map key wrap instead of being cut off ("Hôtel des Grands Boule…").
- Files: `src/app/place/[slug].tsx`, `src/components/place.tsx`, `src/components/lists.tsx`

![Destination page top](docs/overnight/place-top.jpg)
![Destination page bottom](docs/overnight/place-bottom.jpg)

### Home

- **"Find friends" appeared twice:** the button at the top, and a link beside "From your friends". The link is gone. With no friends yet, the banner still has its own button.
- **"Tap to turn over" was on every postcard.** It's on the first one only.
- **Likes and comments showed "0".** A count now only appears once someone has liked or commented.
- **Small phones (320 points wide):**
  - The tagline pushed the Postcards button off the screen; the tagline is left off at that width.
  - The region under each top pick wraps to two lines instead of "QUEENSLAND, AUS…".
- Files: `src/app/(tabs)/index.tsx`, `src/components/FeedPostcards.tsx`, `src/components/TripActions.tsx`

![Home feed](docs/overnight/home-feed.jpg)
![Home on a small phone](docs/overnight/home-small-phone.jpg)

### Hotel page

- **The friend's line appeared twice.** The score card said "Priya stayed and gave it 9.1" and the row beneath said the same. The card now says how your score was worked out.
- **Four full-width buttons were stacked.**
  - "See prices on Booking.com" is now the one main button.
  - "Or find their own website →" is a quiet link under it.
  - "Love it" and "Save to a board" sit side by side, and stack on small phones.
- File: `src/app/stay/[slug].tsx`

![Hotel page](docs/overnight/hotel-page.jpg)

### "See all stays" and "Hotels you love"

- **See all stays:** each of the 156 Crete hotels had its own bordered box. It's now a clean list with thin lines between hotels. On small phones the lines under each hotel wrap instead of being cut off.
- **Hotels you love:** the search box was labelled "Hotels you love" directly under the page title "Hotels you love". It's now labelled "Find a hotel".
- **Faster search.** It went from 130–300 milliseconds per letter to 10–50 on a laptop. I compared old and new on 140,220 hotel-and-search pairs and they gave identical results.
- Files: `src/app/stays/[slug].tsx`, `src/app/hotels.tsx`, `src/lib/stayQuery.ts`, `src/lib/placeStays.ts`

![See all stays](docs/overnight/see-all-stays.jpg)
![Hotels you love](docs/overnight/hotels-you-love.jpg)

### Collections and taste pages

- **Photo-less items are now soft cards.** Hotels, restaurants and things to do without their own photo were big identical blush squares (197 of them on "Where friends stayed"). They're now soft coloured cards in sage, blush, sky or champagne, led by the name, like the restaurant cards on place pages.
  - The same name always gets the same colour.
  - Anything with its own photo is unchanged.
- File: `src/components/explore.tsx`

![Where friends stayed](docs/overnight/where-friends-stayed.jpg)
![For your love of food](docs/overnight/taste-food.jpg)

### Explore

- **London travel times showed without a city.** With no departure city set, cards said "2h 16m by Eurostar" or "1h 50m flight", which assumes you live in London. They now show the place's kind ("City · Weekend") until you set a city near London. A test covers it.
- **Departure city page:** it was an empty search box until you typed. It now lists popular cities to tap: London, Manchester, Birmingham, Edinburgh, Glasgow, Bristol and Dublin.
- Files: `src/lib/explore.ts`, `src/app/departure-city.tsx`, `tests/nearbyTrips.test.mjs`

![Departure city](docs/overnight/departure-city.jpg)

### Add a trip

- **An outdated promise.** The "Just me" switch said "Trips are only shared once you're home". You removed that rule on 25 November, so it now says "Off: your followers can see it."
- **Small phones:** rows read "When did yo… Choose" and "How long did … Choose", and the search hint was cut off. The rows now wrap, and the hint is shorter on small phones.
- Files: `src/components/trip/TripForm.tsx`, `src/components/trip/PlacePicker.tsx`

![Add a trip](docs/overnight/add-trip.jpg)
![Add a trip on a small phone](docs/overnight/add-trip-small-phone.jpg)

### Your trip page

- **The month appeared twice:** on the photo and in a "When" box. The box now only appears for trips with exact dates, where it adds the days ("10–17 Aug").
- **The line under your note repeated the sections below it** ("1 stay · 2 restaurants · 1 tip"). It now says how it was, whether you'd go back, and who can see it ("Followers can see it").
- File: `src/app/trip/[id]/index.tsx`

![Trip page](docs/overnight/trip-page.jpg)

### You (profile)

- **Zeros while loading.** While your trips were loading, or with no internet, the stats said "0 trips · 0 countries · 0%". They now show dashes until your trips arrive.
- Files: `src/components/profile.tsx`, `src/app/(tabs)/profile.tsx`

### Saved

- **"New board" appeared twice:** the button at the top and a dashed tile at the end. The tile is gone.
- **Empty state:** with no boards yet, a line explains what boards are for.
- **The empty Want to go card showed its star twice.** It shows once.
- File: `src/app/(tabs)/saved.tsx`

![Saved](docs/overnight/saved.jpg)
![Saved, new user](docs/overnight/saved-empty.jpg)

### Boards

- **The × that removes a spot was only 10 points wide.** It now has a proper tap area.
- **The "Add to Crete" search hint was cut off.** It now reads "Hotels, food, things to do".
- **No internet:** a board that can't load now has a "Try again" button.
- File: `src/app/list/[id].tsx`

### Postcards, People, Settings, Join, travel map

- **Postcards:** the empty message sat in a bordered box; it's a quiet line now.
- **People:** with no internet it showed the error above a spinner that never stopped. It now shows "Try again".
- **Settings:**
  - Two sections were both labelled "Privacy"; the second (the privacy policy link) is now "About".
  - The under-18 note said "just for friends"; it now says followers, which is how the app works.
- **Join:** the date-of-birth boxes now share the row properly, and the hint says "followers" too.
- **Travel map:** with no internet it now has "Try again".
- Files: `src/app/postcards.tsx`, `src/app/people.tsx`, `src/app/settings.tsx`, `src/components/DateOfBirth.tsx`, `src/components/ui.tsx`, `src/app/map.tsx`, `src/lib/travelPlaces.ts`

![Postcards](docs/overnight/postcards.jpg)
![People with no internet](docs/overnight/people-offline.jpg)
![Settings](docs/overnight/settings.jpg)
![Join](docs/overnight/join.jpg)

### Behind the scenes

- **Per-account phone storage.** Five things were stored once per phone, so another account signing in on the same phone inherited them. They're now kept per account (`src/lib/accountStore.ts`):
  - setup answers
  - "Your scores" switches
  - the "places I look at" switch
  - saved friends' trips
  - likes and comments on example trips
- **Nothing is lost.** Your existing values move to whichever account opens the app first.
- **Delete account** still forgets all of it.
- **Bigger tap areas** for like and comment.
- **Dead code removed:** the old feed card (about 170 lines, replaced by the flip postcards) and two unused constants.
  - TasteCard is kept, because the project notes say you want it back for "Made for your taste".
- **Tidying:** the tab bar's colour moved into the theme file with the other colours (it looks the same), and `CLAUDE.md` describes the new behaviour.

---

## Bugs fixed, and how to test each

| Bug | What was wrong | How to test |
|---|---|---|
| Date of birth boxes | On Join, the day/month/year boxes didn't share the row; in the web preview the year box ran off the screen. | Sign out, tap Join COVA: the three boxes fit side by side, the year one a little wider. |
| Outdated privacy wording | Add a trip's "Just me" switch promised "Trips are only shared once you're home". | Open Add a trip and scroll to "Just me": it says "Off: your followers can see it." |
| Retry with no internet | With no connection, a board and the travel map had no "Try again", and People showed a spinner forever. | Turn on airplane mode and open People, a board, and the travel map. After about 15 seconds each says "Couldn't connect" with "Try again". |
| Zeros while loading | Your profile said "0 trips · 0 countries · 0%" while loading or offline. | Airplane mode, open You: dashes, not zeros. |
| London travel times | With no city set, Explore cards said "2h 16m by Eurostar". | Remove your departure city in Settings → Trips near you, then look at Explore's "Just for you": no flight or train times. |
| Small phones | The Postcards button was pushed off Home, and labels ended in "…" on a 320-point-wide phone. | Only shows on the smallest phones (old iPhone SE); checked in the web preview at that width. |
| Shared-phone settings | A second account on the same phone skipped setup and inherited taste answers, score switches and saved trips. | Sign out, sign in with a different email (a "+" alias of yours): you get the setup questions and an empty Friends' trips list. Sign back in as yourself: everything is still there. |
| Slow hotel search | Typing in "Hotels you love" could lag after the hotel list grew to 11,000. | Type "ikos" slowly; results should keep up. |

---

## Duplicates removed

- "Want to go" ×3 on destination pages → 1
- "Sample content" note ×2 on destination pages → 1
- "Find friends" ×2 on Home → 1
- "Tap to turn over" on every feed card → first card only
- "Priya stayed and gave it 9.1" ×2 on hotel pages → 1
- "Hotels you love" title and label → the label is now "Find a hotel"
- The month ×2 on your trip page → 1 (plus the days, for exact dates)
- "1 stay · 2 restaurants · 1 tip" summary repeating the sections below → removed
- "New board" ×2 on Saved → 1
- The star ×2 on the empty Want to go card → 1
- "Privacy" label ×2 in Settings → "Privacy" and "About"
- Code: the old feed card and post-card components (replaced by the flip postcards) and two unused constants

**About the "EXAMPLE" labels on the feed:** on the current build, EXAMPLE appears once, beside "Meanwhile, some example trips". The repeated labels you saw were from an earlier version; the code that drew them was among the dead code removed tonight. Hotel pages and sample profiles still each say once that they're examples.

---

## Still to do

| Severity | Problem | Where | Suggested fix | Size |
|---|---|---|---|---|
| High | Pull request #204 (handle plus hotels) is waiting for your OK, and this branch depends on it. | GitHub #204 | Say OK; I merge #204, check the database job, publish, then do the same for this branch. | small |
| High | The privacy policy is a draft: no legal check, no contact email. | `src/app/privacy.tsx` | Have it checked; add a contact email before launch. | medium |
| High | The app icon is still the old red "P". | `assets/images/` | A new COVA icon (stamp style, terracotta star). | medium |
| Medium | Log-in codes only reach your email until a domain is verified in Resend. | Supabase / Resend settings | Buy or verify a domain in Resend. **Costs money**, so it's your call. | small |
| Medium | The first hotel search after opening the app pauses briefly while the hotel list is prepared. | `src/lib/placeStays.ts` | Prepare it quietly a few seconds after start-up. | small |
| Medium | Place map pins are rough, from the prototype's drawings. | `src/lib/placeMaps.ts` | Real coordinates (plan Step E). | large |
| Medium | Reports only appear in the Supabase dashboard; nobody is told. | Database / Supabase | An email alert for new reports. Needs a database change, so it needs your OK. | medium |
| Medium | "Best time to go" and the map key sit in bordered cards; the rest of the page is moving to thin lines. | `src/components/BestTime.tsx`, `place.tsx` | Try them without the box. I left this because you chose this chart design. | small |
| Low | Very large text sizes are untested on a real phone. | Everywhere | Set the iPhone's text size to the largest and look at Home, a place page and Add a trip. | medium |
| Low | The tab bar is the old oat colour; pages are white. | `colors.tabBar` in `theme.ts` | Your call: white with a thin line, or keep. | small |
| Low | Inactive tab icons are 2.97:1 contrast (the guideline is 3:1). | `colors.tabIdle` | Darken them very slightly. | small |
| Low | A few box corners use 10–14 instead of the standard sizes (8/16/20). | `list/new.tsx`, `InviteSheet.tsx`, `list/[id].tsx` | Use the theme's sizes. | small |
| Low | Every screen writes its own "Couldn't connect / Try again". | Several screens | One shared component, so they all look the same. | medium |
| Low | The web preview only: long place names on feed cards end in "…", and switches have a teal knob. On the iPhone, names shrink to fit and switches are the right colour. | Web only | Nothing needed for the phone app. | — |

---

## Ideas I'd recommend but didn't build

- **"Best time to go" without its box.** The chart would sit more naturally on the white page with just a thin line above it, like the profile stats.
- **A white tab bar** with a thin line on top, to match the white pages; the raised + stays olive.
- **Hairline lists everywhere for long lists**, such as People and Blocked people, as on "See all stays".
- **Quiet hotel list loading** at start-up, so even the first search is instant.
- **A "What's new" Postcard** after each update, telling testers what to try.

---

## What I tried and undid

- **The formatting tool.** I ran an automatic code formatter on one file and it rewrote the whole file in a different quote style from the rest of the project. I put it back and made the change by hand, so the file matches the project's style.

## Decisions and assumptions I made

- **Built on #204.** You asked me to commit current work, then branch, so this branch includes the handle change and the OpenStreetMap hotels.
- **Which Want to go to keep.** I kept the one beside "I've been", because those two read naturally as a pair.
- **"Find friends" on Home.** I kept the button at the top rather than the section link, because the button is always in the same place.
- **The sheets in Add a trip** (When, How long, Who with) have no separate close button. Their big bottom button and a swipe down already close them, and your answer is kept as you pick, so a second close button would duplicate.
- **The map behind feed postcards without a photo** stays zoomed out (about a fifth of the world). Zooming in makes the drawn coastline blocky.
- **TasteCard and its filter list stayed.** The project notes say you're keeping them for "Made for your taste".
- **Not changed:**
  - the brand colours and fonts
  - the database
  - real data
  - the settings button
  - any feature or screen (none removed)

## What I checked, and how

- **Every change:** type check, code check (lint), the 93 automatic tests (one added tonight), and the iPhone and Android build all passed.
- **Screens:** 43 screens and states were photographed before and after at iPhone size in the web preview, including:
  - a new user with no trips
  - a user with 17 trips, boards and friends
  - a private profile
  - a sample friend's profile
- **Small phones:** every screen was scanned automatically at 320 points wide. Nothing runs off the edge; the only "…" left is web-only.
- **No internet:** 14 main screens checked; all end in a clear message with a way to retry.
- **Flows walked through:** Add a trip (place, when, how long, who with, score, save), the "Discard this trip?" prompt, "I've been" on a place page, delete trip (asks first), and all the pop-up sheets (comments, save, countries, trip order menu, friends' reviews, add to a board).
- **Accessibility:**
  - every text colour passes the standard contrast level
  - no buttons are missing a spoken label for screen readers
  - text follows the phone's text-size setting
- **Security:**
  - no secret keys in the code or its history; only the public "publishable" key, which is meant to be in the app
  - every one of the 22 database tables has its access rules switched on
  - all the special-permission database functions are locked down
  - the only thing open to signed-out visitors is the website's waitlist sign-up, as intended
  - **No keys need replacing.**
- **Location:** only the rough position, only while the app is open, never in the background. Only the city name is saved, on the phone. Location errors are handled.

## What I couldn't check

- **A real iPhone or iPad.** Everything was checked in the web preview at iPhone size; there's no phone in the cloud. Real Apple Maps, haptics and swipe gestures can't run there.
- **The real database.** I used a stand-in that answers like Supabase. The database rules were read and checked, not tried against the live project.
- **Very large text sizes and screen-reader use on a device.**

---

## Every change (newest first)

Ask me to undo any one by its name.

1. Explore: no London travel times unless you're near London
2. You: dashes, not zeros, while your trips load
3. Project notes: per-account saved trips
4. Postcards: empty message as a quiet line, not a box
5. Tidy: tab bar colour in the theme, a misplaced comment
6. Keep saved friends' trips and likes on example trips per account
7. See all stays: thin-line rows instead of a box per hotel
8. Hotel search: about five times faster as you type
9. Board: shorter search hint in "Add to <place>"
10. Project notes: describe the overnight changes
11. Collections: soft name-led cards for things without a photo
12. Departure city: popular cities before you type
13. Bigger tap areas for small buttons
14. Keep setup answers and score switches per account
15. No internet: People, boards and the travel map can try again
16. Remove the old feed card and two unused constants
17. Small phones: labels wrap instead of ending in "…"
18. Home: header and top picks fit small phones
19. Join: date of birth boxes fit the row
20. Settings: one Privacy section label, say followers
21. Saved: one New board button
22. Your trip page: month once, no repeated counts
23. Add a trip: drop the outdated "shared once you're home" line
24. Hotels you love: don't repeat the page title as a label
25. Hotel page: one main button, no repeated friend line
26. Home feed: say things once
27. Destination page: one Want to go button, one sample note
