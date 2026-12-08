import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts, GUTTER, radius } from '@/constants/theme';
import type { NameHit } from '@/lib/placeSearch';
import { getPlace } from '@/lib/sample';
import { BedIcon, ForkIcon, PinIcon, SearchIcon } from './Icons';
import { PhotoFill } from './Photo';
import { Text } from './Text';

/**
 * Explore's search results by name (owner, 1 Dec 2026): each row is what it is and where ("Sardinia · Island, Italy",
 * "Cagliari · City, Sardinia", "Forte Village · Hotel, Sardinia"), grouped under small headings when there's more than
 * one kind, best group first. Destinations and towns open the destination, a hotel opens its own page, a restaurant its
 * destination.
 */
const GROUPS: { id: 'dest' | 'hotel' | 'restaurant'; label: string; max: number; has: (h: NameHit) => boolean }[] = [
  { id: 'dest', label: 'Destinations', max: 6, has: (h) => h.kind === 'place' || h.kind === 'town' },
  { id: 'hotel', label: 'Hotels and places to stay', max: 4, has: (h) => h.kind === 'hotel' },
  { id: 'restaurant', label: 'Restaurants', max: 3, has: (h) => h.kind === 'restaurant' },
];

export function openHit(h: NameHit) {
  if (h.kind === 'hotel') router.push({ pathname: '/stay/[slug]', params: { slug: h.slug, name: h.name } });
  else router.push(`/place/${h.slug}`);
}

export function SearchResults({ hits, onOpen, labelled = false }: { hits: NameHit[]; onOpen: (h: NameHit) => void; labelled?: boolean }) {
  const groups = GROUPS.map((g) => ({ ...g, items: hits.filter(g.has).slice(0, g.max) }))
    .filter((g) => g.items.length)
    .sort((a, b) => b.items[0].score - a.items[0].score);
  // Headings when there's more than one kind (or People sit above, `labelled`).
  const headings = labelled || groups.length > 1;
  return (
    <View style={{ paddingHorizontal: GUTTER, gap: 14 }}>
      {groups.map((g) => (
        <View key={g.id}>
          {headings && (
            <Text variant="label" style={{ marginBottom: 4 }}>
              {g.label}
            </Text>
          )}
          {g.items.map((h, i) => (
            <HitRow key={`${h.kind}-${h.slug}-${h.name}`} hit={h} first={i === 0} onPress={() => onOpen(h)} />
          ))}
        </View>
      ))}
    </View>
  );
}

function HitRow({ hit, first, onPress }: { hit: NameHit; first: boolean; onPress: () => void }) {
  const photo = hit.kind === 'place' ? (getPlace(hit.slug)?.photo ?? null) : null;
  const icon = hit.kind === 'hotel' ? <BedIcon color={colors.olive} size={18} /> : hit.kind === 'restaurant' ? <ForkIcon color={colors.olive} size={18} /> : <PinIcon color={colors.olive} size={18} />;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`${hit.name}, ${hit.sub}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderTopWidth: first ? 0 : StyleSheet.hairlineWidth, borderTopColor: colors.line, opacity: pressed ? 0.6 : 1 })}
    >
      <View style={{ width: 44, height: 44, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.card, borderWidth: photo ? 0 : StyleSheet.hairlineWidth, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
        {photo ? <PhotoFill photo={photo} /> : icon}
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text numberOfLines={1} style={{ fontFamily: fonts.sansSemiBold, fontSize: 16, lineHeight: 21, color: colors.ink }}>
          {hit.name}
        </Text>
        <Text variant="small" numberOfLines={1} style={{ color: colors.muted }}>
          {hit.sub}
          {hit.via && hit.via !== hit.name ? ` · also called ${hit.via}` : ''}
        </Text>
      </View>
    </Pressable>
  );
}

/** Recent searches, when the box is empty: tap one to search it again. */
export function RecentSearches({ items, onPick, onClear }: { items: string[]; onPick: (q: string) => void; onClear: () => void }) {
  if (!items.length) return null;
  return (
    <View style={{ paddingHorizontal: GUTTER, paddingBottom: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <Text variant="label">Recent searches</Text>
        <Pressable onPress={onClear} accessibilityRole="button" accessibilityLabel="Clear recent searches" hitSlop={8}>
          <Text variant="tiny" style={{ color: colors.accentText }}>
            Clear
          </Text>
        </Pressable>
      </View>
      {items.map((q, i) => (
        <Pressable
          key={q}
          onPress={() => onPick(q)}
          accessibilityRole="button"
          accessibilityLabel={`Search for ${q} again`}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: colors.line, opacity: pressed ? 0.6 : 1 })}
        >
          <SearchIcon color={colors.muted} size={16} />
          <Text numberOfLines={1} style={{ flex: 1, fontFamily: fonts.sans, fontSize: 15, color: colors.ink }}>
            {q}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Nothing matched: say so, and offer close names or a few well-known places. */
export function NoResults({ query, suggestions, onOpen }: { query: string; suggestions: NameHit[]; onOpen: (h: NameHit) => void }) {
  return (
    <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
      <Text variant="strong">No results for “{query.trim()}”</Text>
      <Text variant="small">{suggestions.length ? 'Did you mean:' : 'Check the spelling, or try a place, a hotel or what you’re after, like “beach in May”.'}</Text>
      {suggestions.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {suggestions.map((h) => (
            <Pressable
              key={h.slug}
              onPress={() => onOpen(h)}
              accessibilityRole="link"
              accessibilityLabel={`${h.name}, ${h.sub}`}
              style={({ pressed }) => ({ paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.sageSoft : colors.card })}
            >
              <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14, color: colors.ink }}>{h.name}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
