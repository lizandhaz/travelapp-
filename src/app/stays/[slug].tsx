import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { SearchIcon } from '@/components/Icons';
import { PriceSlider } from '@/components/place';
import { ScoreStamp } from '@/components/ScoreStamp';
import { Text } from '@/components/Text';
import { BackButton, Chip, Input, PageTitle, Screen } from '@/components/ui';
import { colors, fonts, GUTTER } from '@/constants/theme';
import { hotelInfo } from '@/lib/hotels';
import { parseStaySub } from '@/lib/placeFeatures';
import { rankStays, type RankedStay } from '@/lib/rankedStays';
import { getPlace } from '@/lib/sample';
import { formatScore } from '@/lib/score';
import { stayMatchRank } from '@/lib/stayQuery';
import { useTaste } from '@/lib/taste';
import NotFound from '../+not-found';

/** Style filters: what each one keeps. */
const FILTERS: { key: string; label: string; keep: (s: RankedStay, price: number | null) => boolean }[] = [
  { key: 'luxury', label: 'Luxury', keep: (s, p) => (info(s, p).tier ?? 0) >= 4 },
  { key: 'boutique', label: 'Boutique', keep: (s, p) => info(s, p).styles.includes('boutique') },
  { key: 'design', label: 'Design', keep: (s, p) => info(s, p).styles.includes('design') },
  { key: 'family', label: 'Family', keep: (s, p) => info(s, p).styles.includes('family') },
  { key: 'allinclusive', label: 'All-inclusive', keep: (s, p) => info(s, p).styles.includes('allinclusive') },
  { key: 'villas', label: 'Villas', keep: (s, p) => info(s, p).styles.includes('villas') || /villa/i.test(s.type) },
  { key: 'value', label: 'Good value', keep: (_s, p) => p != null && p < 150 },
];
const info = (s: RankedStay, priceFrom: number | null) => hotelInfo({ name: s.name, type: s.type, priceFrom, styles: s.styles, tier: s.tier });

/**
 * Every place to stay in a place (owner, Nov 2026: "show a lot more hotels… make sure the price slider still works with
 * many more"): opened from "See all" at the end of Where to stay. A search box, style filters, the same price slider,
 * then every stay best for you first (hotels you love at the top), each opening its own page.
 */
export default function AllStays() {
  const { slug, max } = useLocalSearchParams<{ slug: string; max?: string }>();
  const taste = useTaste();
  const place = getPlace(slug);
  const [maxPrice, setMaxPrice] = useState<number | null>(max ? Number(max) || null : null);
  const [filter, setFilter] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  if (!place) return <NotFound />;

  const all = rankStays(taste, slug);
  const priced = all.map((s) => parseStaySub(s.sub).priceFrom);
  const known = priced.filter((p): p is number => p != null);
  const keep = FILTERS.find((f) => f.key === filter)?.keep;
  const shown = all.filter((s, i) => {
    const p = priced[i];
    if (maxPrice != null && (p == null || p > maxPrice)) return false;
    if (keep && !keep(s, p)) return false;
    if (query.trim().length >= 2 && stayMatchRank(query, { name: s.name, where: s.area ?? '' }) == null) return false;
    return true;
  });

  return (
    <Screen keyboard keyboardShouldPersistTaps="handled">
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 12 }}>
        <BackButton />
      </View>
      <PageTitle label={place.name}>
        <AccentTitle before="Where to" accent="stay" />
      </PageTitle>

      <View style={{ paddingHorizontal: GUTTER, marginBottom: 12 }}>
        <Input value={query} onChangeText={setQuery} placeholder="Search hotels here" accessibilityLabel={`Search places to stay in ${place.name}`} autoCorrect={false} icon={<SearchIcon color={colors.muted} />} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 8, paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
        <Chip label="All" selected={filter == null} onPress={() => setFilter(null)} />
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(filter === f.key ? null : f.key)} />
        ))}
      </ScrollView>
      {new Set(known).size >= 2 && <PriceSlider prices={known} value={maxPrice} onChange={setMaxPrice} shown={shown.length} total={all.length} />}

      {/* A clean list with thin lines between hotels, not a bordered box around each of dozens (overnight audit). */}
      <View style={{ paddingHorizontal: GUTTER, paddingBottom: 40 }}>
        {shown.length === 0 && (
          <Text variant="small" style={{ paddingVertical: 12 }}>
            No stays match. Try another filter, or slide the price right.
          </Text>
        )}
        {shown.map((s, i) => (
          <StayLine key={s.name} stay={s} slug={slug} first={i === 0} />
        ))}
        {maxPrice != null && all.some((_, i) => priced[i] == null) && (
          <Text variant="tiny" style={{ marginTop: 4 }}>
            Stays without a price yet only show at “Any price”.
          </Text>
        )}
      </View>
    </Screen>
  );
}

function StayLine({ stay: s, slug, first }: { stay: RankedStay; slug: string; first: boolean }) {
  const { priceFrom } = parseStaySub(s.sub);
  const bits = [s.type, s.stars ? '★'.repeat(s.stars) : null, s.area, priceFrom != null ? `from £${priceFrom}` : s.custom ? 'Added by you' : 'Price to check'].filter(Boolean);
  const friend = s.sub?.match(/·\s*([A-Z][\w'-]*) stayed/)?.[1];
  return (
    <Pressable
      disabled={s.custom}
      onPress={() => router.push({ pathname: '/stay/[slug]', params: { slug, name: s.name } })}
      accessibilityRole="link"
      accessibilityLabel={[s.name, s.loved ? 'You loved this' : null, bits.map((x) => (/^★+$/.test(x ?? '') ? `${x!.length} stars` : x)).join(', '), s.because, s.score != null ? `${formatScore(s.score)} out of 10` : null].filter(Boolean).join('. ')}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: first ? 0 : 1, borderTopColor: colors.line, opacity: pressed ? 0.6 : 1 })}
    >
      <View style={{ flex: 1, gap: 3 }}>
        {s.loved ? (
          <Text variant="tiny" style={{ color: colors.accentDeep, fontFamily: fonts.sansSemiBold }}>
            ♥ You loved this
          </Text>
        ) : s.featured ? (
          <Text variant="tiny" style={{ color: colors.olive, fontFamily: fonts.sansSemiBold }}>
            ✦ We think you’d like it
          </Text>
        ) : null}
        <Text numberOfLines={2} style={{ fontFamily: fonts.display, fontSize: 18, lineHeight: 22, color: colors.ink }}>
          {s.name}
        </Text>
        <Text variant="tiny" numberOfLines={2}>
          {bits.join(' · ')}
          {friend ? ` · ${friend} stayed` : ''}
        </Text>
        {!!s.because && (
          <Text variant="tiny" numberOfLines={2} style={{ color: s.against ? colors.muted : colors.olive }}>
            {s.because}
          </Text>
        )}
      </View>
      {s.score != null && <ScoreStamp score={s.score} size="sm" label={`${formatScore(s.score)} out of 10`} />}
    </Pressable>
  );
}
