import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Dimensions, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { appWidth, colors, fonts, GUTTER, radius, MAX_WIDTH } from '@/constants/theme';
import type { PlaceResult } from '@/lib/match';
import { placeDetails, type PlaceDetail } from '@/lib/placeDetails';
import { placeMaps, pinPosition } from '@/lib/placeMaps';
import { kmBetween } from '@/lib/mapView';
import { useTaste } from '@/lib/taste';
import { formatScore } from '@/lib/score';
import { personHref } from '@/lib/samplePeople';
import { photoForActivity } from '@/lib/sample';
import { goBackShort } from '@/lib/friendTrips';
import { parseStaySub } from '@/lib/placeFeatures';
import { PRICE_WORDS, priceLevelText } from '@/lib/currency';
import { useKeyboardOverlap } from '@/lib/keyboard';
import { PhotoFill, PhotoTile } from './Photo';
import { Avatar } from './Avatar';
import { Row } from './cards';
import { ScoreStamp } from './ScoreStamp';
import { Text } from './Text';
import { Card, Input, SectionHeader, useScrollLock } from './ui';
import { AreaMap } from './AreaMap';
import { KindBadge, KindIcon, kindOf, type MapSpot } from './MapPins';
import { BedIcon, BookmarkIcon, ChevronIcon, CloseIcon, ForkIcon } from './Icons';


/** Soft tint of a theme colour (e.g. sage at 35%). */
const tint = (hex: string, alpha: number) =>
  hex +
  Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0');

function Pill({ text, bg, color = colors.ink, style }: { text: string; bg: string; color?: string; style?: object }) {
  return (
    <View style={[{ alignSelf: 'flex-start', backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }, style]}>
      <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 10, lineHeight: 13, letterSpacing: 1.2, textTransform: 'uppercase', color }}>{text}</Text>
    </View>
  );
}

/** Best time, typical stay price and what it's good for (`stamps`: the place's taste stamps). */
export function PlaceFacts({ detail, stamps }: { detail: PlaceDetail; stamps?: React.ReactNode }) {
  const facts = [
    ['Best time', detail.bestTime],
    ['Stays', detail.staysFrom],
  ].filter((f): f is [string, string] => !!f[1]);
  return (
    <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
      {facts.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {facts.map(([label, value], i) => (
            // Plain text, no boxes (owner, Nov 2026); a thin line between the two.
            <View key={label} style={{ flex: 1, paddingVertical: 4, paddingLeft: i ? 12 : 0, borderLeftWidth: i ? 1 : 0, borderLeftColor: colors.line }}>
              <Text variant="label">{label}</Text>
              <Text variant="small" style={{ color: colors.ink, marginTop: 2 }}>
                {value}
              </Text>
            </View>
          ))}
        </View>
      )}
      {/* What it's good for: the place's taste stamps (owner, 3 Dec 2026: in place of the "Good for" line of text). */}
      {!!stamps && (
        <View style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, gap: 6 }}>
          <Text variant="label">Good for</Text>
          {stamps}
        </View>
      )}
    </View>
  );
}


/** Short "what friends said" rows (name, month, quote, score). */
/** A friend's face and name; taps through to their profile when they have one. */
export function FriendName({ who, face, size = 36, children }: { who: string; face: PlaceDetail['said'][number]['face']; size?: number; children?: React.ReactNode }) {
  const href = personHref(who);
  return (
    <Pressable
      disabled={!href}
      onPress={() => href && router.push(href as never)}
      accessibilityRole={href ? 'link' : undefined}
      accessibilityLabel={href ? `${who}. Open their profile` : who}
      hitSlop={6}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}
    >
      <Avatar face={face} name={who} size={size} />
      {children}
    </Pressable>
  );
}

