import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { BedIcon, ChevronIcon } from '@/components/Icons';
import { ScoreStamp } from '@/components/ScoreStamp';
import { Text } from '@/components/Text';
import { BackButton, Button, Card, ExampleTag, Screen, SectionHeader } from '@/components/ui';
import { colors, fonts, GUTTER, radius } from '@/constants/theme';
import { formatScore } from '@/lib/score';
import { sampleWouldReturn } from '@/lib/friendTrips';
import { isLoved, loveHotel, unloveHotel } from '@/lib/lovedHotels';
import { getNotForMe, toggleNotForMe } from '@/lib/notForMe';
import { canScoreStay, findPlaceStay } from '@/lib/placeStays';
import { parseStaySub, sampleCountry } from '@/lib/placeFeatures';
import { getPlace } from '@/lib/sample';
import { personHref } from '@/lib/samplePeople';
import { useTaste } from '@/lib/taste';
import NotFound from '../+not-found';

/**
 * One hotel, villa or Airbnb (owner, Nov 2026): what it's like, the typical price a night, your score and the friend who
 * stayed, then links out to see prices and book on the hotel's own site, Booking.com
 * or Airbnb. The app never takes bookings or asks for dates (product rule 6): it hands you over to the site.
 */
export default function StayPage() {
  const { slug, name } = useLocalSearchParams<{ slug: string; name: string }>();
  const taste = useTaste();
  const place = getPlace(slug);
  // Any stay we know here: the page's own, the catalogue or the stay guide (lib/placeStays.ts).
  const stay = name ? findPlaceStay(slug, name) : null;
  const [busy, setBusy] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  // "Not for me" (owner, 1 Dec 2026): it sinks to the bottom, and hotels very like it drop a little.
  const [notForMe, setNotForMe] = useState(false);
  useEffect(() => {
    let live = true;
    getNotForMe().then((list) => live && setNotForMe(list.some((h) => h.name.trim().toLowerCase() === (name ?? '').trim().toLowerCase() && (h.slug ?? '') === (slug ?? ''))));
    return () => {
      live = false;
    };
  }, [name, slug]);
  if (!place || !stay) return <NotFound />;

  const country = sampleCountry(slug);
  const { priceFrom, friend } = parseStaySub(stay.sub);
  // The words after the price, unless they just say who stayed ("from £280 a night · Sophie stayed").
  const about = stay.source === 'page' ? stay.sub?.split(' · ').slice(1).join(' · ') || null : null;
  const description = about && !/ stayed$/.test(about) ? about : null;
  const yours = {
    score: taste.stayScoreFor(stay, slug),
    // Not "Priya stayed and gave it 9.1": the friend's own row says that just below.
    note: taste.knowsHotels || taste.profile.evidence > 0 ? 'Worked out for you' : friend && taste.usingFriends ? 'From a friend’s stay' : 'Popular with travellers',
  };
  const loved = isLoved(taste.lovedHotels, stay.name, place.name);
  async function toggleLove() {
    setBusy(true);
    try {
      if (loved) await unloveHotel(stay!.name, place!.name);
      else await loveHotel({ name: stay!.name, place: place!.name, country, slug, custom: false });
    } catch {
      // Nothing changed; the button shows as it was.
    }
    setBusy(false);
  }
  // Why, from your hotel taste ("Ikos, a brand you love", "Over your usual budget").
  // A stay with nothing to judge it on (lib/placeStays canScoreStay) and nothing from you or friends shows "No score yet".
  const verdict0 = taste.stayVerdict(stay, slug);
  const scored = canScoreStay(stay) || verdict0.personal;
  const verdict = scored ? verdict0 : null;
  const why = verdict && (taste.knowsHotels || taste.profile.evidence > 0 || verdict.parts.length) ? { reason: verdict.reason, against: verdict.against } : null;
  const friendScore = friend ? stay.score : null;
  const wouldReturn = friendScore != null ? sampleWouldReturn(friendScore) : null;

  // Links out. Search links, so they always land on the right hotel without us storing addresses.
  const isHome = /airbnb|apartment/i.test(stay.type);
  const where = `${stay.name}, ${place.name}`;
  const bookingUrl = `https://www.booking.com/searchresults.en-gb.html?ss=${encodeURIComponent(where)}`;
  const airbnbUrl = `https://www.airbnb.co.uk/s/${encodeURIComponent(`${place.name}, ${country}`)}/homes`;
  const siteUrl = `https://www.google.com/search?q=${encodeURIComponent(`${stay.name} ${place.name} official website`)}`;
  const open = (url: string) => Linking.openURL(url).catch(() => {});

  return (
    <Screen>
      {/* Header: no photo until friends add their own, so a soft band with the stay's name. */}
      <View style={{ backgroundColor: colors.sageSoft, paddingHorizontal: GUTTER, paddingTop: 14, paddingBottom: 26, gap: 14 }}>
        <BackButton />
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
              <BedIcon color={colors.olive} size={18} />
            </View>
            <Text variant="label">{stay.type}</Text>
          </View>
          <Text variant="title" accessibilityRole="header" style={{ fontSize: 34, lineHeight: 40 }}>
            {stay.name}
          </Text>
          <Pressable onPress={() => router.push(`/place/${slug}`)} accessibilityRole="link" accessibilityLabel={`In ${place.name}, ${place.region}. Open ${place.name}`} hitSlop={6}>
            <Text variant="body" style={{ color: colors.accentText }}>
              {place.name}, {place.region} →
            </Text>
          </Pressable>
        </View>
      </View>

      <Card tone="cream" style={{ marginHorizontal: GUTTER, marginTop: -14, padding: 14, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          {scored && <ScoreStamp score={yours.score} size="md" label="Your score" />}
          <View style={{ flex: 1 }}>
            <Text variant="subheading">{scored ? 'Your score' : 'No score yet'}</Text>
            <Text variant="small">{scored ? yours.note : 'We don’t know enough about this one to score it for you.'}</Text>
            {!!why?.reason && (
              <Text variant="small" style={{ color: why.against ? colors.muted : colors.olive, fontFamily: fonts.sansMedium }}>
                {why.reason}
              </Text>
            )}
          </View>
        </View>
        {/* How we worked this out: each thing that moved the score, with its points (lib/recommend.ts). */}
        {!!verdict?.parts.length && (
          <View style={{ gap: 6 }}>
            <Pressable onPress={() => setHowOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: howOpen }} hitSlop={6}>
              <Text variant="link">{howOpen ? 'Hide how we worked it out' : 'How we worked this out'}</Text>
            </Pressable>
            {howOpen && (
              <View style={{ gap: 4 }}>
                {verdict.parts.map((p) => (
                  <View key={p.label} style={{ flexDirection: 'row', gap: 10 }}>
                    <Text variant="small" style={{ width: 40, textAlign: 'right', fontFamily: fonts.sansSemiBold, color: p.value >= 0 ? colors.olive : colors.accentText, fontVariant: ['tabular-nums'] }}>
                      {p.value >= 0 ? '+' : '−'}
                      {Math.abs(p.value).toFixed(1)}
                    </Text>
                    <Text variant="small" style={{ flex: 1, color: colors.ink }}>
                      {p.label}
                    </Text>
                  </View>
                ))}
                <Text variant="tiny" style={{ marginTop: 2 }}>
                  It starts at {formatScore(verdict.start)} for its class, its price for {place.name} and how it got on our list, and these move it. Scores level off above 8.6, so a 9.5 means you’ll love it.
                </Text>
              </View>
            )}
          </View>
        )}
      </Card>

      {/* The facts: price, who stayed, what it's like. */}
      <View style={{ paddingHorizontal: GUTTER, marginTop: 22, gap: 16 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Fact label="Price per night" value={priceFrom != null ? `From about £${priceFrom}` : 'Varies'} />
          <Fact label="Type" value={stay.stars ? `${stay.type} · ${'★'.repeat(stay.stars)}` : stay.type} />
        </View>
        {!!stay.area && <Fact label="Where" value={`${stay.area}, ${place.name}`} />}
        {!!description && <Text variant="quote">{description}</Text>}
        {!!friend && (
          <Pressable
            disabled={!personHref(friend)}
            onPress={() => router.push(personHref(friend) as never)}
            accessibilityRole="link"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 12 }}
          >
            {friendScore != null && <ScoreStamp score={friendScore} size="sm" label={`${friend}'s score`} />}
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text variant="strong">{friend} stayed here</Text>
                <ExampleTag />
              </View>
              <Text variant="small">
                {[friendScore != null ? `Gave it ${formatScore(friendScore)}` : null, wouldReturn === true ? 'Would stay again' : wouldReturn === false ? "Wouldn't stay again" : null].filter(Boolean).join(' · ') || 'See their profile'}
              </Text>
            </View>
            <ChevronIcon color={colors.muted} />
          </Pressable>
        )}
      </View>

      {/* Prices and booking happen on their site. */}
      <View style={{ marginTop: 30 }}>
        <SectionHeader>See prices</SectionHeader>
      </View>
      <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
        {isHome ? (
          <Button title={`See homes in ${place.name} on Airbnb`} kind="accent" onPress={() => open(airbnbUrl)} accessibilityLabel={`See homes in ${place.name} on Airbnb. Opens the Airbnb website`} />
        ) : (
          <Button title="See prices on Booking.com" kind="accent" onPress={() => open(bookingUrl)} accessibilityLabel={`See prices for ${stay.name} on Booking.com. Opens the Booking.com website`} />
        )}
        {/* One button; their own website is a quiet link under it. */}
        <Pressable onPress={() => open(siteUrl)} accessibilityRole="link" accessibilityLabel={`Find ${stay.name}'s own website. Opens a web search`} hitSlop={10} style={({ pressed }) => ({ alignSelf: 'center', paddingVertical: 4, opacity: pressed ? 0.6 : 1 })}>
          <Text variant="link">Or find their own website →</Text>
        </Pressable>
        <Text variant="tiny" style={{ textAlign: 'center' }}>
          {stay.source === 'osm' || stay.source === 'guide' ? 'We don’t have a price for this one yet.' : 'Our prices are a rough guide.'} The real price for your dates, and booking, are on their site.
        </Text>
        {stay.source === 'osm' && (
          <Text variant="tiny" style={{ textAlign: 'center' }}>
            Hotel details © OpenStreetMap contributors
          </Text>
        )}
      </View>

      {/* Love it and save it side by side (they stack on a small phone), not two more full-width buttons. */}
      <View style={{ paddingHorizontal: GUTTER, marginTop: 30, marginBottom: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button
          title={loved ? '♥ Loved' : '♡ Love it'}
          kind={loved ? 'dark' : 'outline'}
          disabled={busy}
          onPress={toggleLove}
          style={{ flexBasis: 150, flexGrow: 1, paddingHorizontal: 12 }}
          accessibilityLabel={loved ? 'You love this hotel' : 'I love this hotel'}
          accessibilityState={{ selected: loved }}
          accessibilityHint={loved ? 'Tap to take it off your hotels you love' : 'Adds it to your hotels you love, so we suggest stays like it'}
        />
        <Button
          title="Save to a board"
          kind="outline"
          style={{ flexBasis: 150, flexGrow: 1, paddingHorizontal: 12 }}
          onPress={() => router.push({ pathname: '/save', params: { place: stay.name, country, slug, kind: 'stay', parent: place.name, parentSlug: slug } })}
        />
      </View>
      <Pressable
        onPress={() => toggleNotForMe({ name: stay.name, slug }).then(setNotForMe)}
        accessibilityRole="button"
        accessibilityState={{ selected: notForMe }}
        accessibilityHint={notForMe ? 'Tap to undo' : 'It moves to the bottom of the stays here, and hotels like it drop a little'}
        hitSlop={8}
        style={({ pressed }) => ({ alignSelf: 'center', paddingVertical: 6, marginBottom: 30, opacity: pressed ? 0.6 : 1 })}
      >
        <Text variant="small" style={{ color: colors.muted }}>
          {notForMe ? 'You said it’s not for you · Undo' : 'Not for me'}
        </Text>
      </Pressable>
    </Screen>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text variant="label">{label}</Text>
      <Text variant="body" style={{ fontFamily: fonts.sansSemiBold }}>
        {value}
      </Text>
    </View>
  );
}
