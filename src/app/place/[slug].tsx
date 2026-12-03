import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WantToGoButton } from '@/components/lists';
import { BestTimeSection } from '@/components/BestTime';
import { InviteSheet } from '@/components/InviteSheet';
import { MonthPill } from '@/components/MonthPill';
import { PhotoFill, PhotoTile, Shade } from '@/components/Photo';
import { DoRow, EatRow, FriendName, MoreAbout, PlaceFacts, PlaceMapSection, SaidList, StayRow, YourScore, InviteRow } from '@/components/place';
import { PhotoBadge, Row } from '@/components/cards';
import { ScoreStamp } from '@/components/ScoreStamp';
import { TasteStamp } from '@/components/TasteStamp';
import { Text } from '@/components/Text';
import { BackButton, Button, Card, Screen, SectionHeader } from '@/components/ui';
import { APP_NAME } from '@/constants/brand';
import { colors, fonts, GUTTER, appWidth, radius } from '@/constants/theme';
import { countryOf } from '@/lib/knownPlaces';
import { placeDetails } from '@/lib/placeDetails';
import { friendsBack, goBackLine } from '@/lib/friendTrips';
import { topicPicks, type TopicPick } from '@/lib/explore';
import { aboutPlace, getPlace } from '@/lib/sample';
import { tasteNote, useTaste } from '@/lib/taste';
import { matchingStamps, stampsFor } from '@/lib/destinationTags';
import { useWantToGo } from '@/lib/useWantToGo';
import { hotelPrefsLine } from '@/lib/hotelPrefs';
import { rankStays } from '@/lib/rankedStays';
import { eatAlike, withVariety } from '@/lib/recommend';
import { recordPlaceView } from '@/lib/views';
import NotFound from '../+not-found';

