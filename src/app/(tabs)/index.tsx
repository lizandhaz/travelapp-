import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { Row } from '@/components/cards';
import { FlipPostcard, PhotoFrontPostcard, PostcardPost, type NoPhotoFront } from '@/components/FeedPostcards';
import { CollectionTile } from '@/components/explore';
import { AddPersonIcon, SendIcon } from '@/components/Icons';
import { PhotoStamp } from '@/components/Photo';
import { ScoreStamp } from '@/components/ScoreStamp';
import { Text } from '@/components/Text';
import { Button, Chip, ExampleTag, IconCircle, Screen, SectionHeader } from '@/components/ui';
import { Wordmark } from '@/components/Wordmark';
import { colors, fonts, GUTTER, appWidth, radius } from '@/constants/theme';
import { collectionTiles } from '@/lib/explore';
import { diversify, likeness, rankValue } from '@/lib/match';
import { featuresForSlug } from '@/lib/placeFeatures';
import { friendsFeed, places, rows, type FeedItem } from '@/lib/sample';
import { useFeedStyle, type FeedStyle } from '@/lib/feedStyle';
import { refreshUnread, useUnreadPostcards } from '@/lib/postcardsLive';
import { useTaste } from '@/lib/taste';
import { feedItemFor, fetchFriendsTrips, type RealFriendTrip } from '@/lib/friendsFeed';
import { fitLines, fitWordSize } from '@/lib/fit';
import { getStartTaste } from '@/lib/startTaste';

/**
 * Home: top picks for you, collections to dip into, then what your friends rated
 * (newest first). Everything else lives in Explore.
 */
export default function Home() {
  const width = appWidth();
  const t = useTaste();
  const unreadPostcards = useUnreadPostcards();
  const personal = t.profile.evidence > 0;
  // Friends' real trips, refreshed each time Home comes back into view.
  const [realFeed, setRealFeed] = useState<RealFriendTrip[] | null>(null);
  const [feedStyle, setFeedStyle] = useFeedStyle();
  const [noPhotos, setNoPhotos] = useState(false); // preview only: cards as they look without a photo
  const [front, setFront] = useState<NoPhotoFront>('words'); // preview only: which no-photo front B uses
  useFocusEffect(
    useCallback(() => {
      let live = true;
      fetchFriendsTrips()
        .then((r) => live && setRealFeed(r))
        .catch(() => {}); // keep what we had (or the sample feed)
      refreshUnread().catch(() => {}); // the paper plane's count
      return () => {
        live = false;
      };
    }, []),
  );

  // Top picks: your best matches that are new to you (not been, not saved). Before we
  // know your taste, the prototype's picks.
  const picks = personal
    ? diversify(
        places
          .filter((p) => p.score != null && !t.forSlug(p.slug)?.yours && !t.isSaved(p.slug))
          .map((p) => ({ slug: p.slug, name: p.name, sub: p.region, photo: p.photo, r: t.forSlug(p.slug)!, f: featuresForSlug(p.slug)! })),
        8,
        (x) => rankValue(x.r),
        // Not eight of the same: a little less for each pick very like one already chosen (owner, Nov 2026).
        (x, y) => likeness(x.f, y.f),
      )
        // Shown highest score first (owner, Nov 2026); the best matches above are the ones chosen.
        .sort((a, b) => b.r.score - a.r.score)
    : rows.picked
        .filter((p) => !!p.photo)
        .map((p) => ({ slug: p.slug, name: p.name, sub: p.sub, photo: p.photo, r: t.forSlug(p.slug) }))
        .sort((a, b) => (b.r?.score ?? 0) - (a.r?.score ?? 0));

  const collections = useMemo(() => collectionTiles(), []);

  // New here with nothing to go on? Ask what they love first (app/setup.tsx), once.
  const ready = t.ready;
  useEffect(() => {
    if (!ready || personal) return;
    let live = true;
    getStartTaste().then((s) => live && !s.done && router.push('/setup'));
    return () => {
      live = false;
    };
  }, [ready, personal]);


  const cardW = Math.round((width - GUTTER * 2) * 0.78);
  const cardH = Math.round(cardW * 1.22);

  return (
    <Screen tabBar>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 16, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Wordmark />
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 2 }}>
          <IconCircle label="Find friends" onPress={() => router.push('/people')}>
            <AddPersonIcon color={colors.ink} />
          </IconCircle>
          <IconCircle label="Postcards" badge={unreadPostcards} onPress={() => router.push('/postcards')}>
            <SendIcon color={colors.ink} />
          </IconCircle>
        </View>
      </View>

      {/* Top picks for you */}
      <View style={{ marginTop: 26 }}>
        <SectionHeader action="Explore" onAction={() => router.navigate('/explore')}>
          {personal ? <AccentTitle before="Top picks for" accent="you" variant="heading" /> : <AccentTitle before="Popular" accent="picks" variant="heading" />}
        </SectionHeader>
        <Row gap={14}>
          {picks.map((p) => {
            const score = p.r?.score ?? null;
            // The name shrinks so its longest word fits beside the score stamp (no "Zanziba / r").
            // Room beside the stamp: card minus frame and padding (about 44) minus the stamp and gap (68).
            const nameSize = fitWordSize(p.name, cardW - 44 - 68, 30, 18);
            return (
              <Pressable
                key={p.slug}
                onPress={() => router.push(`/place/${p.slug}`)}
                accessibilityRole="link"
                accessibilityLabel={`${p.name}, ${p.sub}${score != null ? `, ${score.toFixed(1)} out of 10` : ''}`}
                style={{ width: cardW }}
              >
                <PhotoStamp photo={p.photo} width={cardW} height={cardH}>
                  <View style={{ position: 'absolute', left: 20, right: 20, bottom: 20, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text {...fitLines(p.name)} style={{ fontFamily: fonts.displayBold, fontSize: nameSize, lineHeight: Math.round(nameSize * 1.12), color: colors.onDark }}>{p.name}</Text>
                      <Text variant="label" style={{ color: colors.onDark, marginTop: 4 }} numberOfLines={1}>
                        {p.sub}
                      </Text>
                    </View>
                    {score != null && <ScoreStamp score={score} size="md" />}
                  </View>
                </PhotoStamp>
              </Pressable>
            );
          })}
        </Row>
      </View>

      {/* Collections */}
      <View style={{ marginTop: 30 }}>
        <SectionHeader action="See all" onAction={() => router.navigate('/explore')}>
          <AccentTitle before="Dip into" accent="collections" variant="heading" />
        </SectionHeader>
        <Row>
          {collections.map((c) => (
            <CollectionTile key={c.id} id={c.id} title={c.title} photo={c.photo} count={c.count} />
          ))}
        </Row>
      </View>

      {/* A line across, then what friends rated, newest first */}
      <View style={{ height: 1, backgroundColor: colors.line, marginHorizontal: GUTTER, marginTop: 34 }} />
      <View style={{ marginTop: 28 }}>
        <SectionHeader action={realFeed && realFeed.length > 0 ? 'Find friends' : undefined} onAction={() => router.push('/people')}>
          <AccentTitle before="From your" accent="friends" variant="heading" />
        </SectionHeader>
        <View style={{ paddingHorizontal: GUTTER, gap: 18 }}>
          {/* Temporary: switch between the three postcard designs while the owner chooses (lib/feedStyle.ts). */}
          <StylePicker style={feedStyle} onChange={setFeedStyle} noPhotos={noPhotos} onNoPhotos={setNoPhotos} front={front} onFront={setFront} />
          {realFeed && realFeed.length > 0 ? (
            <Feed items={realFeed.map(feedItemFor)} style={feedStyle} noPhotos={noPhotos} front={front} />
          ) : (
            // No friends yet: a slim banner, then example trips, marked once (owner, Nov 2026).
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingLeft: 14, paddingRight: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.cream }}>
                <Text variant="small" style={{ flex: 1, color: colors.ink }}>
                  Follow friends to see their trips here.
                </Text>
                <Button title="Find friends" kind="accent" size="sm" onPress={() => router.push('/people')} />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text variant="label">Meanwhile, some example trips</Text>
                <ExampleTag />
              </View>
              <Feed items={friendsFeed} style={feedStyle} noPhotos={noPhotos} front={front} />
            </>
          )}
        </View>
      </View>
    </Screen>
  );
}

