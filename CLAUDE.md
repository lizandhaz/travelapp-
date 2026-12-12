# Postcard

Postcard is a holiday-rating **phone app**. Friends rate holiday **destinations** and **where they stayed** (hotel, Airbnb, villa and so on) out of 10, and add photos, food picks and top tips.

**Status:** an **Expo (React Native)** app. **Followers see each other's "Followers" trips** (Step C, Nov 2026), and Home's friends feed shows them. It switched from a Next.js website in Nov 2026, and the website is still in git history before that change. Real accounts work through Supabase (6-digit email code + age check). **Trips are real:** "Add a trip" (the **+** in the tab bar) saves to Supabase, and You and the trip page show your own trips with edit and delete. **Lists are real too:** Saved holds your "Want to go" list and lists you make, and You has a travel map of where you've been and want to go. **Boards can be shared** (owner, 4 Dec 2026): invite friends to edit a board with you (see "Shared boards" under Accounts and database). **The look and layout follow the owner's design prototype** (Claude artifact "XYZX without planning", https://claude.ai/artifact/3BfDhqqSC7Dp16yq5iR8vc) and the build plan made from it ("XYZX: build plan from the preview", https://claude.ai/artifact/PyyNwD1ztjQaUSEZhujhgQ). Everything except your own trips and lists (Home's picks and Friends feed, Explore, place pages) is **sample content from that prototype** in `src/lib/sample.ts` (91 places, each with details: the prototype's 40, 26 more added for the owner's "photo ready" places on 25 Nov 2026, then Santorini, Mykonos, Rhodes, Zakynthos, Athens, Barcelona, Seville, Marbella, Menorca, Porto, Lanzarote, Madrid, Rome, Gran Canaria, Ibiza, Sardinia, Lake Garda, Cinque Terre, Florence, Nice, Provence, Monaco, Bordeaux, Malta and Croatia; all but South Africa have a map). The roadmap is in `docs/plan.md`.

**App name:** **COVARA** ("Covara" in sentences; owner, 3 Dec 2026; before that COVA (23 Nov 2026), ATLO, and the placeholder XYZX). It lives in **one place**, `src/constants/brand.json` (`appName`). Code uses `APP_NAME` from `src/constants/brand.ts`, and `app.config.ts` reads the same JSON for the name under the icon. Never type the app's name anywhere else. (The project was originally called "Postcard"; that's still the Expo `slug` and the repo's history; notifications were called "Postcards" until 5 Dec 2026, and the database still uses that name.)

## Working with the owner

- The owner is **not technical**. Explain each step in plain English. When they need to do something on another website or app (Supabase, Expo, GitHub, the App Store), give exact click-by-click instructions.
- **Stop and ask before anything that costs money or can't be undone**: paid plans, Apple/Google developer accounts, deleting data or projects, force-pushing, sending real emails.
- Don't connect a service or add a paid one unless the current step in `docs/plan.md` calls for it and the owner has agreed.
- Work in small steps (one step of the plan per pull request), and say what to check when it's done.
- **Merging is autonomous** (owner's standing approval, 22 Nov 2026): once a pull request's checks all pass (tsc, lint, `npm test`, the phone export, and a click-through), Claude merges it itself (GitHub MCP `merge_pull_request`, merge method "merge") and publishes the EAS update, then tells the owner what changed and what to check. Don't wait for "merged".
  - **Exception: database changes.** If a pull request adds or changes anything in `supabase/migrations/`, stop and ask the owner before merging. After they say yes, merge, check the "Update Supabase database" job went green, then publish.
  - Everything in "Stop and ask" below still applies (money, deleting data, force-pushing, real emails).
- The GitHub repo is **public**. Never commit secrets. The Supabase **publishable** key in `src/lib/config.ts` is public by design (every installed app contains it). The Supabase **secret / service_role** key must never be in this repo or the app.

## Product rules (don't break these)

1. **Scores are out of 10 with one decimal place (8.8)** (owner's decision, Nov 2026): the trip's own score ("How was it?", a slider with a word like "Loved it") and, optionally, where you stayed. Always shown with one decimal (`formatScore`: 9.0, not 9). Words come from `scoreWord()` in `src/lib/score.ts`.
2. *(Removed by the owner, 25 Nov 2026: "post when home, never live location" is no longer a rule. Numbering kept so references to rules 3–6 still match.)* Future trip months stay blocked because of rule 6. **Privacy defaults that stay (safety, not rule 2):** photos are picked with `exif: false` and re-encoded so GPS is stripped before anything is stored, and the app never shows other people where someone is right now. Ask the owner before changing either; under-18s use the app.
3. **Ages: 13+ to join, 18+ to go public.** (Owner's decision, Nov 2026.) Everyone gives a date of birth at sign-up, and anyone under 13 is refused. 13–17s get a private, friends-only profile: they can never switch it to public, and they don't appear in search or suggestions to people who aren't already their friends. This is enforced in the database (see below), not just in the app. Date of birth is private to its owner.
4. **Notifications are called "Notifications"** everywhere in the UI (owner, 5 Dec 2026; they were "Postcards" until then, and the database still says `my_postcards` / `postcards_seen`). They open from the bell at the top of Home (with the unread count; a paper plane until 8 Dec 2026), not a tab, and show only real things from real people: never sample content.
5. **Each tab has one job; Home is mainly your feed, with a quick taste of Explore above it** (owner, 8 Dec 2026, Beli's structure, never its look; the earlier "feed only + one Top pick card" Home of that morning was undone): search bar, quick chips (Trending, Near you, Plan a trip, Top picks), an invite card while you follow fewer than 5, Featured collections, then "Your feed" (owner, 12 Dec 2026: "Suggested for you" removed). Top picks, Trending, collections and the Just for you grid live in **Explore**, which is for discovery; Home's chips and "See all" jump there. Headings say what each tab is for: "Your feed", "Explore", "Your boards", your profile.
6. **No trip planning.** The app is for rating trips you've been on, not planning future ones. Don't add itineraries, planning lists, bookings or future dates.

## Stack

- **Expo SDK 58**, React Native 0.88, React 19.3 and TypeScript (strict), with **Expo Router** (file-based screens in `src/app/`).
- Styling uses `StyleSheet` / inline styles with the tokens in `src/constants/theme.ts`. There is no Tailwind.
- Drawing (perforated stamp edges, the swash under accent words, icons) uses `react-native-svg`. Photo shades and placeholders use `expo-linear-gradient`; photos use `expo-image` (and `expo-image-picker` for picking).
- **Sample photos** live in `assets/photos/` and are **only the owner's own holiday photos** (`own-*.jpg`, EXIF/GPS stripped; the prototype's Unsplash photos were all removed, owner Nov 2026, so there are no photo credits). `src/lib/photos.ts` maps names to files; some prototype names point at the owner's files (`'bath-1'` → own-bath, `'maldives-1'` → own-maldives-beach, `'orlando-1'` → own-disney…; Longleat's photo is the house, `own-longleat-house`, owner 12 Dec 2026: the giraffes are from South Africa, so never those). **Photos must show what they're on** (owner, Nov 2026: "the mozzarella grilled on lemon leaves shows a tartare"): a hotel, restaurant, dish or thing to do only gets a photo of that very thing (e.g. `photoForActivity()`'s turtles and Krka); never one of the prototype's stand-in names (`food-pasta`, `pool-1`, `villa-1`…, which point at unrelated owner photos) or its place's photo. Explore's `ExploreItem.photo` is that item's own photo or null, and `cover` (the place's photo) is only for collection covers. Places, and theme collections whose photo fits the theme (Infinity pools, Places to eat), keep theirs. Sample places, stays, restaurants and feed posts with no photo of the owner's have `photo: null`: place headers and tiles show the blush-to-terracotta placeholder, feed posts the blush no-photo layout, sample friends their initials. Photo-led rows in Explore (Trending, Made for your taste and the Just for you feed) leave out anything without a photo; Home's top picks don't (owner Nov 2026: best matches first, photo or not; the stamp shows the name on the blush placeholder); collections need a cover (their own `photo` or a place with one), and no two collection tiles share a photo (`collectionTiles()` in explore.ts, used by Home and Explore). `photoForPlaceName()` (sample.ts) gives trips and board places the owner's photo for places without a page (`OWN_PLACE_PHOTOS`: Corfu, Dubai, Tenerife, Venice, Singapore, New York, Las Vegas (+ the Strip), San Francisco, the Whitsundays, Hamilton Island, Victoria Falls, Rottnest, Disney World, Avoriaz…). A place can have several (New York 6, Singapore 4, Algarve 3, Mallorca 3, Milan, Tenerife, Venice 2); `photoForPlaceName(name, seed)` picks one from the trip's or board item's id so trips to the same place differ. Paris's page also has the Louvre and Hôtel de Ville; "City breaks" uses Central Park as its cover. Add new owner photos as `own-<what>.jpg`, re-saved at 1000px with no EXIF. Never add stock or Unsplash photos unless the owner has bought a licence: four Shutterstock photos the owner bought (Nov 2026) are in as `own-zanzibar-hammock/-huts/-coast` (Zanzibar's page) and `own-kilimanjaro-giraffe` (Tanzania, Kilimanjaro, Serengeti… trips), `own-victoria-falls-sunset` (Victoria Falls / Zimbabwe / Zambia trips) `own-borabora-beach/-pool/-fish` (Bora Bora) `own-water-villas` (Bora Bora, and the cover of Explore's "Beach holidays"), and `own-copenhagen-nyhavn`, `own-hydra-harbour`, `own-turks-beach`, `own-kyoto-blossom/-pagoda/-river`, `own-marrakech-koutoubia/-rooftops` (those places' pages), `own-mauritius-aerial/-palms` (Mauritius), `own-ladigue-rocks` (La Digue, Seychelles), `own-palermo-cathedral` (Palermo, Sicily), `own-polignano-cove` (Polignano a Mare / Puglia), `own-positano-town` + `own-capri-faraglioni` (Positano; Capri also covers Explore's "Amalfi Coast" collection: Positano's stays, restaurants and things to do, `AMALFI` in explore.ts), `own-maldives-boardwalk` and `own-maldives-kayak` (Maldives; the kayak photo is the main one, owner Nov 2026), `own-comporta-boardwalk` (Comporta, Portugal), `own-madeira-cliffs`, `own-zermatt-matterhorn`, `own-lisbon-sunset`, `own-cotswolds-castle-combe` (Castle Combe), `own-santorini-oia`, `own-mykonos-beach`, `own-rhodes-lindos` (St Paul's Bay), `own-zakynthos-cliffs`, `own-athens-acropolis`, `own-barcelona-sagrada`, `own-verbier-village`, `own-seville-plaza`, `own-marbella-marina`, `own-menorca-cala`, `own-porto-ribeira`, `own-lanzarote-beach`, `own-madrid-cibeles`, `own-rome-stpeters`, `own-grancanaria-pines`, `own-cheltenham-hills`, `own-ibiza-esvedra`, `own-sardinia-cove`, `own-garda-sirmione`, `own-cinqueterre-vernazza`, `own-florence-duomo`, `own-nice-promenade`, `own-provence-lavender`, `own-monaco-harbour`, `own-bordeaux-miroir`, `own-malta-lagoon`, `own-croatia-coast`, `own-brighton-pier` + `own-brighton-beach` (Brighton; taken from the Palace Pier), `own-cambridge-kings` + `own-cambridge-sunrise` + `own-cambridge-chapel` (Cambridge; the chapel photo also on "Evensong at King's" via `photoForActivity()`), `own-chamonix-valley` + `own-chamonix-glacier` + `own-chamonix-slopes` (Chamonix; the valley and Aiguille Verte from the Brévent cable car is the main one), `own-courchevel-chalet` (Courchevel, owner 12 Dec 2026: a snowy chalet with its bell tower), `own-deia-village` + `own-deia-cove` + `own-deia-bay` (Deià; the village is the main one), `own-heidelberg-castle` + `own-heidelberg-oldtown` + `own-heidelberg-villa` (Heidelberg; the castle and Old Bridge is the main one, and also on its "Heidelberg Castle" thing to do via `photoForActivity()`), and for trips and boards only (no place page yet, `OWN_PLACE_PHOTOS`): `own-fuerteventura-sotavento/-cofete`, `own-granada-alhambra/-albaicin`, `own-halkidiki-town/-coast`, `own-kefalonia-village/-harbour/-assos`, `own-kos-harbour/-sunset/-kastri` (Kastri islet for Kefalos), `own-malaga-aerial/-streets` (Málaga; the aerial over La Malagueta is the main one), `own-milos-kayaks/-firopotamos` (Milos; Firopotamos's boathouses), `own-naxos-portara/-village/-courtyard` (Naxos; the Portara is the main one), `own-paros-naoussa/-alley` (Paros; Naoussa's harbour is the main one; "Naoussa" itself isn't matched, as there's one on the mainland too), and (all owner 12 Dec 2026) on place pages: `own-stanton-peaks/-piste/-chairlift` (St Anton; it had borrowed Verbier's photo until then), `own-stives-harbour/-street/-godrevy` (St Ives; the street photo is cropped to leave out a holiday let's website sign), `own-stratford-aerial/-trinity/-guild` (Stratford-upon-Avon; the Holy Trinity photo also on its "Holy Trinity Church" via `photoForActivity()`), `own-warwick-autumn/-river` (Warwick Castle), `own-york-minster/-street` (York; the Minster photo also on "York Minster"), `own-valthorens-village/-chairlift/-cablecar` (Val Thorens); for trips and boards only: `own-sansebastian-bay/-oldtown` (San Sebastián), `own-sintra-pena/-view` (Sintra), `own-taormina-theatre/-etna` (Taormina; the Etna photo also for Giardini Naxos and Etna), `own-azores-setecidades/-fogo` (the Azores), `own-dolomites-trecime/-carezza` (the Dolomites; Tre Cime also Cortina), `own-valencia-cathedral` (Valencia), `own-peniscola-bay` (Peñíscola only: the owner sent it with Valencia, but it's a different town); plain "Stratford" isn't matched (there's one in London) (all owner 12 Dec 2026), `own-longleat-house` (Longleat's page, and its "Longleat House and maze" thing to do via `photoForActivity()`) (those places' pages; Croatia is one Dalmatian-coast page: Dubrovnik, Split, Hvar), `own-paris-blossom` (Paris's main photo; the owner's own Eiffel photo `paris-1` stays as an extra), `own-mallorca-soller` (Mallorca's main photo, Port de Sóller) and `own-tenerife-anaga` (Tenerife's main photo, Taganana), `own-srilanka-sigiriya/-bay` (Sri Lanka trips: Sigiriya, Galle, Mirissa…), `own-srilanka-turtles` (Sri Lanka's turtle spotting at Hiriketiya, where it was taken, via `photoForActivity()` in sample.ts; not other turtle trips), `own-krka-falls` (any thing to do mentioning Krka, e.g. Croatia's Krka National Park, the same way; things to do on a place page are ordered best for you first once your taste is known) ( Kyoto also Japan trips). A few sample friends' feed posts use a place's non-header photo (Tom's Kyoto river, Maya's Marrakech rooftops, Jonah's Zanzibar coast, Sophie's safari); the rest stay without photos on purpose. Never add watermarked previews ("shutterstock" across the photo): they aren't licensed.
- Fonts come from `@expo-google-fonts/fraunces` and `@expo-google-fonts/dm-sans`. Import each style from its own subpath (e.g. `@expo-google-fonts/fraunces/600SemiBold`) so only the styles used get bundled.
- **Supabase** (`@supabase/supabase-js`) handles accounts and profiles. The session is kept on the phone with `@react-native-async-storage/async-storage`.
- **Real maps:** `react-native-maps` (in Expo Go: Apple Maps on iPhone, no key) for a place's "On the map" (owner, 1 Dec 2026: "I can't easily see where the recommended places are"). `components/AreaMap.tsx`: Apple's `mutedStandard` style, **light** (`userInterfaceStyle="light"`; the dark style made pins hard to see), Apple's own points of interest and buildings hidden but its town and area names kept. Our pins are drawn over it as the app's own buttons (`components/MapPins.tsx`; Apple Maps markers didn't reliably respond to taps, Nov 2026), placed at their **real** positions (no nudging): an olive (`action`) tag with the kind's icon (bed Stay, fork Eat, star Do, sparkle Hidden gem) and the spot's number from the list, pointing at the spot; every pin and numbered circle is the same colour (owner, 1 Dec 2026: colours that meant nothing looked odd; the icon says the kind). Spots that would overlap at the current zoom become one round olive circle with the count (`clusterSpots()`); tap it to zoom in until they split (spots within ~40 m pick the first and the card lists the rest). Names show beside pins only where they fit without covering anything (`placeLabels()`). The map starts framed on every spot with room for pins and names (`fitRegion()`), glides to a picked spot so it sits above the card (`regionForSpot()`, zooming in until it leaves its cluster), and shows "Show all" once you've moved. Clusters and names are worked out when the map comes to rest, so they don't flicker while you pinch. All the maths is in `src/lib/mapView.ts` (pure, `tests/mapView.test.mjs`: every place fits, 1 / 5 / 35 spots, clusters split, Sardinia's pins). `AreaMap.web.tsx` is a plain stand-in for browsers (town names from worldPlaces, the same pins, drag and +/−). Apple Maps can't be recoloured in Expo Go (custom map styles need Google Maps and a development build). Maps never request or show device location (`showsUserLocation={false}`).
- Every native module used must be one **Expo Go** includes, so the owner can test with Expo Go. Adding anything else needs a development build. Ask first.

### Trips near you

Location shapes Explore quietly (owner, Nov 2026: "intelligently personalized without making it obvious that multiple recommendation systems are operating"). There are no separate sections: with a departure city, **Just for you** is ordered by `curateExploreFeed()` (explore.ts) from `useExploreDeparture()`'s ranked groups (nearbyTrips.ts: taste score, best months and straight-line journey ease). Every ranked place follows a rhythm (mostly easy trips, a further one every few cards for discovery), each followed by two other cards (stays, food, gems); places you've been come after the new ones. A place card keeps its kind plus at most one reason: "Easy from London" for short hops, or "At its best in November" for further trips in season, never the group names. The prototype's London travel times ("2h 16m by Eurostar") show only for cities near London. Every destination appears once: Trending places and search's best matches are left out of the grid, and "One night in Bath" tiles give way to Bath's own card. The **Weekends** chip means short hops from your city when one is set. The city shows as a small outline pill beside "Just for you" (pin, "From London", ⌄; "Add your city" when none), opening `departure-city.tsx` (search, "Popular" UK and Irish cities before you type, Use my location on phones). `src/lib/nearbyTrips.ts` accepts a different journey estimator if route data becomes available.

Settings → Trips near you lets the user pick, change or remove their departure city. When the user chooses device location, COVA explains the feature before asking for approximate foreground access via `expo-location`. Explore refreshes only with existing permission. The device matches the position to a city using the bundled place catalogue. AsyncStorage holds only the city key and the selected mode, per signed-in account. There is no background check, online geocoder, or live location on maps or profiles. The web uses manual city selection. Expo Go uses its own permission wording, while a COVA build uses the wording in `app.json`.

### Expo notes

Expo changes a lot between SDK versions, so don't trust memory.
- Install packages with `npx expo install <pkg>` (it picks SDK-compatible versions). If Expo's servers are blocked, use `EXPO_OFFLINE=1 npx expo install <pkg>`, which reads the versions bundled with `expo`.
- Check APIs in `node_modules/<pkg>/build/*.d.ts` when the docs site isn't reachable.
- **Tabs** use `expo-router/ui` (`Tabs`, `TabSlot`, `TabList`, `TabTrigger`). The `<TabTrigger>`s must be written **directly inside `<TabList>` in `src/app/(tabs)/_layout.tsx`**, or the tabs silently do nothing. `Tabs` and `TabSlot` need `style={{ flex: 1 }}`, or on web the whole page scrolls and the tab bar floats.
- Signed-in vs signed-out screens use `Stack.Protected` with `redirectTo` in `src/app/_layout.tsx`.
- Element refs: use `ComponentRef<typeof TextInput>` (RN 0.88 types), not `TextInput` as a type.
- `app.json` → `web.output` is `"single"`, because AsyncStorage can't run during static rendering.
- `npx expo start` in CI mode (`CI=1`) doesn't watch files. Restart it after changes.

## Commands

```bash
npm install          # first time only
npx expo start       # dev server; scan the QR code with Expo Go
npx expo start --web # same app in a browser
npx tsc --noEmit     # type check: must pass before any PR
npx expo lint        # lint: must pass before any PR
npm test             # matching engine + search tests: must pass before any PR
npx expo export --platform ios --platform android   # proves the phone bundles build
EXPO_TOKEN=proxy-injected npx eas-cli@latest update --branch preview --environment preview --message "…" --non-interactive
                     # publish to Expo Go (the owner's phone); see "Publishing to the owner's phone"
```

## Publishing to the owner's phone

The owner has **no computer**, only an iPhone (with Expo Go) and an iPad. Claude publishes with **EAS Update** from the cloud session:
- Expo project `@postcardapp/postcard`, in the **postcardapp** organisation (moved from the personal account lizandhaz on 21 Nov 2026 so testers can be invited as View only; a project can only be transferred four times). projectId in `app.json` → `extra.eas.projectId`, `runtimeVersion` policy `appVersion`, and the channel `preview` linked to the branch `preview`.
- The QR code in `docs/expo-go-qr.png` encodes `exp://u.expo.dev/9e899203-22d1-447f-babc-27279789d30a?runtime-version=1.0.0&channel-name=preview` and always opens the latest `preview` update.
- The cloud environment "travelapp-" allows expo.dev, api.expo.dev, u.expo.dev and exp.host, and injects the owner's Expo token for api.expo.dev. Set `EXPO_TOKEN=proxy-injected` (a placeholder; the proxy supplies the real one).
- **Testers:** the project is private ("hidden"). Invite people to the postcardapp organisation as **View only** (expo.dev → postcardapp → Settings → Members); they sign in to Expo Go with their own Expo account and scan the QR code. Log-in codes only reach the owner's email until a domain is verified in Resend, so a tester's app account uses a "+" alias of the owner's email and the owner passes the code on.
- After merging a change (Claude merges app-only pull requests itself; see "Working with the owner"), publish an update and tell the owner to fully close and reopen Postcard in Expo Go.
- Changing `version` in `app.json` changes the runtime version, which breaks the QR link. Update the QR code if you ever do.

**Test accounts and the account switcher** (owner, 4 Dec 2026: "only in development builds, never in the live app"):
- Three test accounts, **Test Liz** (@test_liz), **Test Haz** (@test_haz) and **Test Susan** (@test_susan), made by
  `supabase/migrations/20261213120000_test_accounts.sql`: private adults who follow each other, with trips (Liz: Crete with
  Haz tagged, Lisbon, Kyoto; Haz: Mallorca, Verbier, Paris; Susan: Santorini, Marrakech), Want to go boards, loved hotels, Liz's
  "Trips with Haz" shared with Haz (editor) and Susan (viewer) with a note and hearts, and Haz's "Ski trips" with an open invite to
  Liz. Emails `test-liz@example.com` etc. (no mail is ever sent); everything is backdated 100 days so Trending ignores them.
- They sign in with one password, which is **only** in the Expo project's **preview** environment as
  `EXPO_PUBLIC_TEST_ACCOUNTS_KEY` (sensitive), with `EXPO_PUBLIC_DEV_TOOLS=1` beside it; the migration has only a bcrypt hash.
  **Never add either to the production environment, eas.json or this repo.** To change the password: a new migration with a
  new hash (`crypt(pw, gen_salt('bf', 10))`) and `eas env:update` on preview.
- The switcher: Settings → "Developer · test accounts" (a blue card at the bottom) and the same card on Log in
  (components/DevAccounts.tsx, lib/devAccounts.ts). Tap one to become it; switching from your own account keeps your own
  sign-in on the phone, so "Back to my account" needs no code. Settings and Log in load it with
  `process.env.EXPO_PUBLIC_DEV_TOOLS === '1' ? require(...) : null` written in the screen itself, so builds without that
  setting don't contain it at all (`npx expo export` checked; tests/devTools.test.mjs keeps it that way). Publishing must use
  `--environment preview` (CLAUDE.md's command and the GitHub workflow both do), or the switcher isn't in the update.

GitHub can also publish the merged app to the same preview. In **Actions → Expo Go preview → Run workflow**, select `main`. Leave **Publish to Expo Go** unchecked to verify Expo access. Tick it when you want to publish. The workflow uses the `EXPO_TOKEN` repository secret and publishes to the existing Expo `preview` branch.

## Folder map

```
app.json                  Icon, splash, plugins, Expo project link
app.config.ts             Adds the app name (from src/constants/brand.json) on top of app.json
assets/images/            App icon, splash, Android adaptive icons, favicon
assets/photos/            Sample photos: only the owner's own (own-*.jpg); no stock/Unsplash photos
src/
  app/                    Every file is a screen (Expo Router)
    _layout.tsx           Fonts, AuthProvider, Stack + Stack.Protected (signed in / signed out)
    welcome.tsx           Signed out: wordmark, Corfu photo stamp (the owner's own photo), "Where your friends loved staying", Join / Log in
    signup.tsx, login.tsx Join (name, email, date of birth) / Log in (email), then the 6-digit code
    (tabs)/_layout.tsx    Tab bar: Home, Explore, + (Add a trip), Saved, You. The + isn't a tab: a TabButton that pushes /add (owner Nov 2026)
    (tabs)/index.tsx      **Home** (owner, 8 Dec 2026, Beli's layout and flow, our look; components/HomeSections.tsx), top to bottom:
                          1. The wordmark (tagline from 360 wide), then two IconCircles: Find friends (person +) and Notifications (bell,
                             unread count badge). 2–3. **Stick to the top as you scroll**: a search bar "Search a place, hotel or friend"
                             (HomeSearchBar; a button that opens Explore's search box ready to type, which also finds people: components/
                             PeopleResults.tsx) and four equal olive chips in one row, lined up with the search bar so none is cut off (QuickChips, small icons and tiles, owner
                             9 Dec 2026: on phones the icon sits over the word, on iPad beside it; "Plan a trip" wraps on 320-wide phones): Trending → Explore's
                             Trending, Near you → Explore with Weekends (trips near you), Plan a trip → list/new (a board: no dates, rule 6),
                             Top picks → Explore's Top picks for you. Links use `openExplore()` (?section= / ?chip=near / ?search=1, plus `at`).
                          4. **Invite card** while you follow (or asked to follow) fewer than 5 (`FRIENDS_GOAL`): "Covara is better with
                             friends", 5 bars "1 of 5", "Invite friends" (share sheet); × hides it (per account, 'home-invite-hidden').
                          5. **Featured collections** ("See all" → Explore's collections): big photo tiles with the
                             title on them (collectionTiles(), names sized with fitWordSize/fitLines). A hairline, then 6. **"Your *feed*"**:
                             real friends' trips only (no example posts any more), or "Your feed is quiet for now" + Find friends when there are none.
                             **Suggested for you was removed** (owner, 12 Dec 2026; components/SuggestedPeople.tsx deleted; lib/suggest.ts,
                             lib/suggestedPeople.ts and suggested_people() stay, unused, in case it comes back).
                          **iPad** (≥ 700 wide, `isWide()`): the posts in two columns (left, right, left…), each post sized to its column
                          (FeedPost `width`). The top picks come from lib/topPicks.ts `useTopPicks()`
                          (diversified best matches you haven't been to or saved; "Popular picks" until your taste is known), used by Explore.
                          **"Your feed" (owner, 29 Nov 2026, borrowing the structure of Beli's feed, never its look; trimmed 30 Nov):** the example posts
                          show until friends post, with no EXAMPLE line or "Follow friends" banner (both removed 30 Nov, as were the "Ask your
                          friends" bar and ask.tsx). **Suggested for you** (removed 12 Dec 2026; was: owner, 8 Dec 2026; was "Popular on COVA", 1 Dec 2026, shown only while you
                          followed nobody): in the feed after two posts (at the top for new users), "Suggested for you" + See all (→ Find friends), a
                          sideways row: a **Connect contacts** card (Invite → share sheet; no contact matching yet), then people
                          (components/SuggestedPeople.tsx), each with × (hidden per account, 'home-suggested-hidden'): face, name, @handle, one true reason ("Also loves islands and beaches" = what you
                          share, led by what sets them apart; "140 followers"; "Follows you"; "New here") and Follow (→ Following / Requested);
                          tap the card → their profile. Ranked by lib/suggest.ts (taste likeness of the places on their shared trips 0.6 +
                          popularity on a log scale 0.4 + follows you 0.15; taste counts once yours is known; tests/suggest.test.mjs). People
                          come from suggested_people() (lib/suggestedPeople.ts; public adults only); until there are any, or before that
                          database update, the example friends, each card marked EXAMPLE in its corner (their Follow only shows on screen). Each post (components/FeedPost.tsx) runs edge to edge with a
                          hairline between posts, no card. **Owner, 1 Dec 2026: "everything about a friend's trip should fit on the postcard,
                          with the rest left to their profile"; nothing in a post opens the trip page.** Header: face + name in bold (one
                          button → their profile: /user/[ownerId] for real people, the sample profile otherwise) and a grey details line on **one
                          line** (owner, 3 Dec 2026): "6 nights · as a couple", or the short form "6 nights · couple" when that won't fit beside
                          the face (FeedPost `detailsLine()`; past that it ends in "…"); where they stayed is on the postcard's back, not here. **The score shows once**
                          (owner, 3 Dec 2026): on a photo postcard it's a bigger stamp (66, 1.5× the old 44) stuck on the photo's top right,
                          inset 14, tilted 1.5°, with a soft shadow under its perforated edge (ScoreStamp `px` + `shadow`; PostcardFront
                          `stampPx`), so it flips away with the photo; on a map front (no photo) it stays at the header's right (53, 1.2×).
                          The month is at the photo's top left; the place's name uses the full width (the stamp is at the top). A strip you swipe sideways: the flip postcard
                          (FlipCard `stamp={false}`; tap = turn over, tapping the place's name = its place page), then their other photos (just
                          photos, they open nothing; real trips: photos after the cover; example posts with a photo of their own: the place's
                          other photos). "14 likes · 2 comments"; like, comment, share and save (TripActions FeedActions; no Want to go since
                          1 Dec); when they posted it in small grey. A dozen posts are drawn, more as you scroll (useTripsWindow).
                          **The postcard (components/FeedPostcards.tsx)**: front = the trip's photo, else the place's, else a soft map with a pin;
                          the month at the top; the place's name big (lib/postcardPlace.ts `postcardPlace()`: the city or place as the title,
                          the country as the small spaced label, a country on its own = title with no label, never the same name twice; used
                          by every postcard: feed, profiles, trips grid) sized by `fitTitle()` to at most two lines. Back (`backOf()`: message,
                          Stayed at (up to two lines for a long hotel name), Ate at (two at most), Top tip (all of it: tips are at most 20 words, lib/tipLimit.ts, owner 1 Dec 2026); example posts take restaurants and tip from the sample trip):
                          message + details on a wide card (≥ 340) whose details fit down the side = two columns with a thin line; otherwise = message on top, a line,
                          then the details ("STAYED AT  Le Sirenuse", one line each, the tip in full); message only or details only = centred; the message ends in "…"
                          after as many lines as fit. Nothing on the back: the card doesn't turn over and has no "Tap to turn over" (the hint is
                          on the first post only). Front and back share one fixed box. **Temporary:** app/postcard-preview.tsx (Settings → Try
                          out → Postcard preview) shows every state (minimal, message only, hotel only, medium, full, country only, long name);
                          remove once the owner signs off. Earlier (FlipPostcard, removed with the friend's trip page; overnight audit 2 deleted the code):
                          the feed was a FlipPostcard (components/FeedPostcards.tsx): the front is the trip's photo, else the place's, else MapFront (a
                          muted map around the place with a terracotta pin and the name), with the score stamp and the month as plain small
                          capitals ("JUN 2026", Postmark; no circle) and "Tap to turn over" (first card only, overnight audit Nov 2026); tapping turns it (Animated rotateY) to a real
                          postcard back (their words | month, place, Stayed at, Their trip →; no "<who> wrote" or stamp since 30 Nov). Who posted it and
                          Like/Comment/Save sit under the card. No friends: a slim "Follow friends to see their trips here. [Find friends]"
                          banner, and EXAMPLE once beside "Meanwhile, some example trips". (Photo-front, pinboard and other no-photo fronts
                          were tried and removed.)
                          Earlier Home (before 8 Dec 2026): wordmark + Find friends and Notifications buttons; "Top picks for you" (big photo stamps with your score, sideways;
                          no text under them); "Dip into collections" (Explore's collection tiles); "From your friends" (no "Find friends" link beside it: that's the header button; like/comment counts hidden at 0; was FeedCard: big photo
                          with who, when they posted, month, place and score, or for a post without photos a mini postcard on cream (owner's pick, Nov 2026: the place in italic, no "Greetings from" (owner: too cheesy)
                          with their score as a tilted stamp, then their words left of a middle line and the stay on the right), then Like / Comment / Save. Feed cards and place pages' "What friends said" show only the trip's score, never the stay's (owner Nov 2026: two ratings were confusing; the stay score shows on the postcard back and the friend's trip page); opens as a postcard (postcard/[id] with the friend's trip id), owner Nov 2026. Real trips from people
                          you follow (lib/friendsFeed) replace the sample feed once there are any; the sample feed mixes photos/no photos on purpose). A thin line sits above "From your friends"
    (tabs)/explore.tsx    **Explore = discovery** (owner, 8 Dec 2026), top to bottom: the heading "*Explore*", the search box and chips (stick
                          to the top as you scroll), **Top picks for you** (TopPicksSection, the row that used to be on Home), **Trending this
                          month**, **Dip into collections** (the collection tiles, called "Find your next trip" until then), **Explore by your
                          taste** (TasteSection stamps → taste pages; "Explore by taste" with eight common tastes until yours is known), then
                          **Just for you** with the "From London" city pill (trips near you). Top picks and Trending places are left out of
                          Just for you so nothing shows twice. Home links in with ?section=picks|trending|collections (scrolls there),
                          ?chip=near (Weekends) and ?search=1 (focuses the box); searching shows People first when any match. iPad: the grid has 3 columns from 700 wide and 4 from 900; top-pick cards stay
                          phone-sized (at most 320 wide).
                          Explore (prototype layout): pinned search + filter chips (picking one, or searching, filters the feed and
                          jumps down to it). **Search by name first** (owner, 1 Dec 2026: "sard" showed Sardinia third, behind pages that
                          only mentioned sardines): lib/placeSearch.ts `searchNames()` ranks destinations, the towns they cover, hotels and
                          restaurants: exact 100 > name starts with it 80 > a word starts with it 60 > a destination's country/region 50 >
                          inside the name 40 > close spelling 30 (only when nothing really matches); within a step destinations +8, towns +5,
                          how well known (+0–4) and your taste/saves (+0–3, `boost`), never a whole step. Other names in lib/placeAliases.ts
                          (PLACE_ALIASES: Sardegna, Majorca, NYC…; PLACE_TOWNS: Dubrovnik, Oia, Cape Town… as their own results), towns also
                          from the stay guide. Accents, capitals, apostrophes and punctuation ignored. Hotels and restaurants from 3 letters.
                          Results (components/SearchResults.tsx) are rows "Sardinia · Island, Italy" / "Cagliari · City, Sardinia" / "Forte
                          Village · Hotel, Sardinia" under Destinations / Hotels and places to stay / Restaurants when there's more than one
                          kind; worked out a beat behind typing (useDeferredValue); the index warms up 0.6 s after Explore opens. "Best matches"
                          by description (searchTrips) only when the search asks for more than a name ("beach in May"); a plain word that's no
                          name shows "Places that mention it". Nothing at all: "No results for …" + "Did you mean" (suggestNames). Empty box
                          while typing: Recent searches (lib/recentSearches.ts, 8, per account on the phone, Clear). tests/placeSearch.test.mjs, "Find your next trip" collection tiles (24, each opens its collection, no counts),
                          **Trending this month** under the collection tiles: the same sideways row of photo TrendCards as before (rank badge
                          "#2 ↑" when it climbed since last week, name on the photo, the reason under it), now **10** (owner, 3 Dec 2026: a
                          numbered list was tried and turned down, "keep the same format, just expand the list"). Ranked by lib/trending.ts
                          from the daily counts of trending_counts() (lib/trendingLive.ts, kept for the day): different people per place in
                          the last 30 days, trips × 3 + Want to go × 2 + boards × 2 + views × 0.5, lifted/lowered by growth against the
                          previous 30 days (only once that period had real activity), "Rising fast" / "9 trips posted" / "14 people saved it";
                          places without a photo are left out. **Seasonal fallback** below MIN_ACTIVE_PEOPLE (30) active people: places at
                          their best this month ("28° and at its best"), with any real trending places first. tests/trending.test.mjs. ("Made
                          for your taste" was removed for now, owner Nov 2026; TasteCard/rows.taste stay),
                          and "Just for you": a long two-column photo feed (60 at a time, more as you scroll)
    add.tsx               Add a trip (components/trip/TripForm), a fullScreenModal stack screen sliding up over the tab you were on (owner Nov 2026),
                          from the tab bar's + or a place page's "I've been" (?place=&country=). × top right goes back (router.back, or Home);
                          with anything entered, the ×, Edit's back arrow and the phone's back all ask "Discard this trip?" (DiscardPrompt:
                          Keep editing / Discard) via expo-router's usePreventRemove. After saving it's replaced by the new trip
    (tabs)/saved.tsx      Saved ("Your boards"; lists are called **boards** in the UI, owner Nov 2026, though the code and database still
                          say boards/lists): your Want to go board and your own boards ("Made by you"; new boards only from "+ New board" at the top, with a line when there are none;
                          a board you share says "Shared with N"), **Shared with you** (invites with Accept / Decline, then boards friends shared
                          with you, the owner's face on the tile, "From Haz" as "Haz’s"; no "join with a code" box any more, owner 4 Dec 2026: invite links do it), and
                          Friends' trips you've saved (SavedTripCard grid)
    (tabs)/profile.tsx    You (built from components/profile.tsx). **Every profile is laid out like a clean travel journal** (owner, Nov 2026: "too
                          many boxes, chips and buttons competing"): white space and hairlines instead of bordered cards, at most one clear action
                          a section, nothing repeated, nothing cut off with "…". Top to bottom:
                          1. ProfileBar: on You, three round cream buttons with olive icons in the top right (owner, 5 Dec 2026: the text links
                             were fiddly): Find friends (person +, a small terracotta dot while follow requests wait), Edit profile (pencil),
                             Settings (sliders); IconCircle (ui.tsx: 42 + hitSlop, pressed = fade and shrink a touch, `dot`). Other profiles:
                             back left, ••• right.
                          2. ProfileTop: picture (tap to change), name, "@handle" + a small lock when private (+ home town on sample friends),
                             followers / following (tap → people.tsx); the picture's + badge changes your photo (no "Add a trip" button:
                             that's the tab bar's +). Other profiles: FollowRow, one compact Follow / Following button with "Follows you" as small text.
                          3. Stats and map as one section: ProfileStats (one serif line with thin dividers, no boxes; Countries and % "Of the
                             world" open CountriesSheet on You) with TravelMapCard directly under it (no heading of its own; a light key line
                             "9 been · 7 want to go · Open map"; hidden when there are no places at all).
                          4. TasteLine → components/TasteBadges.tsx TasteSection (owner, 1 Dec 2026: chose postage stamps over luggage tags
                             and a passport page): a small label, then each taste as a perforated stamp like ScoreStamp (sage paper, dotted
                             inner line) with an olive line drawing (components/TasteIcons.tsx, a compass for new tastes) and its name in
                             small capitals underneath, gently tilted, in a row that scrolls sideways (up to 8). Press = a quick "thud",
                             then taste/[tag]. The stamp is components/TasteStamp.tsx, shared with destination pages; tastes shown are
                             only the stamp list (lib/destinationTags.ts STAMP_TAGS, via match.ts `topTastes`).
                          5. "Your boards": one row of same-size BoardCards (title up to two lines, just the count under it), with
                             **"Hotels I love" as a board that makes itself** once you've loved a hotel (LovedHotelsBoard → hotels.tsx; the
                             ♥ chips row was removed; also a tile in Saved), then saved friends' trips; See all → Saved.
                          6. **Trips as a grid of photo postcards you scroll down through** (TripsSection + lib/tripGrid.ts): the first trip
                             big across the page, the rest in two staggered columns (an odd one out becomes a wide postcard, never half a row).
                             Each tile is only the postcard's front (FeedPostcards PostcardFront, `compact` in columns): the trip's photo, else
                             the place's, else the travel map; place, country (left out when it repeats the name), score stamp, month. Tap →
                             the trip. One control, "Newest ▾" beside the heading: a small menu with the order (Newest / Oldest / Top rated)
                             and the years ("Newest · 2025 ▾"); small italic year headings by date with every year showing. A dozen trips are
                             drawn at first, more as you scroll (useTripsWindow; the page's <Screen onScroll>). No trips: one line + one button
    list/[id].tsx         One board, in one of two layouts (owner Nov 2026; `boards.layout`, lib/boardShape.ts):
                          **destination** ("Crete 2027"): the place is the theme, not an item (its photo as the default cover, "CRETE, GREECE"
                          label, counts "1 hotel · 2 restaurants"), spots under ● Where to stay / ● Where to eat / ● Things to do (cards of rows,
                          tap → stay page or place, ×), "Elsewhere" for anything from another place (+ "Make it a collection"), "More about
                          Crete"; "+ Add to Crete" opens a sheet searching the place's hotels, restaurants and things to do (lib/boardSpots.ts,
                          "Saved ✓"; anything else typed can be added as a stay / somewhere to eat / a thing to do), plus "Add a different
                          place instead": the same place says "Crete is already this board's place", another asks "Make … a collection?".
                          **collection**: each place as its own section (photo banner with your score, country · N saved spots, ×) with its
                          spots grouped underneath; places known only from their spots get a section too; counts "3 destinations · 8 spots";
                          Want to go is always a collection ("With Maya" / "+ Invite"). Empty boards suggest what to add. Delete at the bottom
                          **Shared boards** (owner, 4 Dec 2026): the header's person+ icon invites (owner; once shared it opens "Who's on this
                          board"); the privacy line becomes faces + "You + Haz" / "Shared with 3" (lib/boardPeople.ts `sharedLabel`, tap → the
                          members sheet). On a shared board each place, hotel and restaurant shows "Added by Haz" with their face, a heart with
                          its count, "Add a note" (editors) and the note ("Go in spring" · Haz); Newest / Most loved switch beside "+ Add";
                          viewers get no + or ×; editors can't change the board's type, name, cover or people; members "Leave this board"
                          (what they added stays), the owner's Delete says the others will be told. Changes by others show every 15 s while
                          it's open, and on pull to refresh. Everything for sharing is in components/BoardSharing.tsx (Face, FaceStack,
                          MembersSheet, BoardInviteSheet (type names with PeopleSearch, + "Share an invite link"), NoteSheet)
    list/new.tsx          New board: "What's this board for?" cards (A trip to one place / A collection of places); one place → pick it (the
                          name, cover and label come from it); name, cover photo (the place's photos first; the default tile is the place's
                          photo or "Collage"), who can see, then **"Plan it with"** (new boards only, optional; owner 4 Dec 2026): type names
                          (components/PeopleSearch.tsx) and everyone added gets an editor invite once the board's made; "Share an invite link"
                          (offered when nobody's found) shares the board's link after creating it. Edit (?id=) can change the type (one place only with at most one place on it;
                          choosing one place for an empty board asks which place). From "Save to a board" (?place=, or a spot's kind/parent)
                          the place (or the spot's place) starts as the destination and the thing is added
    collection/[id].tsx   One Explore collection (places or things) as a 2-column grid, best for you first
    taste/[tag].tsx       One page for every taste (owner Nov 2026), opened from the tags under "Your taste" on any profile: "For your love of
                          <taste>", Spots for you (tastes that are search topics: food, ski, spas, walking, nightlife, history, culture, golf,
                          wine) and Best places for you (2-column, best for you first, opening tailored to the topic). explore.ts `tastePage(tag)`:
                          places tagged ≥ 0.5, or with enough matching things (TASTE_TOPIC `min`; never for ski/hiking/outdoors)
    map.tsx               The full travel map: yours, or someone else's (?user=<id> real person, ?who=<id> example friend; owner 1 Dec 2026),
                          only what they share with you (lib/travelPlaces.ts loadUserMap; locked line otherwise). All/Been/Want to go, names on
                          pins, pinch to zoom (iPhone), starts on the whole world ("Zoom in" frames the places), place chips; tap a pin → small card (place · country · Been/Want to go, "See
                          Priya's trip →" / "More about X →"); on someone else's map "Compare with my map" rings places you've both been (olive)
                          and theirs on your Want to go (terracotta) with "Priya's been to 3 places on your list".
                          The map has a fixed pixel size (`mapSize()`: app width less gutters, height from the aspect ratio) and is framed on
                          all your places whatever the tab, so switching tabs only changes which pins show (owner Nov 2026: it used to squash)
    save.tsx              "Save to a board" from a place page (or a hotel/restaurant/thing to do's bookmark: ?kind=stay|eat|do|gem
                          &parent=<place>&parentSlug=): tick boards (Want to go first), then "Shared with you" boards you can edit, + New board
    notifications.tsx     **Notifications** (owner, 5 Dec 2026: "simplify it"; was Postcards, "Love from friends", with sections and sample
                          postcards), opened from Home's bell (badge = lib/notificationsLive unread rows). Title "Notifications"
                          in serif, then one list, real people only: follow requests at the top with Accept / Decline (accepted → "Harriet
                          started following you" in place; declined → gone), then everything else newest first: new followers, likes and
                          comments on your trips, board invites (Accept / Decline; accepted → "… You joined."), joins, adds and deleted boards,
                          and friends rating places on your Want to go or boards. Similar ones grouped (lib/notifications.ts): likes on one
                          trip, new followers, joins of one board, one person's adds to one board, one friend's ratings, each within a day
                          ("Harriet and 2 others liked your Corfu trip", "Harriet added 3 places to …"). Row: face + small action icon, name in
                          bold, what happened, when; new = a small terracotta dot and the time in terracotta; opening the page marks all read
                          (requests and invites count until answered). Tap → their profile (several new followers → People), your trip or the
                          board. Empty: "No notifications yet". Requests are no longer shown on You (owner, Nov 2026)
    find-friends.tsx      **Find friends** (?q= starts the search) (owner, 5 Dec 2026: "a simple search-first screen", Instagram's structure, our look): back + one
                          search box ("Search by name or username", ready to type, sticky at the top; the keyboard closes as you scroll).
                          Empty: Recent (people you opened, × each, Clear all; lib/findPeople.ts, 15, per account on the phone), or "Find
                          friends by their name or username." + Invite friends (share sheet with a link to the app, lib/links.ts SITE).
                          Typing: people you know match on the phone straight away (lib/peopleSearch.ts, tests/peopleSearch.test.mjs), then
                          the database's find_people() after a 180 ms pause takes over (names, @usernames, accents, slips, ranked; see
                          Accounts and database). Row: face, name, @handle, a hint on its own line ("Follows you" / "Followed by Harriet +
                          2 more"), Follow / Following / Requested (components/FollowButton.tsx; undoing asks once). Tap → user/[id] and onto
                          Recent. Nothing: "No one found for “…”" + Invite them by link. Opened from Home's and You's "Find friends"
    people.tsx            People (real; followers & following, owner Nov 2026): "Your people", tabs Followers / Following / Requests (?tab=);
                          remove a follower, unfollow, accept or decline (each asks once); "Find friends" top right (the search moved there,
                          5 Dec 2026)
    (retired)             **A friend's trip has no page of its own** (owner, 1 Dec 2026: postcard/[id], friend-trip/[id] and FriendTripPage were
                          removed). It lives on the feed's postcard and on their profile: profile grid tiles (FriendTripTile) and Saved's
                          friends' trips (SavedTripCard) are FlipCards that turn over where they are (small tiles: two details at most, the tip
                          on two lines); place pages have no "See Tom's trip →" (the
                          friend's name opens their profile); someone's travel map opens the place. Report this trip or block: the ••• beside
                          when a real person's post was posted (FeedPost)
    person/[who]/         A sample friend's profile, laid out like You (owner Nov 2026: "everyone's profile the same as mine"; lib/samplePeople.ts):
                          index.tsx: picture/initials, name, @handle · home town, followers & following counts at the top, bio, Follow/Following
                          (local only) + "Follows you", stats tiles, their taste, travel map (open={false}), "<Name>'s boards" and
                          "<Name>'s trips" (the same grid of photo postcards as You; each turns over where it is). follows.tsx: Followers/Following lists (?tab=).
                          board.tsx?i=: one board's places. Linked from friends' avatars on feed cards, place pages' "What friends said"
                          (FriendName) and the feed postcard's avatar
    stays/[slug].tsx      "See all stays" for a place (owner Nov 2026: dozens of hotels): search box, style chips (Luxury, Boutique, Design,
                          Family, All-inclusive, Villas, Good value), the same price slider (stays without a price only at "Any price"),
                          then every stay best for you first (lib/rankedStays.ts), loved ones on top. Place pages show 8 + a "See all N" card
    hotels.tsx            "Hotels you love": a forgiving hotel search over every stay we know ("ecos" finds Ikos Kissamos; lib/placeStays
                          searchHotels + lib/stayQuery), ♥ to love one, "Add it yourself" (name + place) when it isn't found, loved hotels as
                          pills (lib/lovedHotels.ts, on the phone per account; shown first on their place page as "♥ You loved this", as the "Hotels I love" board on You and Saved,
                          and fed to taste at weight 1). Then (owner Nov 2026: "I love Ikos, Four Seasons, luxury but not too expensive"): brand chips
                          (PICK_BRANDS), a budget a night (Good value / Comfortable / Luxury, sensibly priced £300–600 / Money no object)
                          and styles (All-inclusive, Villas…); kept on the phone per account (lib/hotelPrefs.ts). From Settings → Your
                          taste and the "Tuned to … · Change" pill under a place page's Where to stay
    settings.tsx          (Preview app only: "Developer · test accounts" at the bottom, see Publishing → Test accounts.) Settings (Privacy: public profile + who sees trips/boards/stats-and-map, and "Show my Want to go to others" (owner 1 Dec
                          2026: the Want to go board's own visibility, friends ↔ private; a new one starts private, so off), public-profile note, Your scores: switches for my trips / saved places / friends' scores / places
                          I look at, clear viewed places, Blocked people, About → Privacy policy, sign out, Delete account), opened from You
    edit-profile.tsx      Edit profile (owner Nov 2026: handles looked auto-generated): your name and your handle ("@" box; checked as you
                          type: 3–30 letters, numbers or underscores; the database says if it's taken). lib/profiles.ts updateProfile
    privacy.tsx           The privacy policy (plain-English draft; readable signed in or out)
    join/[code].tsx       Where a board invite link lands (readable signed in or out): signed in → "Join this board?" (Join the board / Not now; never joins without a tap, overnight audit 2) then opens it;
                          signed out → "You’re invited to a board", Join / Log in, and the board opens by itself once you're in
                          (lib/boardInviteLink.ts keeps the code on the phone for 24 h; Home waits with first-time setup meanwhile)
    user/[id].tsx         A real person's profile (owner, Nov 2026), laid out like You: picture, name, @handle · Public/Private profile, follower
                          counts, Follow / Follow back / Requested / Following, ••• Report or block; then only what they share with you
                          (profile_card: stats + travel map, boards, trips as the grid of postcards that turn over); "This profile is private" when nothing.
                          Opened from People (tap a person) and a real friend's trip (the face on its page)
    setup.tsx             First-time setup (Step I, owner Nov 2026): 3 tap-only steps (holidays you love, who you go with, tap places once for Been
                          / twice for Want to go), "Skip for now". Home opens it once for anyone with nothing to go on (lib/startTaste.ts, kept on
                          the phone per account via lib/accountStore.ts; retake from Settings → Your taste). Answers feed taste.tsx: an `interest` signal for the types, and "been"
                          places as trip signals with `told: true` (shape taste, never shown as "yours"; reason "Like X, where you've been");
                          Want to go places are saved to the real board
    place/[slug].tsx      **Destination stamps** (owner, 3 Dec 2026): the place's 2–4 taste stamps (lib/destinationTags.ts, reviewed in
                          DESTINATION_TAGS.md; the same list as profile tastes) under "Good for" in PlaceFacts (owner, 3 Dec 2026: in place of
                          the "Good for" line of text; first tried under the score card), replacing the old "ISLAND · BEACH" kicker on the photo (detail.kicker still feeds matching). TasteStamps size "sm" (52); once your taste is known, ones
                          that match yours are a shade stronger (`stampPaperStrong`); no tick and no "Matches…" line (owner removed both,
                          3 Dec 2026). The "Example page…" note under the score was removed too. Tap → taste/[tag] (whose page always lists places with that stamp). Explore cards stay without
                          stamps (owner: don't crowd the place cards). The stamps also feed the engine (placeFeatures.ts, 1 → 0.75 by
                          position; Romance and Adventure at half, as they describe character more than the kind of holiday).
                          tests/destinationTags.test.mjs.
                          A sample place: photo, one-tap "Want to go" beside "I've been" (only there: the photo's and the bottom one were removed, overnight audit Nov 2026; the page ends with one "Save to a board"; "Good for" is the place's taste stamps), score card (owner, 30 Nov 2026: "tighten it right up"; 4 Dec 2026: about one line high, no ⓘ on the stamp and no "Why 9.5?" link, both removed by the owner): the stamp beside "Your score"; tapping the stamp (or "Your score") opens "How we worked this out" (the reasons, minus any friend's score, then where the score starts and what moves it). Top right, the friends who've been: at most 3 small overlapping faces, a short count and a ›  ("1 would go back" / "2 of 3 would go back" / "2 have been"; lib/friendTrips `goBackShort`, counted from the same friends as the faces; `goBackLine`'s longer "2 friends would go back" is the sheet's and screen readers' wording); tap → every review in a sheet; hidden when no friend has been. `scoreCardFit()` keeps it clear of the title: one line when it fits, else the count on two lines under the faces, else that with the small stamp (320-wide phones). No friends' average, reasons line, divider or quote in the box,
                          InviteRow once on Want to go ("Going with someone?" + Invite, one line), On the map, Best time to go (components/BestTime.tsx), where to stay,
                          then "More about <place>" (tap to open: where to eat, things to do and top tips; owner Nov 2026: keep the page short; the Culture section was removed, its data stays for matching), "I've been" (opens Add a trip with the place filled in)
    stay/[slug].tsx       One hotel, villa or Airbnb (?name=, from a place page's Where to stay card; owner Nov 2026): a sage band with type, name and
                          its place; your score (cream card); price from / type; the description; the friend who stayed (score, would stay again → their
                          profile); "See prices": Booking.com search (Airbnb search for Airbnbs/apartments), the one main button, with "Or find their own
                          website →" (a web search) as a quiet link under it, opened with Linking (no dates or booking in the app: rule 6); "Where it is"
                          was removed (owner, Nov 2026); Love it and Save to a board side by side (stacked on small phones), then a quiet "Not for me"
                          link (lib/notForMe.ts; "You said it's not for you · Undo"). The score card gives the main reason and opens "How we
                          worked this out": each part with its points (recommend.ts), not the friend's line (their own row below says it)
                          Prices are rough sample "from" figures (shown as "from about £X"), not live; each place's staysFrom = its cheapest stay
    trip/[id]/index.tsx   One of your trips. Header (owner, 4 Dec 2026): your cover photo, else the place's photo, else **the place on the
                          map** (components/PlaceMap.tsx, the same map as postcard fronts, with a soft white fade at the bottom and ink text);
                          the title and the small country label follow lib/postcardPlace.ts (a country on its own shows once; also "Also on
                          this trip"). (Title sized with fitWordSize/fitLines beside the stamp; the month pill on the photo, With / How long
                          below, and "When" only for trips with exact dates; one quiet line: how it was · would go back · who can see it); "Likes and comments" (TripLikesAndComments:
                          who liked it, comments, reply box; hidden until there are some); at the bottom a "More about <place>" card with
                          the place photo (when it has a page), then Share (terracotta, share icon) and Edit (outline, pencil) side by side, and a quiet
                          "Delete trip" text link (owner, Nov 2026: four stacked full-width buttons looked heavy). Share (lib/share.ts tripShareText: place, month, score, who/nights, note, stay,
                          restaurants, tip as plain text; never a location or link), Edit and Delete (confirm first)
    trip/[id]/edit.tsx    Edit a trip (same TripForm, prefilled)
    +not-found.tsx        "Lost in the post"
  components/
    ui.tsx                **Keyboard** (owner, 4 Dec 2026: the hotel box hid behind the sheet's heading while typing): every `Input` asks the
                          page it's on to scroll it to just below the top of what's visible when focused (`useRevealField`; pages provide it
                          with `useFieldReveal` + `RevealProvider`, or `<Screen revealFields>`), so the box is never under a heading or the
                          keyboard and its suggestions get the room under it. Add a trip's question pages (TripForm `SheetPage`) make room for
                          the keyboard with lib/keyboard.ts `useKeyboardOverlap` (measured on screen), never KeyboardAvoidingView, which gets
                          the overlap wrong in an iOS page sheet; the main Add a trip page relies on Screen's automaticallyAdjustKeyboardInsets
                          alone (the extra KeyboardAvoidingView was removed). Screen (+ `useScrollLock()`: sliders call it while dragging so the page holds still, owner Nov 2026), PageTitle, SectionHeader, IconCircle, BackButton, Button (dark/accent/outline, optional icon),
                          Input (optional icon), Field, Chip, Segmented, Card (tone: white/blush/sage/sky), Notice, ErrorNotice
    profile.tsx           Shared by every profile (see (tabs)/profile.tsx): ProfileBar + BarIcon, ProfileTop, FollowRow, ProfileStats,
                          TasteLine, BoardCard (BOARD_TILE), LovedHotelsBoard / LovedHotelsCover, TripsSection (one menu for order + year, the
                          grid), useTripsWindow, TripTile / FriendTripTile, friendTripItem, worldShare
    Text.tsx              All text goes through <Text variant="…"> (fonts + colours). A bigger fontSize without a
                          lineHeight gets lineHeight ≈ 1.28× automatically, so big numbers aren't clipped on iPhone
    AccentTitle.tsx       Heading with one italic word and a terracotta swash ("Where did *you* go?")
    Wordmark.tsx          The app name in spaced serif capitals + terracotta star, and the tagline
    ScoreStamp.tsx        Score in a perforated stamp: olive on sage, the same for every score (stays too)
    Photo.tsx             PhotoFill, Shade, PhotoTile (rounded photo), PhotoStamp (photo in a perforated frame)
    MonthPill.tsx         Tilted outline pill with a trip month ("JUN 2026")
    Avatar.tsx            Face photo or initials. `PersonFace` (overnight audit 2): a real person's face from storage (avatarPath), "?" for
                          a name the database hides ("Someone" / "A member"); used by boards, invites, Notifications, Suggested for you, Went with
    PageSheet.tsx         The one page sheet (heading + one close link + scrolling content) for board sheets, "Add a place" and Report or
                          block: measures the keyboard itself (useKeyboardOverlap) and scrolls a focused box under the heading (useFieldReveal)
    cards.tsx             Row, TrendCard, PlaceCard, TasteCard (kept for when "Made for your taste" returns), BoardTile, PhotoBadge, SavedTripCard
                          (the old FeedCard/TripPostcard were removed in the overnight audit, Nov 2026: the feed uses FeedPost + FlipCard)
    explore.tsx           CollectionTile, ItemCard (things without their own photo are soft sage/blush/sky/champagne cards led by the name, the
                          same tone per name, not blush squares), sorting helpers (used by Explore and collection pages)
    lists.tsx             ListCover (photo collage), PlaceThumb, WishStar, WantToGoButton, photoForItem, placeSlugForItem
    TravelMap.tsx         TravelMapCard (every profile the same, owner 1 Dec 2026: title "Your travel map" / "Priya's travel map" + "11 countries",
                          calm map of the whole world on every profile, key "9 been · 7 want to go", "Open map" → map.tsx; nothing on it = no map), TravelMapLocked
                          ("Priya shares their travel map with followers") and
                          TravelMapFull (map screen: names placed so they don't overlap, filters, pinch zoom, place chips)
    place.tsx             Place page pieces (stay/eat/do cards have a bookmark to save that spot to a board under its place): YourScore ("Your score" with no word after it, owner Nov 2026), PlaceFacts (Best time / Stays as plain text, no boxes; then "Good for" with the place's taste stamps), PlaceMapSection
                          ("On the map", rebuilt 1 Dec 2026: "I can't easily see where the recommended places are"): Stay / Eat / Do as one
                          segmented control (owner, 1 Dec 2026: no "All"; one kind at a time, starting on Stay; a kind with nothing in it isn't
                          offered; the chosen one olive with its icon and count) filters the map and the list and glides the map to fit that
                          kind (same size, no jump); a kind whose places aren't on the map shows "These things to do aren't on the map yet"; the real map (AreaMap, light, ~square on the page) with MapPins; tapping a pin, or a row in the
                          list, picks it in both: the row gets a soft tint of its colour, the map glides to the pin and a small white card sits
                          over the bottom of the map (photo or the kind's icon, kind · Top pick, name, your score stamp, "See the stay →" for
                          stays or "Open in Maps →" (Apple Maps / Google Maps link at its position) for the rest, "Same spot:" others within
                          ~40 m, ×); tap the map to close it. The list: sections (Where to stay, Where to eat, Things to do incl. hidden gems),
                          each best for you first and numbered in that order, so pin 1 is your best stay (top 3 per section + "See all N");
                          each row has its kind badge with the number, "Not on the map" for spots with no position. "Full screen": the same
                          chips, map, card and list in a page sheet, plus "Where are you staying?" (typing only; picks the stay once one name
                          matches, shown as "Your stay") → "Near <stay>": the rest nearest first, "Right nearby · 400 m" (under 1.2 km) /
                          "A short way · 3.1 km" (under 6 km) / "Further out · 24 km", straight-line), old BestTimeChart (removed Nov 2026 for components/BestTime.tsx, below; it was: a cream card with the picked month big in italic + its °C, a crowd pill and "✦ Best month"; a smooth SVG temperature curve with a soft terracotta fill, best months shaded as joined sage bands (`bestRuns`), a dot per month; the chart and months are one area you slide a finger across (or tap) and it follows month by month, using react-native-gesture-handler's v3 hooks (usePanGesture with activeOffsetX/failOffsetY so sideways drags take over and up/down drags still scroll the page, plus useTapGesture, runOnJS; owner Nov 2026: the plain touch version didn't respond on iPhone; the app root is wrapped in GestureHandlerRootView in _layout.tsx), with a dashed guide line, a bigger dot and the °C above it, the top updating live with month, "Average daytime high", crowds and best month; screen readers swipe up/down by month (owner Nov 2026: "I don't want it static"); default the first best month; each month has a crowd bar sage/blush/terracotta; a small key and "Slide to explore ↔"), SaidList, StayRow (`PriceSlider`, owner Nov 2026: no broad buckets: "Up to £X a night", drag or tap from the cheapest stay to the dearest in £10 steps, a clean line with just the handle (no dot per stay, owner 1 Dec 2026), £min and £max+ under it, all the way right = any price, "N of M stays"; shown when prices differ; "No stays that low here" when none fit; each card opens stay/[slug]; Explore also has "Stays under £150 a night" and "Worth the splurge" (£500+) collections, whose stays open stay/[slug] too), StayRow/EatRow cards (SpotCard; owner 1 Dec 2026: every card the same cream `card` with a hairline border, olive icons, no
                          colour per card; the only colour is one small sage tag, "✦ We think you'd like it" or "♥ You loved this"). EatRow:
                          a price filter first (PriceLevels, laid out like the stay slider: "Any price" / "££ and £££" in serif + "3 of 5
                          places", then small chips All / £ / ££ / £££ / ££££ for the levels this place has, pick more than one; hidden with
                          fewer than two levels), then the cards (no photos until friends add their own) in a
                          row that scrolls sideways, with icon, price level, a one-line "✦ We think you'd like it" pill above the name when featured (never beside the stamp, owner Nov 2026), name, why, a one-line friend's pick, score stamp, save bookmark), DoRow, MoreAbout
    BestTime.tsx          "Best time to go" (owner Nov 2026: "understand it within 2 seconds"; chose the cleaner chart from three designs):
                          headline ("Best May, June and September") + one line ("25–26° by day · quietest in June"), the temperature line
                          only (no bands) with each month's dot coloured by its verdict (filled olive Best, sage Good, hollow Not ideal),
                          crowds as 1–3 small dots under each month (terracotta when very busy), a sentence for the picked month, small key.
                          Slide a finger along the chart or months (or tap) and it follows month by month (owner Nov 2026: "interactive like
                          before"): react-native-gesture-handler's usePanGesture (activeOffsetX/failOffsetY, so up/down still scrolls the page) +
                          useTapGesture, a smooth curve, a dashed guide and bigger dot at the picked month; screen readers swipe up/down by month
                          Uses lib/bestTime.ts: one verdict per month (Best; Good = a best month that's very busy; Not ideal),
                          bestSummary(), monthLine(); tests/bestTime.test.mjs
    AreaMap.tsx           The real map of a place (see "Real maps" under Stack): Apple Maps, light mutedStandard, MapPins on top; props in
                          AreaMap.types.ts. AreaMap.web.tsx: plain stand-in with town names, drag and +/−, the same pins and camera
    MapPins.tsx           Shared by both maps: SPOT_KINDS (one olive colour for all; the icon per kind), KindIcon / KindBadge (also the list and chips), Pin, ClusterBubble,
                          names, ShowAllButton and useMapCamera (start framed, re-frame on filter, glide to a picked spot above the card)
    FeedPost.tsx          One post in Home's "Your feed" (see (tabs)/index.tsx); `width` = its column on iPad
    TopPicks.tsx          TopPicksSection (Explore's "Top picks for you" row of photo stamps); picks from lib/topPicks.ts
    HomeSections.tsx      Home's pieces: openExplore, HomeSearchBar, QuickChips, InviteCard, FeaturedCollections, EmptyFeed (the "2026 in postcards" banner and its year page were removed, owner 9 Dec 2026)
    PeopleResults.tsx     "People" at the top of Explore's search results (from 2 letters: people you know at once, then find_people())
    PeopleSearch.tsx      Invite people by typing (owner, 4 Dec 2026; the new board page and a board's Invite sheet): "Type a name or
                          @username", matches under the box with face, name and @username (people you follow each other with first, then
                          people you follow, then followers, then anyone else on the app; lib/inviteSearch.ts, tests/inviteSearch.test.mjs:
                          first and last names, usernames, capitals, accents, one slip), people you know from 1 letter, others from 2
                          (search_people_to_invite); tap → a chip with ×, the box clears; never you or anyone twice, 20 at most; nobody →
                          "No one found" + "Share an invite link". The page keeps the box above the keyboard (Screen revealFields / Sheet)
    TripActions.tsx       Like (heart + count), Comment (sheet: comments, then the box to write in along the bottom (owner's preference, Nov 2026),
                          lifted above the keyboard by useKeyboardOverlap (measures the sheet against the keyboard's top; KeyboardAvoidingView
                          doesn't work in an iOS page sheet)) and Save (a sheet: "Save <place>"
                          → save.tsx, or "Save <who>'s trip" → Saved → Friends' trips; the bookmark fills when the trip is saved) for a
                          friend's trip; on feed cards and the friend's trip page
    CountriesSheet.tsx    "Your world" page sheet from You's Countries / % of the world tiles, redesigned like a travel-journal page (owner Nov 2026:
                          "not generic tiles"): no boxes or emoji clutter. A left-aligned serif headline ("11 countries." + "5.6% of the world." in
                          terracotta italic), one quiet line ("Five continents so far. It started with Milan, in 2023."), a muted sand world map with
                          a terracotta dot per place, a small-caps continent index (tap to jump), then continents under hairlines + small headings
                          (tap to fold) with countries as plain rows (flag, serif name, places, year first visited, "N trips"); tap a country for
                          its trips (place, month, score → the trip). Ends "195 countries in the world. 184 still to go." Empty: "No stamps yet."
                          + empty map + "Add a trip →". Fed by `visitedCountries()` (trips.ts: also `first` month and `tripIds`) and the trips
    TabBar.tsx            Tab definitions + tab button look (used by (tabs)/_layout.tsx). Active tab (owner Nov 2026: "clearly show which tab
                          you're on"): filled icon in `action` green on a soft sageSoft pill, label green + semibold; inactive: outline icons
                          in `tabIdle` taupe, labels `muted`. Switching cross-fades the icons and fades/widens the pill (~0.2 s, Animated,
                          no bounce) and gives a light haptic tap (expo-haptics selectionAsync, not on web). `isFocused` comes from the
                          router, so links, Notifications and back keep it right. Role tab + selected (and aria-selected for web) inside a
                          tablist; the + is a plain button, never active; tabs ≥ 50 points tall
    PlaceMap.tsx          A trip's place on the map in the profile travel map's style (sage land, cream-to-white sea, the terracotta pin):
                          zoomed to the region around a town (~28° across) or to a whole country for a country-only trip; lib/placeMapView.ts
                          (pure; tests/placeMapView.test.mjs; big countries' extents by hand, others from their towns). The trip page's header and
                          every postcard front without a photo (PostcardFront: feed, profile grids, saved trips; it replaced MapBackdrop), and any front whose photo fails to load (owner, 8 Dec 2026: never a plain grey box)
    TasteStamp.tsx        One taste as a postage stamp (profiles' "Your taste" and destination pages): sizes md 58 / sm 52, tilt by position,
                          `matched` = stronger sage, thud then taste/[tag]. Drawings in TasteIcons.tsx (21 stamps incl. Nature leaf, Romance glasses,
                          Adventure balloon)
    Icons.tsx             Line icons (home, compass, plus, heart, person, search, send, sliders, image, lock, back)
    CodeEntry.tsx, DateOfBirth.tsx, AuthFrame.tsx   Join / log-in pieces
    trip/TripForm.tsx     Add/edit a trip (owner Nov 2026: tidy rows you tap into): the place; one card of rows (When, How long (required),
                          Who with), each showing your answer and opening its own page that slides up (SheetRow; picking a chip closes it);
                          "How was it?" on cream (big centred score + slider); "Add more (optional)" rows that open pages with a "Save …"
                          button: photos (up to 6, hold one then drag to reorder; screen readers get Move left/right/Make cover), note,
                          where you stayed (score optional), other places, best restaurants (several, up to 10), top tip (at most 20 words, "12 of 20 words" under the box; typing stops at 20, lib/tipLimit.ts); a "Just me" switch; Save
    trip/PlacePicker.tsx  rankPlaces() (exact, starts-with, word, country; places with a page win ties) and the suggestion list (flag, name, country
                          or "Country"; "Use '…'" for anything not in our list). PlacePicker: one place (boards). StopsPicker (owner Nov 2026): Add a
                          trip's "Where did you go?": each pick becomes a chip (flag, name, country, ×; the first, sage, is the main place) and the box
                          clears for the next stop (up to 10; Return adds the top suggestion). Replaced the "Other places on this trip" sheet;
                          extra stops keep nights they were saved with
    trip/CompanionPicker.tsx "Who did you go with?": cards (🎒 Solo, 💛 Partner, 🥂 Friends, 🏡 Family, 💼 Work; emoji, name, a few words), chosen = sage
                          fill + olive border + ✓, a small spring on press. Solo closes the page; anyone else shows TagFriends: your mutual follows as
                          initials pills to tag (Done). Work isn't offered in setup and gives the matching engine no company signal
    TripPeople.tsx        "Went with": friends tagged on a real trip (trip_people_of), each → user/[id]; on your trip page and a friend's trip page
    trip/StayPicker.tsx   "Where you stayed": opens with "Popular in <area>" for the trip's place (lib/stayGuide via lib/knownStays:
                          Santa Cruz de Tenerife → Tenerife → Bahía del Duque, Abama…), each letter narrows it, matches elsewhere after;
                          tap one to fill the name and kind, or keep typing your own
    trip/NightsPicker.tsx "How long did you stay?": a stepper (big number, − / +, hold to speed up, tap the number to type, 1–365; starts
                          on a week). With exact dates it's worked out from them and rests ("Worked out from your dates")
    trip/WhenPicker.tsx   "When did you go?" (owner Nov 2026: no multiple choice): month and year wheels (scroll or tap; future months greyed
                          and slide back), then "+ Add exact dates (optional)": a Monday-first calendar, tap the day you arrived then the day
                          you left (› into the next month; no days after today), "10–17 Aug 2026 · 7 nights", Remove
    trip/ScorePicker.tsx  "Slide to rate out of 10": 1.0–10.0 in 0.1 steps; accessibilityRole "adjustable"
    trip/TripCard.tsx     One of your trips in You's grid (TripTile: cover photo, else the place's photo, else the travel map; month, place, score)
  constants/theme.ts      Colours, fonts, radius, GUTTER, PHOTO_TEXT_SHADOW (white text on photos) (the only place for raw hex values);
                          MAX_WIDTH 600, WIDE_MAX_WIDTH 1000, appWidth(wide), isWide()
  constants/brand.json    The app name ("COVARA"); brand.ts exports APP_NAME. Sample text writes {app} for it
  lib/
    sample.ts             Sample content from the prototype: hero, rows, places, feed, board, boards, postcards
    photos.ts             Sample photo names → files
    placeMaps.ts          Each sample place's numbered spots (stay / eat / do / hidden gem) with `ll`, where it really is: looked up in
                          OpenStreetMap (scripts/geocode-pins.mjs + scripts/pin-queries.json, run by the GitHub job "Look up map pins",
                          results in scripts/out/; the cloud session can't reach OpenStreetMap) and checked by hand (1 Dec 2026; the prototype's
                          drawn maps and the rough positions taken from them were retired). Spots with no single place (a tea ceremony, a ski
                          day) or no reliable match have no `ll`: listed under the map as "Not on the map", no pin. placeCentres: each place's
                          centre and rough size (the map's view when nothing has a position; the look-up's search area). Add new place pages
                          this way: an entry in sample.ts `places`, placeDetails.ts, and placeMaps.ts (pins with `ll` + a placeCentres entry).
                          The owner's to-do list of places to add is the "Places to add" artifact (https://claude.ai/artifact/VLioSvYUbpoRAjHaoUPvw2)
    currency.ts           Restaurant price levels in the user's currency (owner, 1 Dec 2026): currencySymbolFor(locale) from the phone's
                          region (GB £, US/CA/AU $, eurozone €…, unknown £), priceLevelText(2) → "££"/"$$", PRICE_WORDS for screen
                          readers; tests/currency.test.mjs. Restaurants store `priceLevel` 1–4 in placeDetails.ts, never a symbol
    mapView.ts            A place map's maths (pure; tests/mapView.test.mjs): toScreen, fitRegion, clusterSpots, sameSpot, placeLabels,
                          regionForSpot, movedFrom, kmBetween
    placeDetails.ts       Sample place details from the prototype (stays, food (each with priceLevel 1–4), things to do, best time, tips)
    hotels.ts             Hotel knowledge + hotel taste (pure; tests/hotels.test.mjs): BRANDS (Ikos, Four Seasons, Aman… with a class 1–5
                          and styles), KNOWN unbranded hotels' class/styles (never made-up review scores), hotelInfo(), buildHotelTaste()
                          (from trip stays (rated, or judged from the trip's score and "would stay again"), saved stays, Hotels you love
                          and "Not for me"; each loved hotel keeps how pricey it was for its destination), brand groups (Marriott,
                          Hilton, IHG, Accor, Hyatt, LVMH, Minor). Scoring is in recommend.ts
    recWeights.ts         **Every weight the recommendation engine uses** (`REC`; owner, 4 Dec 2026: "all weights in one place"), the fixed
                          `curve()` (straight to 8.6, then levels off towards 9.9; softens below 5.4) and `orderValue()` (score less up to
                          0.6 for being unsure). Its header explains the model and the score bands. Tune here, then `npm test`
    recFriends.ts         Friends for places, stays, restaurants and things to do (pure): `friendModel()` (each friend's usual score and
                          spread, shrunk towards a neutral 8; trust 0.4–1.8 from taste likeness, agreeing on places you've both been,
                          hotels you both loved, trips together; "your taste is similar" only once measured on 3+ things; new accounts
                          with < 3 ratings count half), `likingOf()` (30% against 8, 70% against their own usual; a score of 8+ never
                          counts against), `friendsPart()` (one vote per friend, no friend more than half the friends' total, each further
                          friend adds less; reasons "Maya and 2 more friends loved it" / "Maya loved it, and your taste is similar" /
                          "Tom gave it 6.0"), `friendLabel()` ("Maya (example)")
    recommend.ts          **Hotel and restaurant scores** (pure; tests/recommend.test.mjs, hotels.test.mjs, recEngine.test.mjs), the same
                          model as places: `curve(start + signed points)`. A stay starts at 6.7–7.8 by class (`stayStart`: class, how
                          pricey for its destination, a brand we know, how it got on our list, OpenStreetMap stars); then your own hotels
                          (same hotel +2.4, same brand anywhere +2.0 "Because you loved Four Seasons Orlando", same group +0.8, a similar
                          hotel up to +1.1 "Similar to Ikos Kissamos", preferred as the reason; ones you didn't enjoy count against), Not
                          for me (−4) and saves, friends (recFriends.ts, `friendsSay`), your kind of trip and the styles you like (merged:
                          the smaller counts a third), the class you go for, price judged per destination (`priceScale()`: a luxury budget
                          stretches 2.5× in the Maldives, "Over your budget for here"), the kinds of stay you rate above your others, and
                          who you travel with ("Not really one for kids"). `Verdict` has `confidence`, `start` and `personal` (you or a
                          friend said something about it). `scoreEat()` the same for restaurants. `withVariety()`: at most two of one chain
                          near the top, and near-ties (0.15) swap for variety, so shown scores still read best first. `WEIGHTS` is kept
                          for older callers
    recData.ts            The data side: typicalPrice(slug), relPriceOf(), stayCandidate(), sampleFriendPicks() (place pages' "X stayed",
                          restaurants' friends, the feed's stays), picksFromTrip() (real friends' trips), eatText()
    notForMe.ts           "Not for me" hotels (stay page link; on the phone per account; forgotten on Delete account)
    hotelPrefs.ts         Hotels you love on the phone (per account), hotelPrefsLine(); forgotten on Delete account
    lovedHotels.ts        Hotels you marked as loved (name, place, slug, custom = added by you), saved to your account (loved_hotels);
                          phone-only ones move up the first time; falls back to the phone if the table isn't there yet
    stayCatalog.ts        More real hotels per place with a rough price, area, styles and class (Crete ~47, incl. Ikos Kissamos, opened
                          30 Apr 2026); GUIDE_AREAS links places to stay-guide areas with other names. Names must be real
    osmHotels.ts          Generated (scripts/fetch-osm-hotels.mjs via the GitHub job "Refresh hotel list", .github/workflows/osm-hotels.yml;
                          the cloud session can't reach OpenStreetMap): up to 120 named hotels/resorts/guesthouses around each place,
                          "name|kind|stars|area". © OpenStreetMap contributors, ODbL: credited in Settings and on those hotels' pages, and the
                          list is shared under the same licence (owner chose OpenStreetMap, Nov 2026). No prices ("Price to check"). They come after
                          the hand-picked stays; capitals tidied, the same hotel under two spellings listed once (sameHotel), and no score
                          unless it's a brand we know (canScoreStay): they show their stars instead ("No score yet" on the hotel's page).
                          Hand-picked stays need a price, class, style or brand too (engine v2, 4 Dec 2026), unless you or a friend has
                          something to say about them (`Verdict.personal`)
    placeStays.ts         staysFor(slug): the page's stays + the catalogue + its stay-guide area's stays + OpenStreetMap's ("Price to check"); findPlaceStay,
                          searchHotels (every stay we know), slugForPlaceName ("Kissamos" → crete)
    stayQuery.ts          Forgiving hotel matching (pure; tests/stayQuery.test.mjs): partial words, one or two slips, sound-alikes, place words
    tripGrid.ts           How a profile's trips are laid out (pure; tests/tripGrid.test.mjs): gridBlocks (big first, staggered fours, pairs, wide
                          odd one out), byYear
    boardShape.ts         Board layouts (pure; tests/boardShape.test.mjs): destinationGroups (each place + its spots), boardDestination,
                          boardCounts ("1 hotel · 2 restaurants" / "3 destinations · 8 spots"), SPOT_SECTIONS, canBeDestination, isSamePlace
    boardSpots.ts         spotOptions(slug, query): a place's hotels, restaurants and things to do for "Add to Crete"
    rankedStays.ts        rankStays(taste, slug): a place's stays as shown: loved first, then by your score (recommend.ts) with variety,
                          stays that can't be scored last; "We think you'd like it" at 8+
    score.ts              formatScore (every score on screen goes through it, never toFixed), clampScore, scoreWord
    names.ts              firstName / isHiddenName ("Haz Smith" → "Haz"; the only copy, tests/names.test.mjs)
    fit.ts                fitWordSize(): a font size that keeps a place name's longest word on one line (Fraunces is wide,
                          wider on iPhone: 0.74 × size per letter), and fitLines(): one line per word and shrink-to-fit on iPhone, so a
                          word never breaks. Use both wherever a place name is in big type (owner Nov 2026: "Singapore" looked funny)
    countryInfo.ts        countryInfo(): flag emoji, tidy name and continent for every WORLD_COUNTRIES name + aliases (UK, United States…)
    trips.ts              Trip types, visitedCountries()/countriesIn() (one source for the count and the list), fetchMyTrips/fetchTrip/saveTrip/deleteTrip/fetchPlaces, photo upload + signed URLs
    boards.ts             Lists: fetchBoards/fetchBoard/createBoard/ensureWishList/updateBoard/deleteBoard,
                          addToBoard/removeFromBoard, findOnBoard, shareBoard (phone share sheet)
    geo.ts                Rough map positions for popular places (country middle as fallback) + toMap()
    worldMap.ts           The world outline for the travel map (from the prototype, 360 × 158)
    useTripPhoto.ts       Hook: a signed URL for one of your photos (trip photos and profile picture)
    knownPlaces.ts        ~525 popular holiday places + countries + WORLD_PLACES: suggestions, countryOf(), plain()
    worldPlaces.ts        Generated: ~10,400 towns/cities with positions (GeoNames, CC BY 4.0; credited in Settings)
    tripQuery.ts          Explore's search (pure, tested in tests/tripQuery.test.mjs): parseTripQuery() reads "beach in February",
                          "romantic weekend", "winter sun", "no flying", "cheap", "under £200 a night", "Greece" into months/warmth/holiday types/who/short/
                          no-fly/budget/maxPrice/place words, plus **topics** (TOPICS: food, golf, museums, sightseeing, history, walking, wine,
                          nightlife, snorkelling, skiing, spa and wellness, shopping; owner Nov 2026) found inside each place's page (`things`: its stays, restaurants,
                          things to do, culture and tips) with the thing's name as the reason ("Musée d'Orsay"), or a tag ("Known for golf":
                          GOLF / WINE sets in explore.ts); other words are looked for on the page too. Tapping a result of a topic search
                          opens the place tailored to it (`/place/<slug>?topic=golf`; owner Nov 2026): a sage "Picked for you · Golf in
                          Mauritius" section (also from a taste page) under the buttons lists what fits (explore.ts `topicPicks()`, same `thingMatches()` as search;
                          stays open stay/[slug] and go first in Where to stay), with × to hide it. Real golf courses, wineries and
                          snorkel spots were added as things to do (tag Golf / Wine / Snorkel, no friend) for the golf, wine and beach places
                          (tests/topicPages.test.mjs); searchPlaces() ranks places (more than half of what was asked; reasons like
                          "27° in February"). explore.ts searchTrips() feeds it the sample places; Explore shows "Best matches" + "Looking for …"
    explore.ts            Explore's collections (worked out from place details: "Sunshine in <month>" from monthly temps,
                          Island escapes, Holiday without flying, Good value…), things gathered from every place, exploreFeed()
                          (the prototype's board first, then every other place, stay, restaurant, thing to do and gem)
    travelPlaces.ts       beenPlaces/wishPlaces (your map's places) + useTravelPlaces() for the map screen; loadUserMap/usePersonMap (someone
                          else's: only if profile_card seeStats; Been from trips you can see, Want to go only if their Want to go board is visible
                          to you). Pure parts in travelMapData.ts (sampleMap, uniquePlaces, countriesOf, compareMaps; tests/travelMap.test.mjs).
                          Pins are only ever town/city/country positions (lib/geo.ts), never an address or where someone is now
    useWantToGo.ts        Hook: is a place on your Want to go list, and toggle() it in one tap
    match.ts              The matching engine (pure, tested in tests/match.test.mjs): profile, fit, % match, score, reasons
    placeFeatures.ts      Places in the engine's terms (holiday types, position, warmth, who it suits, base rating)
                          + the sample friends' ratings
    taste.tsx             TasteProvider/useTaste(): your profile from trips + lists, rebuilt on tasteChanged()
    tasteEvents.ts        tasteChanged()/onTasteChanged(): saveTrip/deleteTrip, list changes and new views call it
    views.ts              Place pages you've looked at: recordPlaceView, fetchPlaceViews, clearPlaceViews, on/off setting
    matchSettings.ts      What scores may use (trips, saves, friends; stored on the phone per account): getMatchSettings/setMatchSetting
    accountStore.ts       Small settings kept on the phone per signed-in account (setup answers, score switches, the views switch, saved
                          friends' trips and likes on example trips); an older
                          one-per-phone value moves to the first account that reads it (overnight audit, Nov 2026)
    samplePeople.ts       Example profiles for the seven sample friends (Harriet added by the owner, Nov 2026; her trips are "said" entries in placeDetails): getPerson, personHref, tripsOf, statsOf, boardsOf (Want to go +
                          a board themed on the holidays they take most), followers worked out from who follows whom
    friendTrips.ts        Sample friends' trips from the Friends feed or the place details naming that friend (getTrip, getFriendTrip,
                          tripId, companionsLabel); who-with and nights are sample values and may be null (not filled in)
    friends.ts            Followers & following: fetchFollows (followers / following / requests / sent), mutuals,
                          follow, unfollow, acceptFollower, removeFollower, inviteFriends
    InviteSheet.tsx       (components) "Who do you want to go with?": pick mutual follows → share_wish_item
    friendsFeed.ts        Real trips from people you follow (Step C): fetchMyPeople (my_people()), fetchFriendsTrips, feedItemFor,
                          useFriendTrip(id) (sample or real), postedAgo
    reactions.ts          Likes, comments and saved friends' trips (useReactions, toggleLike, addComment, toggleSavedTrip, useSavedTrips).
                          Real trips (uuid) use the database (trip_likes, trip_comments, trip_reactions()); sample trips keep yours on the
                          phone on top of sample counts. Saving a friend's trip stays on the phone. Kept per account (accountStore) and
                          reloaded when someone signs in or out
    notifications.ts      Notifications as rows (pure; tests/notifications.test.mjs): groupNotices (newest first, similar ones within a day
                          grouped), whoLine / actionLine / noticeHref, isUnread / isWaiting, ratingNotices (friends' trips to places on your boards)
    notificationsLive.ts  Loads them: my_postcards() (likes, comments, followers), my_board_postcards() (board invites, joins, adds, deleted),
                          friends' trips you can see (90 days) matched to your boards; fetchSeenAt, markNotificationsSeen, useUnreadNotifications /
                          refreshUnread
    share.ts              shareText() (phone share sheet; copies on web) and tripShareText(); boards.ts shareBoard uses it
    knownStays.ts         Stays for suggestions: the stay guide + the sample place details; searchStays(query, tripPlace, limit, tripCountry)
    stayGuide.ts          Hand-picked well-known stays (~1,280 hotels, villas, B&Bs, hostels, lodges) in ~250 holiday areas, each with
                          the towns in it, so a trip's place finds its area. Add areas here; names must be real places
    months.ts             "YYYY-MM" helpers (currentMonth, addMonths, longMonth, monthYear) and days for exact dates (today,
                          nightsBetween, dayRange, daysInMonth, firstWeekday; tests/months.test.mjs)
    config.ts, supabase.ts, auth.tsx, authActions.ts, age.ts   Accounts (see below)
supabase/migrations/      Database setup, as SQL files run in order (applied automatically on merge)
supabase/config.toml      Settings for the Supabase command-line tool (used by the GitHub job)
.github/workflows/supabase-database.yml   On merge to main: applies new database files to Supabase
.github/workflows/website.yml             On merge to main (website/**, brand.json or app.json): builds and publishes the landing page to GitHub Pages
website/                  The landing page (owner, Nov 2026): index.html (writes {{app}} for the capitals wordmark and {{appWord}} ("Cova") for the name in sentences, both filled from brand.json by build.mjs,
                          plus the public Supabase URL/key from src/lib/config.ts), img/ (the owner's own holiday photos, own-*.jpg, resized and re-saved so EXIF/GPS is stripped), favicon.png.
                          join.html → /join/: where board invite links land; it opens the board in Expo Go (see Shared boards).
                          Light only, the app's oat milk + the owner's coastal palette (sage, dusty blue, champagne) + blush score badges.
                          The waitlist form calls join_waitlist(). The Boards section's chips (Want to go, Beach resorts, Winter sun, City breaks)
                          switch the moodboard's photos (a tidy 3 × 3 grid, 2 × 4 on phones). Examples on the page use made-up hotels/restaurants (never invented
                          scores for real businesses) and no photos of recognisable people. `node website/build.mjs` builds _site/
docs/plan.md              Step-by-step plan
```

## Accounts and database

- **Auth:** passwordless, using a **6-digit code by email** (`signInWithOtp`, then `verifyOtp({ email, token, type: 'email' })`). There are no links, because links are awkward in phone apps and email scanners can use them up. Sign-up sends `name` and `date_of_birth` (`YYYY-MM-DD`) as user metadata.
- **Supabase email templates** must show the code (`{{ .Token }}`). The owner sets this up (see `docs/plan.md`, Step 1).
- **Tables:** `profiles` (handle, name, is_public) and `profile_private` (date_of_birth, owner-only, never editable). Row Level Security is on for both.
  - The `handle_new_user` trigger creates the profile and **refuses anyone under 13**.
  - Another trigger refuses `is_public = true` under 18.
- **Trips** (`20261118120000_trips.sql`): `trips` (owner, trip_month = 1st of a month, score 1–10, visibility `friends`/`private`), `trip_stops` (position 0 = main place, then extra stops, optional nights 1–365), `stays` (name, type Hotel/Airbnb/Villa/B&B/Other, score 1–10), `food_picks`, `top_tips`, and `destinations` (shared place names).
  - **Followers can read** (Step C, `20261128120000_followers_see_trips.sql`): accepted followers see trips set to Followers (`visibility = 'friends'`) with their stops, stay, restaurants, tip, place names and photos; changes stay owner-only. See "Followers see trips and boards" below.
  - Save new and edited trips **only through `save_trip(p_trip jsonb)`**: one transaction, runs with the caller's permissions, and replaces the details on edit. The app calls it with `supabase.rpc('save_trip', { p_trip })`.
  - Places are added via the `destination_id_for()` helper (it tidies spaces and treats case as the same place). People only see the starting list plus places they've used, so private names like "Grandma's house" never leak.
  - A trigger refuses future months.
  - **Trip details** (`20261120120000_trip_details.sql`):
    - `trips.score` and `stays.score` are `numeric(3,1)`, 1.0–10.0. PostgREST may return them as strings, so the app wraps them in `Number()`.
    - `trips.companions` ("who you went with": `solo`/`partner`/`friends`/`family`) and `trips.note` (up to 500 characters). `created_at` is shown as "Added …".
  - **Photos and profile picture** (`20261121120000_photos_and_avatar.sql`): `trips.photo_paths text[]` (up to 6, the first is the cover; every path must be in the owner's folder via `paths_in_own_folder()`), replacing the earlier single `photo_path`. `profiles.avatar_path` (in the owner's folder; only that column is newly editable).
  - **Photo storage:** a private Storage bucket `trip-photos` (JPEG only, 5 MB max) holds trip photos and profile pictures (`avatar-…jpg`). Each person's files live at `<user id>/<name>.jpg`, and storage policies allow only their own folder. `uploadTripPhoto()` shrinks the photo to 1600px and re-encodes it with expo-image-manipulator, which drops EXIF/GPS (privacy default), before uploading. Photos are shown through 1-hour signed URLs (`tripPhotoUrl`, `useTripPhoto`). Profile pictures are 800px. Replacing, removing or deleting deletes the old files.
- **Lists** (`20261122120000_boards.sql`): `boards` (owner_id, name 1–60, kind `wish` = the one "Want to go" list per person or `list`, visibility `friends`/`private`, updated_at kept fresh by triggers) and `board_items` (board_id, owner_id, optional `place_slug` for sample place pages, name, country; the same place can't be on a list twice, ignoring case and spaces). Owner-only RLS (friends read "friends" lists in Step C). Only name and visibility can be updated. Limits: 50 lists each, 300 places a list. The app makes the Want to go list the first time it's needed (`ensureWishList`). **Share** uses React Native's `Share` (text list), not a link.
- **Places and countries:** `src/lib/knownPlaces.ts` lists about 525 popular holiday places with countries, plus every country and ~10,400 towns and cities from `worldPlaces.ts` (generated from GeoNames via the `all-the-cities` package: cities over 100k, towns over 15k in Europe/the Mediterranean, capitals; CC BY 4.0, credited in Settings). Suggestions (`PlacePicker`) ignore accents and rank exact name, then starts-with, then word matches. `countryOf()` fills in the country for trips saved without one. Map positions: `geo.ts` (hand-picked places, then GeoNames towns, then the country's middle or capital).
- **Best restaurants** (`20261127120000_restaurants.sql`): a trip has up to 10 restaurants, in order, as `food_picks` rows with a `position`. `save_trip` takes `restaurants: string[]` (and still accepts the older single `meal` when `restaurants` isn't sent). The app's `Trip.restaurants` replaces `meal`. The same file makes `stays.score` optional (null = not rated).
- **Exact dates** (`20261204120000_trip_dates.sql`, owner Nov 2026; tested on local Postgres incl. refusals): `trips.start_date` / `end_date`, both or neither (older trips and month-only trips have none). Check `trips_dates_valid`: end after start, ≤ 365 nights, start's month = `trip_month`; the `enforce_trip_month` trigger also refuses an end date after today (rule 6). `save_trip` takes `start_date`/`end_date` and then sets the month and the main stop's nights from them. The app (`Trip.dates`) sends them only when set, and shows them on the trip page ("10–17" / "Aug 2026") and in the share text. Old trips needed no conversion: the old chips only ever saved a month and a number of nights.
- **Work and tagged friends** (`20261205120000_work_and_trip_people.sql`, owner Nov 2026; tested on local Postgres incl. refusals): `trips.companions` also allows `work`. `trip_people` (trip_id, user_id): friends tagged on a trip, set only through `save_trip`'s `with_people` (user ids; left out = tags unchanged) via `set_trip_people()`, which keeps only people you follow who follow you back, never blocked either way or yourself, at most 20 (so no stranger or unknown under-18 can be tagged, rule 3). The owner reads the rows; a tagged person reads their own only if they can see the trip; either can delete (untag). Names via `trip_people_of(trip)`: only for someone who can see the trip, and only people they know (or on their own trip). App: `TripInput.withPeople`, `fetchTripPeople()` (trips.ts).
- **How long you stayed** (`20261123120000_trip_nights.sql`): the main place (`trip_stops.position = 0`) must have nights (check constraint `main_stop_has_nights`, `NOT VALID` so older trips without nights still load; editing one asks for nights).
- **Changing the database:** add a new file in `supabase/migrations/` named `YYYYMMDDHHMMSS_what_it_does.sql` (never edit one that's already been applied). **Database updates are automatic:** when a merge to `main` touches `supabase/migrations/`, the GitHub Actions job `.github/workflows/supabase-database.yml` runs `supabase db push`, which applies new files in order, each once (tracked by Supabase's migration history). The owner no longer pastes SQL.
  - The job needs GitHub secrets `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD`. The project id is in the workflow file. It can be started by hand from GitHub → Actions → "Update Supabase database" → Run workflow.
  - The first three migrations were pasted by hand, and the job marks them as applied (`supabase migration repair`) before pushing. `20261121120000_photos_and_avatar.sql` is written to be safe to run twice, in case it was pasted too.
  - **Order matters:** merge the pull request (database update) *before* publishing an app update that needs it, or the app will show "The latest database update hasn't been run". After merging, check the job went green (GitHub MCP `actions_list` / `get_job_logs`) before publishing.
  - Write migrations so they're safe if partly applied where reasonable (`if not exists`, `create or replace`).
  - Before merging, test every migration on a local Postgres with stand-ins for `auth.users`, `auth.uid()`, the `anon`/`authenticated` roles and (when needed) `storage.buckets`/`storage.objects`/`storage.foldername`, covering every rule, including the "should fail" cases.
- **Matching (your score out of 10)** — `src/lib/match.ts`, wired up in `taste.tsx`. **The app shows only scores out of 10, never a % match** (owner's decision, Nov 2026: one number is clearer). Fit and "match" still exist inside the engine for ordering.
  - **Engine v2** (owner, 4 Dec 2026: "rethink our recommendation algorithm from the ground up"; audit, design and before/after in the artifact https://claude.ai/artifact/EwVZ3DMgVg1pyo7FK7uSX1). One model for places, stays, restaurants and things to do: **score = curve(start + the signed points from each piece of evidence)**, all weights in `src/lib/recWeights.ts`. Start = how good it is before anything about you (a place: `placeStart()`, everyone's rating 8.6 → 7.2, 0.8 a point, 6.2–8.2, so an 8.5 holiday reads "good", not "you'll love it"). The curve is fixed (never "top 5% get 9.5"): 9+ ≈ 1 place in 20 for someone with a clear taste, none for someone new. Every part is shown with its points in "How we worked this out" (place pages and stay pages).
  - **Two halves of taste, equal say:** *enjoyed* (your trips: 10 → +1, 6.5 → 0, 3.5 → −1; halves every 3 years; longer stays count a bit more; "would go back" +0.1 / no −0.15) and *want next* (Want to go = 1.0 and other lists = 0.7, fading by half a year but never below 60%; list names like "Ski trips" via `tagsForListName`; place pages you look at, up to 0.5 each, halving every 45 days, 0.3× for places you've saved or been). So a long trip history can't drown out what someone's saving now.
  - **Fit (0–1)** from five parts: kind of holiday (holiday-type overlap, minus dislikes; 0 overlap really is 0) 50%, near places (falloff 1,200 km) 13%, warmth 12% (left out for ski places), company 12%, price 13% (your usual price from places you loved and saved; pricier counts against quickly, cheaper only gently). Near counts up to 4× for people whose trips are mostly 3 nights or fewer (`profile.shortTrips`). **Two interests, not an average:** each part blends the two halves (`nextShare`) and then half of that is the better of the two (`EITHER`), so a city lover who saves islands sees both. **Gates:** raw fit can't exceed kind + 0.15, is cut by up to a quarter for a price far from yours, and for weekenders can't exceed near + 0.2. **Rare holiday types count more** (`tagRarity()`). Pulled towards neutral by confidence (`1 − e^(−evidence/1.5)`).
  - **Richer place features** (placeFeatures.ts `featuresForSlug`): the page's kicker words, its things to do, the destination stamps, `KNOWN_TAGS` at 0.7, derived tags (`deriveTags`: **tropical**, **luxury**), `bestMonths`, and `priceFrom` (geometric mean of the cheapest and middle stay). Positions come from geo.ts; every place page has its own (tests/recEngine.test.mjs), since distance, weather and "Like X" depend on it (Hamilton Island sat in Australia's middle until 4 Dec 2026).
  - **A place's points** (`scorePlace`): your kind of holiday (fit: up to +2.0, down to −3.5), a poor fit makes everyone's rating say less (start slides towards 7) and friends' raves too (down to a quarter), like a place you loved (+0.5) or didn't (−0.8), pages you keep looking at, your lists, friends (recFriends.ts), where you live ("Easy from London" / "A long way from London", much more for weekenders; Settings → Trips near you), at its best in the months you usually travel (3+ trips). Company is a reason only. `confidence` comes back with every result.
  - **Example friends** count only until you follow someone real (taste.tsx `loadSignals`: `fetchFollows().following`), and every reason naming one says "Maya (example)". Real friends count only through trips you're allowed to see.
  - **Order** = `rankValue(r)` = `orderValue(raw, confidence)`: the score you see, less up to 0.6 for being unsure. Home's top picks use `diversify()` (each pick loses up to 0.3 for being very like one already picked, via `likeness`; at most 2 from one country and 3 of one main kind, `mainKind()`), then show highest score first.
  - Tests: `tests/recEngine.test.mjs` (spread: range 4+ and no score shared by more than 8% of places at 7+; 9+ rare and never for someone new; order follows the score; example labels; friends can't lift the wrong kind of trip; hotels with no data wait), using the five test users in `tests/recUsers.mjs`. `tests/personas.test.mjs` (beach/ski/city lovers, a skier sees tropical islands below 7.5, someone new sees `placeStart(rating)` in rating order, a city lover saving islands sees both, luxury vs budget picks differ 1.6×+ and Bora Bora suits the luxury traveller 1+ more, weekenders, Victoria Falls lifts Tanzania, friends with your taste count more and a new friend's 6.0 drops a place 0.4+). The owner's six cases: tests/recommend.test.mjs (Four Seasons Orlando → Four Seasons Maldives in the top 3, boutique, family, budget, a friend with your taste, someone brand new).
  - **Place-page stays and restaurants** are scored by `lib/recommend.ts` (see the folder map; `taste.stayVerdict()` / `taste.eatVerdict()`, built from `taste.rec`, which includes real friends' trips when friends are switched on). The stay page shows the parts under "How we worked this out". **Things to do and "Made for your taste" items** use `itemScore` (via `tasteItemInfo`), the same model: start 7.0 (a little more for a well-rated place or a hidden gem), how much that kind of thing stands out among your interests (+1.0 / −0.5), and friends (recFriends.ts; a recommendation without a score counts as a gentle rave). Their line says why ("Maya gave it 9.3", "Recommended by Tom", "New to your friends"). "Picked for you" is ordered by the score shown.
  - **Reasons:** "Like X" only for a realistic comparison (`likeness()` in match.ts, owner Nov 2026: "Tenerife is not like the Maldives"): same kind of holiday, and places over 3,500 km apart only when very alike in kind, price and weather, never cities, and both tropical or both not. "Like Venice, which you gave 9.0", "Like La Digue on your Want to go list", "You've looked at it 4 times", "Maya gave it 9.1", company.
  - Every card reads scores through `useTaste()`, so Home, Explore, place pages (score card + "How we worked this out", stays/eats % match), lists and "Your taste" update after a trip, a save, or leaving a place page.
  - The React Compiler memoises values inside components, so per-profile caches live outside them (`resultsByProfile` WeakMap in taste.tsx). Don't create caches with `new Map()` inside a component.
  - `npm test` runs the engine's tests (Node's built-in runner, `--experimental-strip-types`, with `tests/register.mjs` + `hooks.mjs` so tests can load the real sample places). `tests/personas.test.mjs` checks a beach lover gets beaches/islands in their top 8, a skier ski resorts in their top 6, a city lover only cities in their top 8 and Paris in the top 15. Keep these passing when tuning.
- **What scores use** (owner, Nov 2026): Settings → Your scores has a switch each for trips, saved places, friends' scores and the places you look at. `taste.tsx` leaves switched-off signals out; with friends off, no friend ratings, friend reasons or friend-based item scores are used (items say "Judged on your taste"), and `tasteNote` drops "plus your friends' ratings".
- **Friends** (`20261125120000_friends.sql`, now replaced by follows below): `friendships` (requester_id, addressee_id, status `pending`/`accepted`, one row per pair either way round). People can read and delete their own rows directly (cancel, decline, unfriend); sending and accepting only via `send_friend_request(p_user)` (accepts theirs if they'd already asked; refuses yourself, unknown people and under-18s; at most 200 pending) and `accept_friend_request(p_friendship)` (addressee only). `search_people(p_query)` (2+ characters, name contains or handle starts with, leaves out you and under-18s who aren't already your friends, says friends/sent/received/none) and `my_friendships()` return names and handles (security definer; `profiles` itself stays owner-only). Helpers `is_adult()` and `are_friends()` aren't callable by users. Profile pictures aren't shown to others yet (storage is owner-only), so people show initials. Next: friends see each other's "Friends" trips and lists, and the Friends feed shows them.
- **Followers, spots on boards, shared Want to go** (`20261126120000_follows_boards_sharing.sql`, owner Nov 2026):
  - `follows` (follower_id, followee_id, status pending/accepted; existing friendships were copied in: friends follow each other). Read/delete your own rows (unfollow, cancel, decline, remove follower); follow only via `follow_user(p_user)` (public account → accepted, otherwise pending; refuses yourself, unknown people, and under-18s who don't already follow you; at most 300 pending) and accept via `accept_follower(p_user)`. `search_people_follows(q)` (status following/requested/none + follows_you; under-18s only if a follow exists either way) and `my_follows()`. The old friendships table and functions are left in place, unused.
  - `board_items.kind` (place default, or stay/eat/do/gem) with `parent_name`/`parent_slug` (the place a spot is in); `boards.cover` (an app photo name; updatable with name and visibility). Taste and the travel map only use `kind = 'place'` (`placesOn`).
  - `board_items.share_id`: `share_wish_item(p_item, p_users[])` (your Want to go item; only people you follow who follow you back; up to 20) adds a copy to each person's Want to go with the same share_id; `my_shared_wishes()` gives the other names ("With Maya"). Removing yours leaves theirs.
- **Followers see trips and boards** (Step C, `20261128120000_followers_see_trips.sql`, owner Nov 2026): read-only SELECT policies so accepted followers see your Followers trips (+ trip_stops, stays, food_picks, top_tips, the destinations on them) and Followers boards (+ items), via security-definer helpers `i_follow()`, `can_see_trip()`, `can_see_board()`. Storage: `can_see_photo()` lets them open photos on those trips and the profile picture of anyone they follow or who follows them (accepted). `my_people()` gives names, handles and avatar paths of accepted follows either way. **Because of this, "my" queries must filter by owner**: `fetchMyTrips`, `fetchBoards` and `ensureWishList` use `.eq('owner_id', myUserId())` (lib/supabase.ts). `lib/friendsFeed.ts` loads followed people's trips for Home (newest first; the sample feed shows until there are any) and `useFriendTrip(id)` loads one (sample id or a real trip's uuid) for Saved. Likes and comments on real trips are in the database (Step H, below).
- **Likes, comments and Postcards** (Step H, `20261130120000_likes_comments_postcards.sql`, owner Nov 2026): `trip_likes` (trip_id + user_id) and `trip_comments` (1–500 characters, at most 60 an hour each). You can like or comment only on trips you can see (`can_see_trip`); you delete your own, and a trip's owner can delete comments on it. `trip_reactions(trip)` gives likes and comments with names only for people you know (`i_know`: you, accepted follows either way) or the trip's owner, else "Someone" (so under-18s never show to strangers, rule 3). `trip_like_counts(trips[])` for counts. `my_postcards()`: likes and comments on your trips by others, follow requests and new followers (90 days, 100 max). `postcards_seen` + `mark_postcards_seen()` for the unread count. Tested on local Postgres including the refusals.
- **Would you go back?** (`20261201120000_would_go_back.sql`, owner Nov 2026): `trips.would_return` and `stays.would_return` (boolean, null = not answered). `save_trip` takes `would_return` and `stay.would_return`; older app versions leave them null. Add a trip asks "Would you go back?" (Yes/No chips under the score, tap again to clear) and "Would you stay here again?" in Where you stayed. Shown on your trip (summary line, stay), a friend's trip ("Go back?" fact, "would stay again"), the share text, and place pages ("↺ 3 of 4 friends would go back", `wouldGoBack()` in friendTrips.ts; sample friends: yes from 8.5, no under 7, else not answered).
- **Safety basics** (Step J, `20261202120000_safety_block_report_delete.sql`, owner Nov 2026; tested on local Postgres incl. refusals):
  - `blocks` (blocker_id, blocked_id): `block_user(p_user)` records it and removes follows both ways; read/delete (unblock) your own rows; `my_blocks()` for Settings. `blocked_between()` (not callable) stops following either way (`follow_user` replaced) and hides people from `search_people_follows` (replaced); `my_postcards` (replaced) leaves out people you've blocked.
  - `reports` (reporter, target user/trip/comment, reason spam/abuse/inappropriate/underage/other, details ≤500, a server-side `snapshot` of the words, status new/reviewed/actioned): only via `report_content(p_user, p_trip, p_comment, p_reason, p_details)` (only things you can see; not yourself; 20 an hour). Nobody reads reports through the app: the owner reads them in the Supabase dashboard → Table Editor → reports.
  - `delete_my_account()`: deletes your trips, place names only you used, then your login (everything else cascades); reports you made stay without your name. The app first deletes your files from storage (lib/safety.ts `deleteMyAccount`), then signs you out.
  - App: `components/SafetySheet.tsx` ("Report or block": reason chips, optional words, Send report; Block <name> asks once more) from People (••• on each person), a friend's real trip ("Report this trip or block <who>") and others' real comments ("Report"); Settings has Blocked people (Unblock), Privacy policy, Delete account (asks once more); `app/privacy.tsx` is a plain-English draft policy, readable signed out and linked from Join ("By joining you agree…"). It still needs a legal check and a contact email before launch.
- **Public profiles** (`20261203120000_public_profiles.sql`, owner Nov 2026; tested on local Postgres incl. refusals): private is the default; public is the person's choice, 18+ only (the existing is_public trigger, rule 3). `profiles.share_trips` / `share_boards` / `share_stats` ('everyone' | 'followers', default everyone) say who sees each part of a public profile. `shares_with_everyone(owner, what)` (public + adult + 'everyone' + no block either way) is added to `can_see_trip`, `can_see_board` and `can_see_photo` (a public adult's profile picture too) and to new policies on trips and boards, so details, place names and photos follow automatically; "Just me" trips are never shown. `profile_card(user)` gives name, handle, picture, public?, follower counts, follow status both ways, what you may see, and (if stats are visible) shared trip and country counts; nothing for a block either way or an under-18 you don't know. App: Settings → Privacy (Public profile switch for over-18s; Everyone / Followers only for trips, boards, stats and travel map; lib/profiles.ts `updatePrivacy`), `app/user/[id].tsx`.
- **Choose your handle** (`20261208120000_choose_handle.sql`, owner Nov 2026; tested on local Postgres incl. refusals): handles are made
  at sign-up (name + four digits) and the column still can't be written directly. `set_handle(p_handle)` (security definer, own profile
  only) tidies it (lowercase, no "@" or spaces around it), keeps the table's rule (`^[a-z0-9_]{3,30}$`), refuses a few reserved words
  (admin, support, cova, covara… ; covara/covaraapp/covara_app added in `20261210120000_reserve_covara_handle.sql`, 3 Dec 2026), someone else's handle, and more than 5 changes in 30 days (counted in `handle_changes`, which nobody reads
  through the app). Errors start HANDLE_INVALID / HANDLE_RESERVED / HANDLE_TAKEN / HANDLE_LIMIT, which the app turns into plain words.
  Names are saved directly (the `name` column was always editable).
- **Popular on COVA** (`20261209120000_suggested_people.sql`, owner 1 Dec 2026; tested on local Postgres incl. refusals): `suggested_people(p_limit)` (security definer, signed in only) gives public adults (rule 3: under-18s are never suggested), most followed first, never you, anyone you follow or asked to follow, or anyone blocked either way; with name, handle, avatar path, accepted followers, and only if they share trips with everyone, their shared trip count and main places (30 at most; "Just me" trips never). The app ranks them (lib/suggest.ts).
- **Trending** (`20261211120000_trending.sql`, owner 3 Dec 2026; tested on local Postgres incl. refusals): `trending_counts()` (security definer, signed in only) returns per place how many different people posted a shared trip there (starting-list place names only, never "Just me" or private names), added it to Want to go or another board, or viewed its page, in the last 30 days and the 30 before; places with fewer than 3 people are left out; plus `active_people`. Worked out once a day into `trending_daily` (nobody reads it directly; 60 days kept), also returning the day 7 days ago for the ↑ arrows. The app ranks (lib/trending.ts).
- **Find friends search** (`20261215120000_find_friends_search.sql`, owner 5 Dec 2026; tested on local Postgres incl. refusals and
  with 20,000 extra people, 27–110 ms): `find_people(q)` (signed in only) matches first, last and full names and @usernames from the
  first letter, capitals and accents ignored; from 3 letters slips are forgiven (a missing/extra letter via pg_trgm word similarity,
  "hariet"; two letters swapped, "jhon"; from 4 letters one wrong letter, two from 7, via fuzzystrmatch, only when few people match as
  typed). Order: whole name/username or a whole first/last name, then starts with it, then the rest; within each, follow each other >
  you follow > follows you > friends in common > spelling. Returns follow status, follows_you, mutuals and one of them for "Followed by
  Harriet" (blocked people never named). Never you or anyone blocked either way; under-18s only with a follow either way (rule 3);
  private accounts can be found (name and handle only; their content stays behind profile_card); pictures only for people you know or
  public profiles. Speed: `profiles.name_plain` (stored, generated from plain_name(name)) with GIN trigram indexes on it and handle;
  pg_trgm and fuzzystrmatch live in schema `extensions`. `plain_name()` is now executable by `authenticated`, as the generated column
  runs it whenever someone renames themselves. The app falls back to search_people_follows before the update.
- **Waitlist** (`20261129120000_waitlist.sql`): `waitlist` (email, unique ignoring case/spaces; source; created_at). RLS on with no grants or policies, so nobody can read or write it directly; signed-out visitors and users add an email only via `join_waitlist(p_email, p_source)` (security definer, checks the email, ignores repeats, at most 30 new sign-ups a minute). The owner reads it in the Supabase dashboard → Table Editor → waitlist.
- **Loved hotels** (`20261206120000_loved_hotels.sql`, owner Nov 2026; tested on local Postgres incl. refusals): `loved_hotels` (owner_id,
  name 1–120, place_name, country, place_slug, custom, review_status, created_at), once per person per hotel and place (ignoring case/spaces),
  200 each. Owner-only RLS: read, add (only name/place/country/slug/custom), delete; no edits. A trigger tidies names and sets `review_status`
  'new' for hotels people add themselves (custom), null otherwise; people can't set it. **The owner reviews added hotels** in the Supabase
  dashboard → Table Editor → loved_hotels (filter custom = true), sets 'added' once it's in stayCatalog/stayGuide or 'not_added'.
- **Board types** (`20261207120000_board_layouts.sql`, owner Nov 2026; tested on local Postgres incl. refusals): `boards.layout`
  'destination' | 'collection' (default collection; Want to go always collection; updatable with name/visibility/cover). A destination
  board's place is its place item, or the place its spots are in. Existing boards were sorted once: everything in one place → destination
  (and its old chosen cover cleared so the destination's photo shows), two or more places or empty → collection; boards' order kept.
  save.tsx: saving something from another place to a one-place board makes it a collection (keeping its place as a section).
- **Shared boards** (`20261212120000_shared_boards.sql`, owner 4 Dec 2026; tested on local Postgres incl. refusals, with 1, 2 and 21 people):
  - `board_members` (board_id, user_id, role editor/viewer, status invited/member, invited_by, via_code, joined_at). Read your own rows and
    your boards' rows; changes only via functions: `invite_to_board(board, users[], role)` (owner only; people you know, follow either way
    accepted; never Want to go; 20 people a board), `respond_board_invite(board, accept)` (decline deletes), `leave_board`,
    `remove_board_member`, `set_board_member_role` (owner only).
  - **Invite by name** (`20261214120000_invite_by_name.sql`, owner 4 Dec 2026; tested on local Postgres incl. refusals):
    `search_people_to_invite(q)` (signed in): people you know from 1 letter (start of a name, a word in it or a handle), anyone
    else from 2 letters (inside the name or handle too), accents and capitals ignored, never you or anyone blocked either way;
    people you don't know only if **both** of you are adults (rule 3); their picture only if you know them or they're public.
    `invite_to_board` now also lets an adult invite another adult they don't know yet, at most 50 such invites a day; an
    under-18 still only invites people they know.
  - Join codes: `board_invites` (one 8-character code a board, letters and numbers without 0/O/1/I/L; nobody reads the table directly, so
    followers who can see a board can't see its code). `board_invite_code(board, 'get'|'new'|'off')` (owner); `join_board_with_code(code)`
    joins as an editor and returns the board id, or **null for a wrong code** (not an error, so the try is kept: 10 wrong a hour, in
    `board_code_tries`). Rule 3: if either the joiner or the owner is under 18, they must already follow each other one way or the other.
    **Invite links** (owner, 4 Dec 2026: the "Join a board with a code" box on Saved was removed): the code is never shown or typed. The
    invite sheet shares `https://lizandhaz.github.io/travelapp-/join/?c=CODE` (lib/boardPeople.ts `inviteLink`); that page
    (website/join.html) sends the phone on to Expo Go at `exp://u.expo.dev/<projectId>/--/join/CODE?runtime-version=…&channel-name=preview`
    (build.mjs fills these in from app.json), which opens app/join/[code].tsx. **Once there's a store build, join.html must point at
    the app's own link instead.** Changing app.json's version changes the link too (the website rebuilds when app.json changes).
  - `board_items.added_by` (set by a trigger to whoever added it; `owner_id` is now always the **board's owner**, so taste, the map,
    trending and account deletion work as before, and an editor deleting their account leaves their places), `note` / `note_by` (≤ 280,
    only via `set_board_item_note`, editors and the owner). `board_item_votes` (hearts; members and the owner; the trigger fills board_id).
  - `board_role()` / `is_board_member()` / `can_edit_board()`; `can_see_board` adds members; policies let editors insert and delete items
    and members read the board. Only the owner updates or deletes the board (the old owner-only policies). A board set to "Just me" is seen
    only by its owner and members.
  - `board_people(board)` (members only): owner, members, open invites (owner only) and people who left but added, noted or hearted
    something ('former', so "Added by" keeps a name). Names via `board_name_for()`: "Someone" across a block, **"A member" for an under-18
    you don't know** (rule 3; no handle or picture either). `my_board_memberships()` (Saved) and `my_board_postcards()` (invites, joins,
    grouped adds, deleted boards; alongside my_postcards). `can_see_photo` adds the faces of people you share a board with.
  - Deleting a board writes a `board_notices` row for each member (a Postcard); blocking someone takes them off your boards and you off
    theirs. Rule 6: shared boards are lists of places, hotels and restaurants with hearts and notes; no dates, itineraries or bookings.
  - App: lib/boardSharing.ts (calls; reads quietly return nothing before the database update), lib/boardInviteLink.ts (an invite opened while signed out), lib/boardPeople.ts (pure:
    labels, faces, "Added by", most loved, codes, invite text; tests/boardPeople.test.mjs). boards.ts asks for the new columns and falls
    back to the old ones if they're missing; `addToBoard` returns 'already' for a duplicate (the board page says "already on this board").
- **Place views** (`20261124120000_place_views.sql`): `place_views` (owner_id + place_slug, views, seconds, first/last viewed). Owner-only: select and delete directly; recording only via `record_place_view(slug, name, country, seconds)` (security definer, own row only, at most 600 s a visit). The place page records a visit when you leave it (3 s minimum, `lib/views.ts`). Settings → Your matches: "Use the places I look at" (stored on the phone; off = nothing recorded or used) and "Clear the places I've looked at". Mention viewing history in the privacy policy (plan Step J).
- **Testing without Supabase access:** run `npx expo start --web`, and in Playwright use `page.route('https://<project>.supabase.co/**', …)` to stand in for `/auth/v1/otp`, `/auth/v1/verify` and `/rest/v1/...`. This exercises the real supabase-js code.

## Brand rules

The look follows the owner's prototype: **clean, warm and photo-led**. A white background (owner, Nov 2026; was oat milk), off-white cream rounded cards with thin borders, olive and terracotta pill buttons, big serif headings with one italic accent word, and photos framed like postage stamps. No airmail stripes or round postmarks any more.

### Colours (`src/constants/theme.ts` → `colors.*`)

From the owner's palette (Nov 2026; toned down slightly later that month: accents 20% less saturated, soft fills 35% nearer the background): Oat Milk, Blush Petal, Terracotta Clay, Sage Whisper, Misty Sky, Olive Grove. The palette has no dark colour, so text and dark buttons use a deep olive charcoal.

| Token | Hex | Use |
|---|---|---|
| `bg` | `#ffffff` | Page background: white (owner, Nov 2026; was Oat Milk `#f2ede2`) |
| `card` | `#faf5eb` | Every box on the white page: cards, inputs, stamp frames, outline buttons, chips (off-white cream, owner Nov 2026) |
| `line` | `#e2dacb` | Borders, dividers |
| `sand` | `#e6dccb` | Quiet fills, photo placeholders |
| `mapLand` | `#b9c3ad` | Dotted land on the travel map (light sage) |
| `ink` | `#353b2c` | Main text (deep olive charcoal) |
| `muted` | `#646858` | Secondary text, labels |
| `tabIdle` | `#9a9686` | Inactive tab-bar icons only (soft taupe; their labels stay `muted`) |
| `stamp` | `#e2bdb7` | The + sign, gem tags (Blush Petal) |
| `stampPaper` / `stampInk` | `#dfe3d4` / `#4f5741` | Score stamps: soft sage paper with a white dotted inner line, deep olive number (owner Nov 2026: not pink) |
| `sage` | `#a7b39e` | Soft tags (stay type) (Sage Whisper) |
| `sky` | `#bac6d3` | Quieter months in the best-time chart (Misty Sky) |
| `accent` | `#ba7e66` | Terracotta Clay: swash under accent words, star, slider fill, large text only |
| `accentDeep` | `#9e624a` | Small deep-terracotta touches: hearts (likes), avatar shades, "Want to go" in setup (white text passes contrast) |
| `action` | `#636b51` | **Olive, for every filled control** (owner, Nov 2026: "not sure I love the orange boxes"; picked olive from four mocks): the raised + in the tab bar and the active tab, selected chips, segmented switches, filled buttons ("I've been", "Save trip", Follow), Trending rank badges, switches |
| `accentText` | `#905640` | Small terracotta text: links, taglines, kickers |
| `olive` | `#636b51` | Olive Grove, a shade deeper so small text passes: stay pins, Want to go / saved |
| `blushSoft` / `sageSoft` / `skySoft` | `#f5e5de` / `#e8eadd` / `#e7eaeb` | Soft fills for cards and bands (`<Card tone="blush">`, `toneFill()`) |
| `cream` | `#faf5eb` (same as `card`) | `<Card tone="cream">` (keeps its thin border): place pages' Your score, Add a trip's "How was it?", You's Trips tile, Saved's Want to go card, follow requests (owner Nov 2026: cream, not pink) |
| `champagneSoft` | `#f3ecde` | Fourth soft card colour (place pages' hotel/restaurant cards) |
| `skyDeep` | `#5b7389` | Misty sky deep enough for white initials (avatars) |
| `gold` | `#b9975b` | Hidden-gem pins on place maps |
| `onDark` | `#faf7f0` | Text on photos and dark buttons |

Trips without photos use soft blush (`blushSoft`) with dark text (saved-trip tiles, a friend's trip page; feed posts are a cream mini postcard); never the olive-to-terracotta gradient (owner disliked it). **Use plenty of colour** (owner, Nov 2026: "not enough colour"): selected chips, segmented switches, filled buttons and the tab bar's + and active tab are olive (`action`; owner moved them off terracotta, Nov 2026), and terracotta stays for small accents (swash, star, links, hearts, the Postcards count); friends' feed cards are white with the stay on a sage strip; Trending rank badges (`PhotoBadge accent`) are olive and the line under trend cards terracotta; You's stats are one light line with thin dividers, no boxes (owner Nov 2026: the three coloured tiles looked generic): Trips, Countries, % "Of the world" = countries / 195; no average score; avatars without a photo use olive/terracotta/sky; place score card cream (not pink, owner Nov 2026), place facts sky/blush; Saved's Want to go card cream. The owner tried and didn't want fully tinted feed cards or a band behind Explore's Trending (too much), nor all-plain (too little): keep this middle ground. Collection tiles show no count.

**Example content is labelled** (owner, Nov 2026): sample friends' feed posts and their hotel stays carry an EXAMPLE tag (`ExampleTag` in ui.tsx), sample profiles say "Example profile" (place pages' "Example page…" note was removed, owner 3 Dec 2026). Home with no friends shows a "Your friends' trips show here" card (Find friends) above "Meanwhile, some example trips". Until we know your taste, place pages say "Traveller score · Popular with travellers" and Home says "Popular picks" instead of "Top picks for you".

`accent` is too light for small text on `bg`. Use `accentText` for small text and `accentDeep` behind white text.

### Type (`fonts.*`, via `<Text variant>`)

- **Fraunces** for headings (`title` 32, `heading` 22, `subheading` 18), scores and quotes. **Fraunces Italic** for the accent word in `AccentTitle`.
- **DM Sans** for everything else.
- `label`: small uppercase letter-spaced muted text ("ADD A TRIP", "WHO CAN SEE THIS"). `kicker`: the same in terracotta (the tagline).
- Each weight is its own font family (e.g. `Fraunces-SemiBold`). Don't use `fontWeight` with custom fonts.

### Motifs

- **Wordmark**: the app name in wide-spaced serif capitals with a small terracotta four-point star, and the tagline "Picked by you and those you trust".
- **AccentTitle**: one italic word with a hand-drawn terracotta swash ("Your *trips*", "Find your *next* trip").
- **ScoreStamp**: every score sits in a small perforated stamp, deep olive number on soft sage with a white dotted inner line, the same for trips, places, stays and restaurants (owner Nov 2026: "all light green").
- **PhotoStamp**: hero photos and your trips in a white perforated frame with a dotted inner border.
- **MonthPill**: a trip month in a slightly tilted outline pill ("JUN 2026"). Never a current date or location.
- **App icon**: still the earlier red stamp with "P". The name is now COVA, so it needs redoing.

### Voice

Warm, short and British English ("holiday", "favourite"). No description lines under headings (owner's preference). Postal touches sparingly: "Lost in the post", "Check your inbox".

### Layout

Single column, 20px side padding (`GUTTER`), at most `MAX_WIDTH` (600) wide and centred, on iPad and the web too (owner tests on an iPad, Nov 2026). **Except Home and Explore on iPad** (owner, 8 Dec 2026: "use the extra width"): the tabs may use up to `WIDE_MAX_WIDTH` (1000; _layout.tsx gives every other screen 600 and the tabs 1000, and the navigator's background is white), and `<Screen wide>` lets a tab's content use it (Home: two-column feed; Explore: 3–4 column grid). Saved and You stay a centred 600 column. Phones are unchanged (every limit is wider than a phone). Size photos and grids from `appWidth()` (theme.ts; `appWidth(true)` on a wide screen, `isWide()` = 700+), never the raw screen width. **Photo headers** (a trip, a friend's trip, a place, a board) stack the back button and the title in normal flow with a `minHeight`, never `position: 'absolute'` at the bottom of a fixed height: a long title then grows the header instead of running into the back button (owner, Nov 2026). The tab bar is **Home, Explore, a raised terracotta + (Add a trip), Saved, You**. Notifications open from Home's paper-plane button, and settings from You. Rows scroll sideways (`Row`). Screens use `<Screen tabBar>` so content clears the tab bar. **Pages end 32 points after their last thing** (owner, 4 Dec 2026: a huge empty space under You's trips): `Screen` pads the bottom by `PAGE_END` (32) + the safe area, plus `TAB_BAR_HEIGHT` (theme.ts, 59) on tab pages, as the tab bar floats over the page. Only pages with text boxes pass `<Screen keyboard>` (or `revealFields`) to make room for the iPhone keyboard: iOS tells every open page about the keyboard, and a page left open behind another (You behind Add a trip) kept the keyboard's room (~400 points) after it went.  Light theme only.

## Conventions

- Shared UI goes in `src/components/`, and non-screen code in `src/lib/`. Only screens live in `src/app/`.
- Accessibility: give `accessibilityRole` / `accessibilityLabel` / `accessibilityState` on custom controls (tabs, score pickers, chips, checkbox), and labels on inputs and stamps.
- Before opening a PR, all of these must pass:
  - `npx tsc --noEmit`
  - `npx expo lint`
  - `npm test`
  - `npx expo export --platform ios --platform android`
  - click through the changed screens with `npx expo start --web` at phone width