/** A place page (sample content from the prototype for now; real place pages come in plan Step E). */
export default function PlaceScreen() {
  const { slug, topic } = useLocalSearchParams<{ slug: string; topic?: string }>();
  const insets = useSafeAreaInsets();
  const place = getPlace(slug);
  const country = place ? countryOf({ name: place.name, country: place.region.split(', ').pop() ?? '' }) : '';
  const wish = useWantToGo({ name: place?.name ?? '', country, slug });
  const taste = useTaste();
  const [inviting, setInviting] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  // Count this visit (and how long you stay) towards your matches when you leave the page.
  const placeName = place?.name ?? '';
  useFocusEffect(
    useCallback(() => {
      if (!placeName) return;
      const start = Date.now();
      return () => {
        recordPlaceView(slug, placeName, country, (Date.now() - start) / 1000);
      };
    }, [slug, placeName, country]),
  );
  if (!place) return <NotFound />;
  const detail = placeDetails[slug] ?? null;
  // Opened from a search for a topic ("golf trips"): the page leads with that (owner, Nov 2026).
  const tailored = topicPicks(slug, topic);
  const { said, ideas } = aboutPlace(slug);
  const result = taste.forSlug(slug);
  const personal = taste.profile.evidence > 0;
  const stamps = stampsFor(slug);
  const matched = personal ? matchingStamps(slug, taste.tastes) : [];
  // Every stay we know here, hotels you love first, then best for you (lib/rankedStays.ts). Stays that fit a topic search lead.
  const stays = rankStays(taste, slug, tailored?.stayNames ?? []);
  // Restaurants scored for you the same way (lib/recommend.ts): ones you loved and their kind of food, friends with your
  // taste, price and setting; best first with a little variety in the kind of food, each with its reason.
  const eats = withVariety(
    (detail?.eats ?? []).map((e) => {
      const v = taste.eatVerdict(e, slug);
      return { ...e, score: v.score, raw: v.raw, because: v.reason, match: null as number | null };
    }),
    (e) => e.raw,
    (a, b) => eatAlike({ name: a.name, text: a.what ?? '' }, { name: b.name, text: b.what ?? '' }),
  );
  // Things to do, best for you first once we know your taste (owner, Nov 2026: Krka's waterfalls for someone who loves nature).
  const dos = [...(detail?.dos ?? [])].sort((a, b) =>
    personal ? taste.forItem({ slug, kind: 'Do', name: b.name, friends: '' }).score - taste.forItem({ slug, kind: 'Do', name: a.name, friends: '' }).score : 0,
  );
  const moreSaid = (detail?.said ?? []).filter((s) => !said.some((f) => f.who === s.who));
  // Friends who've been, once each, with whether they'd go back: the score card's one line and the reviews sheet
  // both count from this, so the numbers always agree.
  const allSaid = [...said, ...moreSaid];
  const backs = friendsBack(slug, allSaid.map((s) => s.who));
  const goBack = goBackLine(backs);
  const friendsHere = backs.length
    ? {
        people: backs.map((b) => ({ who: b.who, face: allSaid.find((s) => s.who === b.who)?.face ?? null, back: b.back })),
        line: goBack!,
        onOpen: () => setFriendsOpen(true),
      }
    : null;
  const h = appWidth() * 1.0;

  return (
    <Screen noTopInset>
      {/* The back button and the title stack, so a long title grows the header instead of running into the button. */}
      <View style={{ minHeight: h, paddingTop: insets.top + 10, paddingBottom: detail ? 48 : 22, justifyContent: 'space-between' }}>
        <PhotoFill photo={place.photo} label={place.name} />
        <Shade strength={0.55} />
        {/* Only the way back up here: Want to go is the button beside "I've been", once on the page (owner, Nov 2026). */}
        <View style={{ paddingHorizontal: GUTTER, flexDirection: 'row', alignItems: 'center' }}>
          <BackButton onPhoto />
        </View>
        <View style={{ paddingHorizontal: GUTTER, marginTop: 24 }}>
          <Text style={{ fontFamily: fonts.displayBold, fontSize: 46, lineHeight: 50, color: colors.onDark }}>{place.name}</Text>
          <Text variant="body" style={{ color: colors.onDark }}>
            {place.region}
          </Text>
        </View>
      </View>

      {!!result && <YourScore result={result} note={tasteNote(taste.profile, taste.usingFriends)} known={personal} friends={friendsHere} />}
      {/* What the place is known for, as the same taste stamps as profiles (owner, 3 Dec 2026), in place of the old
          "ISLAND · BEACH" line on the photo. Yours are ticked, once we know your taste. */}
      <PlaceStamps stamps={stamps} matched={matched} />
      <Text variant="tiny" style={{ paddingHorizontal: GUTTER, marginTop: 8 }}>
        Example page: friends, scores and prices are made up while {APP_NAME} is in testing.
      </Text>

      <View style={{ paddingHorizontal: GUTTER, marginTop: 12, flexDirection: 'row', gap: 10 }}>
        <WantToGoButton saved={wish.saved} busy={wish.busy || !wish.ready} onPress={wish.toggle} style={{ flex: 1 }} />
        <Button title="I’ve been" kind="accent" style={{ flex: 1 }} onPress={() => router.navigate({ pathname: '/add', params: { place: place.name, country } })} />
      </View>
      {/* Once it's on Want to go: invite people you'd go with. Only shown then (owner Nov 2026: the hidden line left a gap);
          it appears below the buttons, so the button you tapped never moves. */}
      {wish.ready && wish.saved && !!wish.itemId && (
        <InviteRow place={place.name} onInvite={() => setInviting(true)} />
      )}
      {inviting && !!wish.itemId && <InviteSheet itemId={wish.itemId} place={place.name} visible onClose={() => setInviting(false)} onDone={() => setInviting(false)} />}
      {!!wish.error && (
        <Text variant="small" style={{ paddingHorizontal: GUTTER, marginTop: 6, color: colors.accentText }}>
          {wish.error}
        </Text>
      )}

      {tailored && <TopicSection slug={slug} place={place.name} label={tailored.label} picks={tailored.picks} />}

      {detail && (
        <View style={{ marginTop: 20 }}>
          <PlaceFacts detail={detail} />
        </View>
      )}

      <PlaceMapSection slug={slug} name={place.name} />

      {detail && detail.bestMonths.length > 0 && (
        <View style={{ marginTop: 40 }}>
          <SectionHeader>Best time to go</SectionHeader>
          <BestTimeSection detail={detail} />
        </View>
      )}

      {/* Every friend's review, opened from the friends strip in the score card (owner, Nov 2026). */}
      <Modal visible={friendsOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setFriendsOpen(false)}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: GUTTER, paddingTop: 18, paddingBottom: 12 }}>
            <Text variant="heading" accessibilityRole="header">
              What friends said
            </Text>
            <Pressable onPress={() => setFriendsOpen(false)} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
              <Text variant="link">Close</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          {!!goBack && (
            <Text variant="strong" style={{ paddingHorizontal: GUTTER, marginTop: -4, marginBottom: 12, color: colors.olive }}>
              {goBack}
            </Text>
          )}
          <View style={{ paddingHorizontal: GUTTER, gap: 12 }}>
            {said.map((s) => (
              <Card key={s.who + s.month} style={{ padding: 16, gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ flex: 1, alignItems: 'flex-start' }}>
                    <FriendName who={s.who} face={s.face} size={34}>
                      <Text variant="strong">{s.who}</Text>
                    </FriendName>
                  </View>
                  <MonthPill month={s.month} />
                </View>
                {!!s.quote && <Text variant="quote">{s.quote}</Text>}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <ScoreStamp score={s.score} size="sm" label="Destination" />
                  <Text variant="small" style={{ flex: 1 }}>
                    Stayed at <Text variant="strong">{s.stayName}</Text> ({s.stayType})
                  </Text>
                </View>
              </Card>
            ))}
          </View>
          {moreSaid.length > 0 && (
            <View style={{ marginTop: said.length ? 16 : 0 }}>
              <SaidList items={moreSaid} slug={slug} />
            </View>
          )}
          </ScrollView>
        </View>
      </Modal>

      {stays.length > 0 && <StayRow stays={stays} at={{ name: place.name, country, slug }} tune={{ line: hotelPrefsLine(taste.hotelPrefs, taste.lovedHotels.length) }} />}

      {!detail && ideas.length > 0 && (
        <View style={{ marginTop: 40 }}>
          <SectionHeader>Things friends loved here</SectionHeader>
          <Row gap={14}>
            {ideas.map((i) => (
              <View key={i.name} style={{ width: 200 }}>
                <PhotoTile photo={i.photo} style={{ width: 200, height: 150 }} shade={false}>
                  <PhotoBadge text={i.kind} style={{ position: 'absolute', top: 10, left: 10 }} />
                </PhotoTile>
                <Text variant="subheading" style={{ marginTop: 8 }}>
                  {i.name}
                </Text>
                <Text variant="tiny">{i.sub}</Text>
              </View>
            ))}
          </Row>
        </View>
      )}

      {detail && (
        <MoreAbout
          name={place.name}
          detail={detail}
          eat={eats.length > 0 ? <EatRow eats={eats} at={{ name: place.name, country, slug }} /> : undefined}
          todo={dos.length ? <DoRow dos={dos} at={{ name: place.name, country, slug }} /> : undefined}
        />
      )}

      {/* One way to save at the end of the page: any board, Want to go included (the Want to go button is near the top). */}
      <View style={{ paddingHorizontal: GUTTER, marginTop: 28 }}>
        <Button title="Save to a board" kind="outline" onPress={() => router.push({ pathname: '/save', params: { place: place.name, country, slug } })} />
      </View>
      {!!detail?.credits && (
        <Text variant="tiny" style={{ paddingHorizontal: GUTTER, marginTop: 18 }}>
          {detail.credits}
        </Text>
      )}
    </Screen>
  );
}