export function SaidList({ items, slug }: { items: PlaceDetail['said']; slug: string }) {
  return (
    <View style={{ paddingHorizontal: GUTTER, gap: 14 }}>
      {items.map((s) => (
        <View key={s.who + s.month} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <FriendName who={s.who} face={s.face} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="small" style={{ color: colors.ink }}>
              <Text variant="strong" style={{ fontSize: 14 }} onPress={personHref(s.who) ? () => router.push(personHref(s.who) as never) : undefined}>
                {s.who}
              </Text>
              <Text variant="small"> · {s.month}</Text>
            </Text>
            {!!s.quote && (
              <Text variant="small" style={{ color: colors.ink }}>
                {s.quote}
              </Text>
            )}
          </View>
          {s.score != null && (
            <Text accessibilityLabel={`${formatScore(s.score)} out of 10`} style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink, fontVariant: ['tabular-nums'] }}>
              {formatScore(s.score)}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
}

/** Where to stay: photo cards with the type and your score out of 10. */
/** Price bands for "Where to stay" (owner, Nov 2026: filter stays by budget). */
/**
 * "Up to £X a night": drag (or tap) along the bar to set the most you'd pay (owner, Nov 2026: no broad buckets). It runs
 * from this place's cheapest stay to its dearest in £10 steps; all the way to the right is any price (owner, 1 Dec 2026:
 * a clean line with just the handle, no dot per stay). Screen readers swipe up/down to change it by £10.
 */
export function PriceSlider({ prices, value, onChange, shown, total }: { prices: number[]; value: number | null; onChange: (v: number | null) => void; shown: number; /** All the stays, priced or not (defaults to the priced ones). */ total?: number }) {
  const width = useRef(1);
  const lock = useScrollLock();
  const lo = Math.floor(Math.min(...prices) / 10) * 10;
  const hi = Math.ceil(Math.max(...prices) / 10) * 10;
  const at = value ?? hi;
  const pct = (v: number) => ((v - lo) / Math.max(1, hi - lo)) * 100;
  const set = (v: number) => {
    const snapped = Math.round(Math.min(hi, Math.max(lo, v)) / 10) * 10;
    const next = snapped >= hi ? null : snapped;
    if (next !== value) onChange(next);
  };
  const fromTouch = (e: GestureResponderEvent) => set(lo + (Math.min(width.current, Math.max(0, e.nativeEvent.locationX)) / width.current) * (hi - lo));
  const label = value == null ? 'Any price' : `Up to £${value} a night`;
  return (
    <View style={{ paddingHorizontal: GUTTER, marginBottom: 16, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: colors.ink }} accessibilityLiveRegion="polite">
          {label}
        </Text>
        <Text variant="tiny">
          {shown} of {total ?? prices.length} {(total ?? prices.length) === 1 ? 'stay' : 'stays'}
        </Text>
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Most you'd pay a night"
        accessibilityValue={{ min: lo, max: hi, now: at, text: label }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => set(at + (e.nativeEvent.actionName === 'increment' ? 10 : -10))}
        onLayout={(e) => (width.current = e.nativeEvent.layout.width || 1)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => {
          lock(true); // the page holds still while you drag
          fromTouch(e);
        }}
        onResponderMove={fromTouch}
        onResponderRelease={() => lock(false)}
        onResponderTerminate={() => lock(false)}
        style={{ height: 36, justifyContent: 'center' }}
      >
        <View pointerEvents="none" style={{ height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden' }}>
          <View style={{ width: `${pct(at)}%`, height: 6, backgroundColor: colors.olive }} />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: `${pct(at)}%`,
            marginLeft: -12,
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: colors.card,
            borderWidth: 2,
            borderColor: colors.olive,
            shadowColor: '#000',
            shadowOpacity: 0.15,
            shadowRadius: 3,
            shadowOffset: { width: 0, height: 1 },
            elevation: 2,
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text variant="tiny">£{lo}</Text>
        <Text variant="tiny">£{hi}+</Text>
      </View>
    </View>
  );
}

/**
 * Where to stay: a price slider (when the stays' prices differ), then the stays as cards that scroll sideways.
 * Tap a card for its own page (app/stay/[slug].tsx) with prices and links out.
 */
export function StayRow({
  stays,
  at,
  tune,
}: {
  stays: (PlaceDetail['stays'][number] & {
    /** Its reason counts against it ("Over your usual budget"). */
    against?: boolean;
    /** You marked it as loved. */
    loved?: boolean;
    /** Added by you: no page of its own yet. */
    custom?: boolean;
  })[];
  at?: SpotPlace;
  /** "Hotels you love": what you told us ("Ikos, Four Seasons · £300 to £600 a night"), or null when nothing yet. */
  tune?: { line: string | null };
}) {
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const prices = stays.map((s) => parseStaySub(s.sub).priceFrom);
  const known = prices.filter((p): p is number => p != null);
  const shown = stays.filter((s, i) => maxPrice == null || (prices[i] != null && prices[i]! <= maxPrice));
  return (
    <View style={{ marginTop: 40 }}>
      <SectionHeader>Where to stay</SectionHeader>
      {tune && (
        <Pressable
          onPress={() => router.push('/hotels')}
          accessibilityRole="link"
          accessibilityLabel={tune.line ? `Hotels you love: ${tune.line}. Change` : 'Tell us the hotels you love'}
          style={({ pressed }) => ({ marginHorizontal: GUTTER, marginTop: -4, marginBottom: 14, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.sageSoft : colors.card, maxWidth: '100%' })}
        >
          <BedIcon color={colors.olive} size={14} />
          <Text variant="tiny" numberOfLines={1} style={{ color: colors.ink, flexShrink: 1 }}>
            {tune.line ? `Tuned to ${tune.line}` : 'Tell us the hotels you love'}
          </Text>
          <Text variant="tiny" style={{ color: colors.accentText, fontFamily: fonts.sansSemiBold }}>
            {tune.line ? 'Change' : '›'}
          </Text>
        </Pressable>
      )}
      {new Set(known).size >= 2 && <PriceSlider prices={known} value={maxPrice} onChange={setMaxPrice} shown={shown.length} total={stays.length} />}
      {shown.length === 0 ? (
        <Text variant="small" style={{ paddingHorizontal: GUTTER }}>
          No stays that low here. Slide right to see more.
        </Text>
      ) : (
        <Pinboard
          items={[
            ...shown.slice(0, ROW_MAX).map((s, i) => (
            <WithSave key={s.name} at={at} name={s.name} kind="stay">
              <Pressable
                disabled={!at || s.custom}
                onPress={() => at && router.push({ pathname: '/stay/[slug]', params: { slug: at.slug, name: s.name } })}
                accessibilityRole="link"
                accessibilityHint="Opens its page with prices and a link to book"
                style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
              >
                <SpotCard
                  icon={<BedIcon color={colors.olive} size={18} />}
                  kind={s.type}
                  name={s.name}
                  lines={[s.sub, s.because]}
                  quietLast={s.against}
                  score={s.score}
                  scoreTone="olive"
                  featured={s.featured}
                  loved={s.loved}
                  tall={i % 3 === 0}
                  footer={s.custom ? null : 'See the stay →'}
                  a11y={[s.name, s.loved ? 'You loved this' : null, s.type, s.sub, s.because, s.score != null ? `${formatScore(s.score)} out of 10` : null].filter(Boolean).join(', ')}
                />
              </Pressable>
            </WithSave>
            )),
            ...(at && stays.length > ROW_MAX
              ? [
                  <Pressable
                    key="all"
                    onPress={() => router.push({ pathname: '/stays/[slug]', params: { slug: at.slug, ...(maxPrice != null ? { max: String(maxPrice) } : {}) } })}
                    accessibilityRole="link"
                    accessibilityLabel={`See all ${stays.length} stays`}
                    style={({ pressed }) => ({ width: 150, minHeight: 230, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.sageSoft : colors.card, alignItems: 'center', justifyContent: 'center', padding: 16, gap: 6 })}
                  >
                    <Text style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 36, color: colors.ink }}>{stays.length}</Text>
                    <Text variant="small" style={{ textAlign: 'center', color: colors.ink }}>
                      stays here
                    </Text>
                    <Text variant="link" style={{ marginTop: 6 }}>
                      See all →
                    </Text>
                  </Pressable>,
                ]
              : []),
          ]}
        />
      )}
    </View>
  );
}

/** How many stays the sideways row shows before "See all" (owner, Nov 2026: dozens of hotels for big places). */
const ROW_MAX = 8;

/** A row of spot cards that scrolls sideways (owner, Nov 2026: a scroll, not a long section). */
function Pinboard({ items }: { items: React.ReactNode[] }) {
  return <Row gap={12}>{items}</Row>;
}

/**
 * One hotel or restaurant on a place page (owner, 1 Dec 2026: "none of these colours mean anything"): every card the
 * same warm cream with a hairline border; the only colour is one small tag when it says something ("We think you'd like
 * it", "You loved this"). No photos until friends add their own.
 */
function SpotCard({
  icon,
  kind,
  name,
  lines,
  score,
  scoreTone,
  featured,
  tall,
  footer,
  a11y,
  quietLast = false,
  loved = false,
}: {
  icon: React.ReactNode;
  kind: string | null;
  name: string;
  lines: (string | null | undefined)[];
  score: number | null;
  scoreTone: 'olive' | 'stamp';
  featured?: boolean;
  tall?: boolean;
  footer?: string | null;
  a11y: string;
  /** The second line counts against it, so it's grey, not olive. */
  quietLast?: boolean;
  /** You marked it as loved: "♥ You loved this" instead of "We think you'd like it". */
  loved?: boolean;
}) {
  return (
    <View accessible accessibilityLabel={a11y} style={{ width: tall ? 200 : 180, minHeight: 230, borderRadius: radius.lg, backgroundColor: colors.card, padding: 14, paddingTop: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 30 }}>
        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.bg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
        {!!kind && (
          <Text variant="label" numberOfLines={1} style={{ fontSize: 10, flexShrink: 1 }}>
            {kind}
          </Text>
        )}
      </View>
      {(loved || featured) && (
        // One quiet tag, on its own line near the top so it never wraps beside the score stamp (owner, Nov 2026).
        <View style={{ alignSelf: 'flex-start', marginTop: 10, backgroundColor: colors.sageSoft, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 }}>
          <Text variant="tiny" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: colors.olive, fontFamily: fonts.sansSemiBold }}>
            {loved ? '♥ You loved this' : '✦ We think you’d like it'}
          </Text>
        </View>
      )}
      <Text numberOfLines={3} style={{ fontFamily: fonts.display, fontSize: 19, lineHeight: 23, color: colors.ink, marginTop: featured || loved ? 8 : 14 }}>
        {name}
      </Text>
      {lines.filter(Boolean).map((l, k) => (
        <Text key={k} variant="tiny" numberOfLines={2} style={{ marginTop: 4, color: k && !quietLast ? colors.olive : colors.muted }}>
          {l}
        </Text>
      ))}
      <View style={{ flex: 1 }} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 12, gap: 8 }}>
        <Text variant="tiny" numberOfLines={1} style={{ flex: 1, color: colors.accentText }}>
          {footer ?? ''}
        </Text>
        {score != null && <ScoreStamp score={score} size="sm" tone={scoreTone} label={`${formatScore(score)} out of 10`} />}
      </View>
    </View>
  );
}