/** The friends feed in the chosen postcard design. */
function Feed({ items, style, noPhotos = false, front = 'swash' }: { items: FeedItem[]; style: FeedStyle; noPhotos?: boolean; front?: NoPhotoFront }) {
  return (
    <View style={{ gap: style === 'c' ? 40 : 30 }}>
      {items.map((f, i) =>
        style === 'c' ? (
          <PostcardPost key={f.id ?? `${f.who}-${f.place}`} item={f} index={i} noPhoto={noPhotos} />
        ) : style === 'b' ? (
          <FlipPostcard key={f.id ?? `${f.who}-${f.place}`} item={f} noPhoto={noPhotos} variant={front} index={i} />
        ) : (
          <PhotoFrontPostcard key={f.id ?? `${f.who}-${f.place}`} item={f} />
        ),
      )}
    </View>
  );
}

/** Temporary "Postcard design: A · B · C" switch. */
function StylePicker({ style, onChange, noPhotos, onNoPhotos, front, onFront }: { style: FeedStyle; onChange: (s: FeedStyle) => void; noPhotos: boolean; onNoPhotos: (on: boolean) => void; front: NoPhotoFront; onFront: (f: NoPhotoFront) => void }) {
  const options: [FeedStyle, string][] = [
    ['a', 'A · Photo'],
    ['b', 'B · Flip'],
    ['c', 'C · Postcard'],
  ];
  return (
    <View style={{ gap: 6 }}>
      <Text variant="tiny">Preview: choose a postcard design</Text>
      <View style={{ flexDirection: 'row', gap: 8 }} accessibilityRole="radiogroup">
        {options.map(([k, l]) => (
          <Chip key={k} label={l} selected={style === k} onPress={() => onChange(k)} />
        ))}
      </View>
      {style !== 'a' && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="With photos" selected={!noPhotos} onPress={() => onNoPhotos(false)} />
          <Chip label="Without photos" selected={noPhotos} onPress={() => onNoPhotos(true)} />
        </View>
      )}
      {style === 'b' && noPhotos && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {(
            [
              ['words', '1 · Words'],
              ['map', '2 · Map'],
              ['letters', '3 · Big letters'],
              ['colour', '4 · Colour block'],
              ['swash', 'Before'],
            ] as [NoPhotoFront, string][]
          ).map(([k, l]) => (
            <Chip key={k} label={l} selected={front === k} onPress={() => onFront(k)} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}