/**
 * "Golf in the Algarve": what on this page fits the search you came from, at the top (owner, Nov 2026). Stays open
 * their own page. The × shows the page as normal; the rest of the page is still below either way.
 */
function TopicSection({ slug, place, label, picks }: { slug: string; place: string; label: string; picks: TopicPick[] }) {
  return (
    <View style={{ marginTop: 22, marginHorizontal: GUTTER, backgroundColor: colors.sageSoft, borderRadius: radius.lg, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="label">Picked for you</Text>
          <Text variant="heading" accessibilityRole="header">
            {label} in {place}
          </Text>
        </View>
        <Pressable onPress={() => router.setParams({ topic: '' })} accessibilityRole="button" accessibilityLabel={`Stop showing ${label.toLowerCase()} first`} hitSlop={12}>
          <Text style={{ fontSize: 22, lineHeight: 26, color: colors.muted }}>×</Text>
        </Pressable>
      </View>
      {picks.slice(0, 8).map((p) => {
        const card = (
          <View style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 12, gap: 3 }}>
            <Text variant="label" style={{ color: colors.olive }}>
              {p.label}
            </Text>
            <Text variant={p.kind === 'tip' ? 'body' : 'strong'}>{p.name}</Text>
            {!!p.what && <Text variant="small">{p.what}</Text>}
            {p.kind === 'stay' && (
              <Text variant="small" style={{ color: colors.accentText }}>
                See the stay →
              </Text>
            )}
          </View>
        );
        return p.kind === 'stay' ? (
          <Pressable key={`${p.kind}-${p.name}`} onPress={() => router.push({ pathname: '/stay/[slug]', params: { slug, name: p.name } })} accessibilityRole="link" accessibilityLabel={`${p.name}, ${p.label}. Open the stay`}>
            {card}
          </Pressable>
        ) : (
          <View key={`${p.kind}-${p.name}`} accessible accessibilityLabel={[p.label, p.name, p.what].filter(Boolean).join(', ')}>
            {card}
          </View>
        );
      })}
    </View>
  );
}

/** A destination's taste stamps in a row under the score, with "Matches 2 of your tastes" when some are yours. */
function PlaceStamps({ stamps, matched }: { stamps: string[]; matched: string[] }) {
  if (!stamps.length) return null;
  const n = matched.length;
  return (
    <View style={{ paddingHorizontal: GUTTER, marginTop: 18, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        {stamps.map((t, i) => (
          <TasteStamp key={t} tag={t} i={i} size="sm" matched={matched.includes(t)} />
        ))}
      </View>
      {n > 0 && (
        <Text variant="small" style={{ color: colors.olive, fontFamily: fonts.sansSemiBold }}>
          {n === 1 ? 'Matches one of your tastes' : `Matches ${n} of your tastes`}
        </Text>
      )}
    </View>
  );
}