/** The place a hotel, restaurant or thing to do is in, so it can be saved to a board under that place. */
export type SpotPlace = { name: string; country: string; slug: string };

/** A card with a small bookmark in its corner: save this spot to a board (under its place). */
function WithSave({ at, name, kind, onDark = false, children }: { at?: SpotPlace; name: string; kind: 'stay' | 'eat' | 'do' | 'gem'; onDark?: boolean; children: React.ReactNode }) {
  return (
    <View>
      {children}
      {!!at && (
        <Pressable
          onPress={() => router.push({ pathname: '/save', params: { place: name, country: at.country, slug: at.slug, kind, parent: at.name, parentSlug: at.slug } })}
          accessibilityRole="button"
          accessibilityLabel={`Save ${name} to a board`}
          hitSlop={6}
          style={({ pressed }) => ({
            position: 'absolute',
            top: 8,
            right: 8,
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: onDark ? 'rgba(255,255,255,0.15)' : colors.card,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <BookmarkIcon color={onDark ? colors.onDark : colors.ink} size={17} />
        </Pressable>
      )}
    </View>
  );
}

/**
 * Where to eat: a price filter (owner, 1 Dec 2026: £ / ££ / £££ / ££££, more than one at once, in the user's own
 * currency from each restaurant's stored level), then cards with what to order, the price level and your score.
 */
export function EatRow({ eats, at }: { eats: (PlaceDetail['eats'][number] & { /** Why it suits you (lib/recommend.ts). */ because?: string | null })[]; at?: SpotPlace }) {
  const [levels, setLevels] = useState<number[]>([]);
  const present = [1, 2, 3, 4].filter((l) => eats.some((e) => e.priceLevel === l));
  const shown = levels.length ? eats.filter((e) => e.priceLevel != null && levels.includes(e.priceLevel)) : eats;
  return (
    <View style={{ marginTop: 40 }}>
      <SectionHeader>Where to eat</SectionHeader>
      {present.length >= 2 && <PriceLevels present={present} chosen={levels} onChange={setLevels} shown={shown.length} total={eats.length} />}
      <Pinboard
        items={shown.map((e, i) => (
          <WithSave key={e.name} at={at} name={e.name} kind="eat">
            <SpotCard
              icon={<ForkIcon color={colors.olive} size={17} />}
              kind={priceLevelText(e.priceLevel)}
              name={e.name}
              lines={[e.what, e.because]}
              score={e.score}
              scoreTone="olive"
              tall={i % 3 === 1}
              footer={e.from ? `${e.from}’s pick` : null}
              a11y={[e.name, e.priceLevel ? PRICE_WORDS[e.priceLevel] : null, e.what, e.score != null ? `${formatScore(e.score)} out of 10` : null, e.from ? `from ${e.from}` : null].filter(Boolean).join(', ')}
            />
          </WithSave>
        ))}
      />
    </View>
  );
}

/**
 * The restaurants' price filter, laid out like the stays' price slider: what's chosen in serif with "3 of 5 places" on
 * the right, then small chips (All, £, ££ …) where you can pick more than one.
 */
function PriceLevels({ present, chosen, onChange, shown, total }: { present: number[]; chosen: number[]; onChange: (v: number[]) => void; shown: number; total: number }) {
  const label = chosen.length ? [...chosen].sort().map((l) => priceLevelText(l)).join(' and ') : 'Any price';
  const chip = (key: string, text: string, on: boolean, onPress: () => void, a11y: string) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={a11y}
      hitSlop={6}
      style={{ height: 32, minWidth: 44, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: on ? colors.action : colors.line, backgroundColor: on ? colors.action : colors.card, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ fontFamily: fonts.sansMedium, fontSize: 13, lineHeight: 17, color: on ? colors.onDark : colors.ink }}>{text}</Text>
    </Pressable>
  );
  return (
    <View style={{ paddingHorizontal: GUTTER, marginBottom: 16, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: colors.ink }} accessibilityLiveRegion="polite">
          {label}
        </Text>
        <Text variant="tiny">
          {shown} of {total} {total === 1 ? 'place' : 'places'}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {chip('all', 'All', !chosen.length, () => onChange([]), 'Any price')}
        {present.map((l) =>
          chip(String(l), priceLevelText(l) ?? '', chosen.includes(l), () => {
            const next = chosen.includes(l) ? chosen.filter((x) => x !== l) : [...chosen, l];
            onChange(next);
          }, PRICE_WORDS[l]),
        )}
      </View>
    </View>
  );
}

/** Things to do. A hidden gem gets the navy card. */
export function DoRow({ dos, at }: { dos: PlaceDetail['dos']; at?: SpotPlace }) {
  return (
    <View style={{ marginTop: 40 }}>
      <SectionHeader>Things to do</SectionHeader>
      <Row gap={12}>
        {dos.map((d) => (
          <WithSave key={d.name} at={at} name={d.name} kind={d.gem ? 'gem' : 'do'} onDark={d.gem}>
          <View
            accessible
            accessibilityLabel={[d.tag, d.name, d.what, d.from ? `${d.gem ? 'found by' : 'from'} ${d.from}` : null].filter(Boolean).join(', ')}
            style={{ width: 220, flex: 1, borderRadius: radius.lg, overflow: 'hidden', padding: 16, paddingRight: 44, backgroundColor: d.gem ? colors.ink : colors.card, borderWidth: d.gem ? 0 : 1, borderColor: colors.line }}
          >
            {!!photoForActivity(d) && <PhotoTile photo={photoForActivity(d)} shade={false} style={{ height: 120, marginTop: -16, marginLeft: -16, marginRight: -44, marginBottom: 12, borderRadius: 0 }} />}
            <Pill text={d.tag} bg={d.gem ? colors.stamp : tint(colors.stamp, 0.4)} />
            <Text variant="subheading" style={{ marginTop: 10, color: d.gem ? colors.onDark : colors.ink }}>
              {d.name}
            </Text>
            {!!d.what && (
              <Text variant="small" style={{ marginTop: 4, flex: 1, color: d.gem ? colors.onDark : colors.muted }}>
                {d.what}
              </Text>
            )}
            {!!d.from && (
              <Text variant="tiny" style={{ marginTop: 12, color: d.gem ? colors.onDark : colors.muted, opacity: d.gem ? 0.8 : 1 }}>
                {d.gem ? 'found by' : 'from'} {d.from}
              </Text>
            )}
          </View>
          </WithSave>
        ))}
      </Row>
    </View>
  );
}

/** "More about …": culture and top tips, folded away until tapped. */
export function MoreAbout({ name, detail, eat, todo }: { name: string; detail: PlaceDetail; eat?: React.ReactNode; todo?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  // Where to eat and things to do live in here too (owner, Nov 2026: keep the place page short). The culture
  // section was taken out to keep things simple (owner, Nov 2026); the data stays in placeDetails for matching.
  const parts = [eat ? 'Where to eat' : null, todo ? 'things to do' : null, detail.tips.length ? 'top tips' : null].filter(Boolean) as string[];
  if (!parts.length) return null;
  const summary = parts.join(', ').replace(/, ([^,]*)$/, ' and $1');
  const label = summary[0].toUpperCase() + summary.slice(1);
  return (
    <View style={{ marginTop: 28 }}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`More about ${name}: ${summary}`}
        style={{ marginHorizontal: GUTTER, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, paddingHorizontal: 18, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}
      >
        <View style={{ flex: 1 }}>
          <Text variant="subheading">More about {name}</Text>
          <Text variant="small">{label}</Text>
        </View>
        <Text style={{ fontFamily: fonts.sans, fontSize: 26, color: colors.accent, transform: [{ rotate: open ? '45deg' : '0deg' }] }}>+</Text>
      </Pressable>
      {open && (
        <View>
          {eat}
          {todo}
          {detail.tips.length > 0 && (
            <View style={{ marginTop: 28 }}>
              <SectionHeader>Top tips</SectionHeader>
              <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
                {detail.tips.map((t, i) => (
                  <View key={t.tip} style={{ flexDirection: 'row', gap: 12, borderRadius: radius.lg, padding: 16, backgroundColor: tint(colors.sage, 0.25), borderWidth: 1, borderColor: colors.line }}>
                    <Text style={{ fontFamily: fonts.display, fontSize: 20, lineHeight: 22, color: colors.olive }}>{i + 1}</Text>
                    <View style={{ flex: 1 }}>
                      <Text variant="small" style={{ color: colors.ink }}>
                        {t.tip}
                      </Text>
                      {!!t.from && (
                        <Text variant="tiny" style={{ marginTop: 6 }}>
                          from {t.from}
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

/** Friends who've been, for the score card's friends strip: who, their face, score and a short quote. */
export type FriendsAtPlace = {
  /** Every friend who's been, once each, and whether they'd go back. */
  people: { who: string; face: PlaceDetail['said'][number]['face']; back: boolean | null }[];
  /** "2 friends would go back" (lib/friendTrips goBackLine), counted from `people`. */
  line: string;
  onOpen: () => void;
};

/**
 * Under the buttons once a place is on Want to go (owner, Nov 2026: "a small, polished row, not a line of coloured text"):
 * two empty avatar circles, "Going with someone?" and a small Invite button, on one line even on small phones.
 */
export function InviteRow({ place, onInvite }: { place: string; onInvite: () => void }) {
  return (
    <Pressable
      onPress={onInvite}
      accessibilityRole="button"
      accessibilityLabel={`Going with someone? Invite people to ${place} with you`}
      style={({ pressed }) => ({ marginHorizontal: GUTTER, marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 12, paddingRight: 8, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.card : colors.bg })}
    >
      <View style={{ flexDirection: 'row' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {[0, 1].map((i) => (
          <View key={i} style={{ width: 26, height: 26, borderRadius: 13, marginLeft: i ? -8 : 0, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.sage, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
            {i === 1 && <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 14, lineHeight: 16, color: colors.olive }}>+</Text>}
          </View>
        ))}
      </View>
      <Text variant="small" style={{ flex: 1, color: colors.ink }} numberOfLines={1}>
        Going with someone?
      </Text>
      <View style={{ borderRadius: radius.pill, borderWidth: 1, borderColor: colors.action, paddingHorizontal: 14, paddingVertical: 6 }}>
        <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 13, lineHeight: 16, color: colors.action }}>Invite</Text>
      </View>
    </Pressable>
  );
}

/**
 * A reason, short enough to share one line with another ("Like Positano on your Want to go list" → "Like Positano").
 * The full wording is in "How we worked this out" (tap the score).
 */
/**
 * How the score card's top row fits (rough text widths: Fraunces SemiBold 18 ≈ 10.5 a letter, DM Sans Medium 12 ≈ 6.4):
 * 'inline' = faces and "2 of 3 would go back ›" on one line; 'stacked' = the count on two lines under the faces;
 * 'small' = stacked with the small stamp (the smallest phones).
 */
function scoreCardFit(title: string, short: string | null, faces: number): 'inline' | 'stacked' | 'small' {
  if (!short) return 'inline';
  const room = (stamp: number, gaps: number) => appWidth() - GUTTER * 2 - 28 - stamp - gaps * 2 - title.length * 10.5;
  const facesW = 18 + (faces - 1) * 12 + 3;
  const inline = facesW + 6 + short.length * 6.4 + 13;
  const stacked = Math.max(facesW + 14, ...twoLines(short).split('\n').map((l) => l.length * 6.4));
  if (inline <= room(58, 12)) return 'inline';
  if (stacked <= room(58, 12)) return 'stacked';
  return 'small';
}

/** The short count on two tidy lines for small phones: "2 of 3" / "would go back", "1 would" / "go back". */
function twoLines(short: string) {
  const of = short.match(/^(\d+ of \d+) (would go back)$/);
  if (of) return `${of[1]}\n${of[2]}`;
  return short.replace(/^(\d+ would) (go back)$/, '$1\n$2');
}

/** At most three small overlapping faces (owner, 4 Dec 2026: no "+5"; the words give the count). */
function Faces({ people }: { people: FriendsAtPlace['people'] }) {
  return (
    <View style={{ flexDirection: 'row' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {people.slice(0, 3).map((p, i) => (
        <View key={p.who} style={{ marginLeft: i ? -6 : 0, borderRadius: 11, borderWidth: 1.5, borderColor: colors.cream }}>
          <Avatar face={p.face} name={p.who} size={18} />
        </View>
      ))}
    </View>
  );
}

/**
 * Your score card on a place page (owner, 30 Nov 2026: "tighten it right up"; 4 Dec 2026: about one line high). The
 * score stamp, "Your score" beside it, and, top right, the friends who've been as small faces and a short count ("1 would
 * go back", lib/friendTrips `goBackShort`; tap for every review; hidden when no friend has been). Tapping the stamp (or
 * "Your score") opens "How we worked this out": why (the reasons) and the score's parts. No ⓘ and no "Why 9.5?" link
 * (owner removed both, 4 Dec 2026). Friends' own scores don't show here.
 */
export function YourScore({ result, note, known = true, friends }: { result: PlaceResult; note: string; /** False until we know anything about your taste. */ known?: boolean; friends?: FriendsAtPlace | null }) {
  const [open, setOpen] = useState(false);
  // Not "You gave it 9.0" (the stamp says it), nor a friend's score ("Sophie gave it 8.7"): friends' scores don't show here.
  const reasons = result.reasons.filter((r) => !/^[A-Z][\w’'-]*( \(example\))? gave it \d/.test(r));
  const b = result.breakdown;
  const from =
    b.base == null
      ? `No ratings yet, so it starts at ${formatScore(b.start)}`
      : `Travellers rate it ${formatScore(b.base)}, so it starts at ${formatScore(b.start)}`;
  const been = result.yours != null;
  const title = been ? 'Your rating' : known ? 'Your score' : 'Traveller score';
  const people = friends?.people ?? [];
  const short = goBackShort(people);
  const score = formatScore(result.score);
  const toggle = () => setOpen((o) => !o);
  // Laid out to fit (owner, 4 Dec 2026: the friends must never run into "Your score"): faces and count on one line
  // when that fits beside the title; else the count on two lines under the faces; else that with a smaller stamp.
  const fit = scoreCardFit(title, short, Math.min(people.length, 3));
  const narrow = fit !== 'inline';

  return (
    <Card tone="cream" style={{ marginHorizontal: GUTTER, marginTop: -30, paddingHorizontal: 14, paddingVertical: 12, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: fit === 'small' ? 10 : 12 }}>
        <Pressable
          onPress={toggle}
          accessibilityRole="button"
          accessibilityLabel={`${title} ${score} out of 10. How we worked this out`}
          accessibilityState={{ expanded: open }}
          hitSlop={6}
          style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
        >
          <ScoreStamp score={result.score} size={fit === 'small' ? 'sm' : 'md'} label={title} />
        </Pressable>
        {/* Tapping "Your score" opens the same explanation as the stamp (owner, 4 Dec 2026: no "Why 9.5?" link). */}
        <Pressable onPress={toggle} accessible={false} style={{ flex: 1, minWidth: 0, alignSelf: 'stretch', justifyContent: 'center' }}>
          <Text variant="subheading" style={{ lineHeight: 22 }}>
            {title}
          </Text>
        </Pressable>
        {friends && short && (
          <Pressable
            onPress={friends.onOpen}
            accessibilityRole="button"
            accessibilityLabel={`${friends.line}. See what friends said`}
            hitSlop={8}
            style={({ pressed }) => ({ alignSelf: 'flex-start', flexShrink: 0, flexDirection: narrow ? 'column' : 'row', alignItems: narrow ? 'flex-end' : 'center', gap: narrow ? 3 : 6, opacity: pressed ? 0.6 : 1 })}
          >
            {narrow ? (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <Faces people={people} />
                  <ChevronIcon color={colors.muted} size={11} strokeWidth={2.2} />
                </View>
                <Text variant="tiny" style={{ textAlign: 'right', color: colors.ink, fontFamily: fonts.sansMedium }}>
                  {twoLines(short)}
                </Text>
              </>
            ) : (
              <>
                <Faces people={people} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                  <Text variant="tiny" style={{ color: colors.ink, fontFamily: fonts.sansMedium }}>
                    {short}
                  </Text>
                  <ChevronIcon color={colors.muted} size={11} strokeWidth={2.2} />
                </View>
              </>
            )}
          </Pressable>
        )}
      </View>

      {/* How we worked this out: why, then where the score starts and what moves it. */}
      {open && (
        <View style={{ gap: 10 }}>
          {reasons.length > 0 && (
            <View style={{ gap: 4 }}>
              {reasons.map((r) => (
                <Text key={r} variant="small" style={{ color: colors.olive }}>
                  ✦ {r}
                </Text>
              ))}
            </View>
          )}
          <Text variant="small" style={{ color: colors.ink }}>
            {/* (For someone new, the note under it says how these become theirs.) */}
            {been ? 'This is your own score.' : b.parts.length ? `${from}, and these move it:` : `${from}.`}
          </Text>
          {/* Each piece of evidence with its points (lib/match.ts scorePlace; weights in lib/recWeights.ts). */}
          {!been && (
            <View style={{ gap: 4 }}>
              {b.parts.map((p) => (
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
            </View>
          )}
          <Text variant="tiny">{been ? note : `Scores level off above 8.6, so a 9.5 means you’ll love it. ${note}`}</Text>
        </View>
      )}
    </Card>
  );
}

/** The map key's sections, in order (hidden gems sit with things to do). */
const MAP_SECTIONS = [
  { kind: 'Stay', label: 'Where to stay', chip: 'Stay' },
  { kind: 'Eat', label: 'Where to eat', chip: 'Eat' },
  { kind: 'Do', label: 'Things to do', chip: 'Do' },
] as const;
type MapFilter = (typeof MAP_SECTIONS)[number]['kind'];

/** How tall the card over the map is, so a picked spot glides into the part of the map you can still see. */
const MAP_CARD_H = 112;

/** Opens a spot in the phone's own maps app (Apple Maps on iPhone), where it really is. */
function openInMaps(name: string, pos: [number, number]) {
  const q = encodeURIComponent(name);
  const url = Platform.OS === 'ios' ? `https://maps.apple.com/?q=${q}&ll=${pos[0]},${pos[1]}` : `https://www.google.com/maps/search/?api=1&query=${q}&center=${pos[0]},${pos[1]}`;
  Linking.openURL(url).catch(() => {});
}

/**
 * "On the map" (owner, 1 Dec 2026: "I can't easily see where the recommended places are"): Stay / Eat / Do, one at a time
 * (owner, 1 Dec 2026: no "All", so the map stays clean; starts on Stay; a kind with nothing in it isn't offered); the real map (Apple Maps on iPhone, light) framed on every spot, with pins
 * that show what each spot is (bed, fork, star) and its number from the list underneath, clusters that split as you
 * zoom, and a small card when you tap one (name, kind, your score, photo, a way to open it). Tapping a spot in the list
 * picks it on the map, and the other way round. "Full screen" opens the same map big, with "Where are you staying?".
 * Spots without a known position stay in the list, marked "Not on the map".
 */
export function PlaceMapSection({ slug, name }: { slug: string; name: string }) {
  const taste = useTaste();
  const screen = Dimensions.get('window');
  const width = Math.min(screen.width, MAX_WIDTH);
  const bigHeight = Math.round(Math.max(width * 0.8, screen.height * 0.5));
  const [open, setOpen] = useState(false);
  // Full screen: typing "Where are you staying?" brings up the keyboard, which would cover the box under the big map, so
  // the sheet makes room for it and the map shrinks while it's up (overnight audit 2, Dec 2026).
  const sheetRoot = useRef<ComponentRef<typeof View>>(null);
  const overlap = useKeyboardOverlap(sheetRoot);
  const [picked, setPicked] = useState<number | null>(null);
  const [filter, setFilter] = useState<MapFilter>('Stay');
  const [shownAll, setShownAll] = useState<Set<string>>(() => new Set());
  const [typed, setTyped] = useState('');
  const [focus, setFocus] = useState<{ n: number | null; key: number }>({ n: null, key: 0 });
  const [lastStay, setLastStay] = useState<number | null>(null);
  const map = placeMaps[slug];
  const d = placeDetails[slug];

  // Ranked (owner, Nov 2026): the key is in sections (stay, eat, do), each best for you first, and the pins are numbered
  // in that order, so 1 is your best stay and the numbers read top to bottom.
  const scored = (map?.pins ?? []).map((p) => {
    const section = p.kind === 'Stay' ? 'Stay' : p.kind === 'Eat' ? 'Eat' : 'Do';
    const { score } = taste.forItem({ slug, kind: section, name: p.name, friends: '' });
    const stayRow = d?.stays.find((x) => x.name === p.name);
    const eatRow = d?.eats.find((x) => x.name === p.name);
    const doRow = d?.dos.find((x) => x.name === p.name);
    const photo = stayRow?.photo ?? eatRow?.photo ?? (doRow ? photoForActivity(doRow) : null) ?? null;
    return { ...p, section, score, photo, pos: pinPosition(slug, p), hasPage: !!stayRow };
  });
  const spots = MAP_SECTIONS.flatMap((sec) => scored.filter((s) => s.section === sec.kind).sort((a, b) => b.score - a.score)).map((s, i) => ({ ...s, n: i + 1 }));
  // The kinds this place has; the chosen one, or the first there is (a place with no stays opens on Eat).
  const kinds = MAP_SECTIONS.map((sec) => sec.kind).filter((k) => spots.some((s) => s.section === k));
  const cat: MapFilter = kinds.includes(filter) ? filter : (kinds[0] ?? 'Stay');
  const inFilter = (s: (typeof spots)[number]) => s.section === cat;
  const onMap: MapSpot[] = spots.filter((s) => s.pos && inFilter(s)).map((s) => ({ n: s.n, name: s.name, kind: s.kind, pos: s.pos! }));

  // "Where are you staying?": typing picks the stay on the map once only one matches.
  const stays = spots.filter((p) => p.kind === 'Stay');
  const q = plainName(typed);
  const matches = q.length >= 2 ? stays.filter((s) => plainName(s.name).includes(q)) : [];
  const stayPin = matches.length === 1 ? matches[0] : (stays.find((s) => plainName(s.name) === q) ?? null);
  const stay = stayPin?.n ?? null;
  if (stay !== lastStay) {
    setLastStay(stay);
    setPicked(stay);
    if (stay != null) setFilter('Stay');
    setFocus((f) => ({ n: stay, key: f.key + 1 }));
  }
  if (!map) return null;

  const top = [...spots].sort((a, b) => b.score - a.score)[0]?.n;

  // Everything else on the map, nearest your stay first.
  const nearby = stayPin?.pos
    ? spots
        .filter((s) => s.kind !== 'Stay' && s.pos)
        .map((s) => ({ ...s, dist: kmBetween(s.pos!, stayPin.pos!) }))
        .sort((a, b) => a.dist - b.dist)
    : [];
  // Straight-line distance in words (owner, Nov 2026), now from real positions: about 15 minutes' walk is "Right nearby".
  const howFar = (km: number) => `${km < 1.2 ? 'Right nearby' : km < 6 ? 'A short way' : 'Further out'} · ${km < 1 ? `${Math.max(100, Math.round(km * 10) * 100)} m` : `${km < 10 ? km.toFixed(1) : Math.round(km)} km`}`;

  /** Pick a spot (from the map or the list): it's highlighted in both and the map glides to it. Again to let go. */
  const choose = (n: number, fromList = false) => {
    const next = fromList && picked === n ? null : n;
    setPicked(next);
    const s = spots.find((x) => x.n === n);
    if (next != null && s && !inFilter(s)) setFilter(s.section as MapFilter);
    if (next != null && s?.pos) setFocus((f) => ({ n: next, key: f.key + 1 }));
  };
  const chooseFilter = (f: MapFilter) => {
    setFilter(f);
    const s = spots.find((x) => x.n === picked);
    if (s && s.section !== f) setPicked(null);
  };

  const chosen = spots.find((s) => s.n === picked) ?? null;
  // Others on the very same spot (two restaurants in one building): listed on the card.
  const alsoHere = chosen?.pos ? spots.filter((s) => s.n !== chosen.n && s.pos && kmBetween(s.pos, chosen.pos!) < 0.04) : [];

  // Stay / Eat / Do as one segmented control (owner, 1 Dec 2026): the chosen kind in olive, the others quiet.
  const chips = kinds.length > 1 && (
    <View accessibilityRole="tablist" accessibilityLabel="What to show on the map" style={{ marginHorizontal: GUTTER, flexDirection: 'row', padding: 3, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, backgroundColor: colors.card }}>
      {kinds.map((f) => {
        const count = spots.filter((s) => s.section === f).length;
        const on = cat === f;
        const sec = MAP_SECTIONS.find((s) => s.kind === f)!;
        return (
          <Pressable
            key={f}
            onPress={() => chooseFilter(f)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${sec.label}, ${count}`}
            hitSlop={{ top: 4, bottom: 4 }}
            style={({ pressed }) => ({ flex: 1, height: 36, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: on ? colors.action : 'transparent', opacity: pressed && !on ? 0.6 : 1 })}
          >
            <KindIcon kind={f} color={on ? colors.onDark : colors.olive} size={15} />
            <Text style={{ fontFamily: on ? fonts.sansSemiBold : fonts.sansMedium, fontSize: 14, lineHeight: 18, color: on ? colors.onDark : colors.ink }}>{sec.chip}</Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 12, lineHeight: 18, color: on ? colors.onDark : colors.muted }}>{count}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  // The small card over the bottom of the map: photo (or the kind's icon), kind, name, your score and a way in.
  const card = chosen && (
    <View
      accessibilityLiveRegion="polite"
      style={{ position: 'absolute', left: 10, right: 10, bottom: 10, minHeight: MAP_CARD_H - 10, backgroundColor: colors.bg, borderRadius: radius.lg, padding: 10, flexDirection: 'row', gap: 12, alignItems: 'center', shadowColor: colors.ink, shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 5 }}
    >
      <View style={{ width: width < 360 ? 52 : 72, height: width < 360 ? 52 : 72, borderRadius: radius.md, overflow: 'hidden', backgroundColor: tint(kindOf(chosen.kind).colour, 0.14), alignItems: 'center', justifyContent: 'center' }}>
        {chosen.photo ? <PhotoFill photo={chosen.photo} label={chosen.name} /> : <KindBadge kind={chosen.kind} size={width < 360 ? 28 : 36} />}
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <KindBadge kind={chosen.kind} n={chosen.n} size={18} />
          <Text variant="label" numberOfLines={1} style={{ fontSize: 10, flexShrink: 1 }}>
            {chosen.kind === 'Stay' ? 'Where to stay' : chosen.kind === 'Eat' ? 'Where to eat' : chosen.kind === 'Hidden gem' ? 'Hidden gem' : 'Thing to do'}
            {chosen.n === top ? ' · ✦ Top pick' : ''}
          </Text>
        </View>
        <Text numberOfLines={2} style={{ fontFamily: fonts.display, fontSize: 16, lineHeight: 20, color: colors.ink }}>
          {chosen.name}
        </Text>
        {chosen.hasPage ? (
          <Pressable
            onPress={() => {
              setOpen(false);
              router.push({ pathname: '/stay/[slug]', params: { slug, name: chosen.name } });
            }}
            accessibilityRole="link"
            accessibilityLabel={`See ${chosen.name}: prices and details`}
            hitSlop={8}
          >
            <Text variant="link">See the stay →</Text>
          </Pressable>
        ) : chosen.pos ? (
          <Pressable onPress={() => openInMaps(chosen.name, chosen.pos!)} accessibilityRole="link" accessibilityLabel={`Open ${chosen.name} in Maps`} hitSlop={8}>
            <Text variant="link">Open in Maps →</Text>
          </Pressable>
        ) : null}
        {alsoHere.length > 0 && (
          // Each one its own button, so they can be tapped (and read out) one by one, and none is cut off (overnight audit 2).
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 2 }}>
            <Text variant="tiny" style={{ color: colors.muted }}>
              Same spot:
            </Text>
            {alsoHere.map((s) => (
              <Pressable key={s.n} onPress={() => choose(s.n)} accessibilityRole="button" accessibilityLabel={`Also here: ${s.name}`} hitSlop={8} style={{ maxWidth: '100%' }}>
                <Text variant="tiny" numberOfLines={1} style={{ color: colors.accentText }}>
                  {s.n}. {s.name}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
      <View style={{ alignSelf: 'stretch', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Pressable onPress={() => setPicked(null)} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10}>
          <CloseIcon color={colors.muted} size={16} />
        </Pressable>
        <ScoreStamp score={chosen.score} size="sm" label={`Your score for ${chosen.name}: ${formatScore(chosen.score)}`} />
      </View>
    </View>
  );

  const mapBox = (w: number, h: number) => (
    <View style={{ width: w, height: h }}>
      <AreaMap
        slug={slug}
        name={name}
        width={w}
        height={h}
        spots={onMap}
        selected={picked}
        stay={open ? stay : null}
        focus={focus}
        onPin={(n) => choose(n)}
        onMapPress={() => setPicked(null)}
        bottomInset={chosen ? MAP_CARD_H : 0}
      />
      {/* This kind has places, but none we can put on the map (a tea ceremony, a ski day): say so, not an empty map. */}
      {!onMap.length && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ backgroundColor: colors.bg, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
            <Text variant="small" style={{ color: colors.ink }}>
              {{ Stay: 'These stays', Eat: 'These places to eat', Do: 'These things to do' }[cat]} aren’t on the map yet
            </Text>
          </View>
        </View>
      )}
      {card}
    </View>
  );

  const row = (s: (typeof spots)[number], extra?: string) => {
    const on = picked === s.n;
    const k = kindOf(s.kind);
    const sub = [extra, s.kind === 'Hidden gem' ? 'Hidden gem' : null, s.n === top ? '✦ Top pick for you' : null, s.pos ? null : 'Not on the map'].filter(Boolean).join(' · ');
    return (
      <Pressable
        key={s.n}
        onPress={() => choose(s.n, true)}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`${s.n}. ${s.name}, ${s.kind}${sub ? `, ${sub}` : ''}, ${formatScore(s.score)} out of 10.${s.pos ? ' Show it on the map' : ''}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, paddingHorizontal: 8, marginHorizontal: -8, borderRadius: radius.md, backgroundColor: on ? tint(k.colour, 0.14) : 'transparent' }}
      >
        <View style={{ width: 46, alignItems: 'flex-start' }}>
          <KindBadge kind={s.kind} n={s.n} size={24} />
        </View>
        {/* The name leads; a small line only when it adds something; the score sits quietly on the right. */}
        <View style={{ flex: 1, gap: 1 }}>
          <Text variant="strong" numberOfLines={2} style={{ fontSize: 15 }}>
            {s.name}
          </Text>
          {!!sub && <Text style={{ fontFamily: fonts.sans, fontSize: 13, lineHeight: 17, color: colors.muted }}>{sub}</Text>}
        </View>
        <Text style={{ fontFamily: on ? fonts.sansBold : fonts.sansMedium, fontSize: 14, color: on ? colors.ink : colors.muted, fontVariant: ['tabular-nums'] }}>{formatScore(s.score)}</Text>
      </Pressable>
    );
  };

  // Each section starts with its best three and "See all" (owner, Nov 2026: long cards were hard to read). A spot you
  // picked always shows. The chips choose which sections show.
  const key = (
    <View style={{ gap: 4 }}>
      {MAP_SECTIONS.filter((sec) => sec.kind === cat).map((sec, si) => {
        const inSection = spots.filter((s) => s.section === sec.kind);
        if (!inSection.length) return null;
        const all = shownAll.has(sec.kind);
        const visible = inSection.filter((s, i) => all || i < 3 || s.n === picked);
        return (
          <View key={sec.kind} style={{ paddingTop: si ? 14 : 2, borderTopWidth: si ? StyleSheet.hairlineWidth : 0, borderTopColor: colors.line, marginTop: si ? 6 : 0 }}>
            <Text variant="label" style={{ color: colors.ink, marginBottom: 2 }}>
              {sec.label}
            </Text>
            {visible.map((s) => row(s))}
            {inSection.length > 3 && (
              <Pressable
                onPress={() => setShownAll((prev) => { const next = new Set(prev); if (all) next.delete(sec.kind); else next.add(sec.kind); return next; })}
                accessibilityRole="button"
                accessibilityLabel={all ? `Show fewer: ${sec.label}` : `See all ${inSection.length}: ${sec.label}`}
                hitSlop={8}
                style={{ paddingVertical: 8 }}
              >
                <Text variant="link">{all ? 'Show fewer' : `See all ${inSection.length}`}</Text>
              </Pressable>
            )}
          </View>
        );
      })}
    </View>
  );

  const pageW = width - GUTTER * 2 - 2;
  return (
    <View style={{ marginTop: 40 }}>
      <SectionHeader action="Full screen" onAction={() => setOpen(true)}>
        On the map
      </SectionHeader>
      <View style={{ marginBottom: 12 }}>{chips}</View>
      <Card style={{ marginHorizontal: GUTTER, overflow: 'hidden' }}>
        {/* The real map, right here: pinch to zoom, drag to look around, tap a pin for its card. */}
        {!open && mapBox(pageW, Math.round(pageW * 0.95))}
        <View style={{ paddingHorizontal: 18, paddingVertical: 14 }}>{key}</View>
      </Card>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <View ref={sheetRoot} style={{ flex: 1, backgroundColor: colors.bg, paddingBottom: overlap }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: GUTTER, paddingTop: 18, paddingBottom: 10 }}>
            <Text variant="heading" numberOfLines={1} style={{ flexShrink: 1 }}>
              {name}
            </Text>
            <Pressable onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Close the map" hitSlop={10}>
              <Text variant="link">Done</Text>
            </Pressable>
          </View>
          <View style={{ paddingBottom: 10 }}>{chips}</View>
          {open && mapBox(width, overlap ? Math.max(140, bigHeight - overlap) : bigHeight)}
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 14, paddingBottom: 40, gap: 12 }}>
            {stays.length > 0 && (
              <View style={{ gap: 8 }}>
                <Text variant="label">Where are you staying?</Text>
                <Input value={typed} onChangeText={setTyped} placeholder="Type the name of your stay" accessibilityLabel="Where are you staying?" autoCorrect={false} />
                {q.length >= 2 && matches.length === 0 && !stayPin && <Text variant="small">We can’t find that on this map yet. Try another name.</Text>}
                {matches.length > 1 && !stayPin && <Text variant="small">Keep typing to narrow it down.</Text>}
              </View>
            )}
            {stayPin ? (
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text variant="strong">Near {stayPin.name}</Text>
                  <Pressable onPress={() => setTyped('')} accessibilityRole="button" hitSlop={8}>
                    <Text variant="link">Show everything</Text>
                  </Pressable>
                </View>
                {nearby.map((s) => row(s, howFar(s.dist)))}
              </View>
            ) : (
              key
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

/** Lower case without accents or extra spaces, for matching typed names. */
function plainName(s: string) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
