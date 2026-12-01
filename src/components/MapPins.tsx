import { useEffect, useRef, type RefObject } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts, radius } from '@/constants/theme';
import { clusterSpots, fitRegion, placeLabels, regionForSpot, sameSpot, toScreen, type LatLng, type Region } from '@/lib/mapView';
import { BedIcon, ForkIcon, SparkleIcon, StarIcon } from './Icons';
import { Text } from './Text';

/**
 * The pieces every place map shares (owner, 1 Dec 2026: "I can't easily see where the recommended places are"), on
 * Apple Maps (AreaMap.tsx) and the web stand-in (AreaMap.web.tsx) alike: the pins, clusters and names drawn over the map,
 * what each kind of spot looks like, and the camera (start framed on every spot, glide to a picked one, re-frame when
 * the filter changes).
 */

/** One spot on a place's map, numbered as in the list under it. */
export type MapSpot = { n: number; name: string; kind: string; pos: LatLng };

/** Each kind of spot: its colour, what goes on top of it, its icon and its name. Hidden gems sit with things to do. */
export const SPOT_KINDS: Record<string, { colour: string; on: string; label: string }> = {
  Stay: { colour: colors.olive, on: colors.onDark, label: 'Stay' },
  Eat: { colour: colors.accentDeep, on: colors.onDark, label: 'Eat' },
  Do: { colour: colors.skyDeep, on: colors.onDark, label: 'Do' },
  'Hidden gem': { colour: colors.gold, on: colors.ink, label: 'Hidden gem' },
};
export const kindOf = (kind: string) => SPOT_KINDS[kind] ?? SPOT_KINDS.Do;

export function KindIcon({ kind, color, size = 14 }: { kind: string; color: string; size?: number }) {
  if (kind === 'Stay') return <BedIcon color={color} size={size} strokeWidth={2.2} />;
  if (kind === 'Eat') return <ForkIcon color={color} size={size} strokeWidth={2.2} />;
  if (kind === 'Hidden gem') return <SparkleIcon color={color} size={size} strokeWidth={2} filled />;
  return <StarIcon color={color} size={size} strokeWidth={2} filled />;
}

/** The kind's icon in a small coloured circle, with the spot's number beside it when given (the key and the list). */
export function KindBadge({ kind, n, size = 24 }: { kind: string; n?: number; size?: number }) {
  const k = kindOf(kind);
  return (
    <View style={{ height: size, minWidth: size, borderRadius: size / 2, backgroundColor: k.colour, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: n != null ? 7 : 0 }}>
      <KindIcon kind={kind} color={k.on} size={Math.round(size * 0.55)} />
      {n != null && <Text style={{ fontFamily: fonts.sansBold, fontSize: Math.round(size * 0.5), lineHeight: Math.round(size * 0.6), color: k.on }}>{n}</Text>}
    </View>
  );
}

/** Room around the spots when the map frames them: a pin stands above its spot and its name hangs below. */
const PAD = { top: 48, right: 34, bottom: 30, left: 34 };
/** At least this many degrees across, so one spot shows its streets and coast, not a rooftop. */
const MIN_SPAN = 0.02;
/** How far above the tip a pin reaches, to centre the whole pin when gliding to it. */
const PIN_REACH = 32;

/**
 * Where the map looks. Starts framed on every spot (`home`); when the spots change (a filter chip) it glides to frame
 * the new ones; when `focus` changes it glides to that spot, zoomed in until it stands on its own, sitting in the middle
 * of the part of the map the card doesn't cover. `regionRef` is where the map is now (kept up to date by the map).
 */
export function useMapCamera({
  spots,
  width,
  height,
  fallback,
  focus,
  bottomInset,
  moveTo,
  regionRef,
}: {
  spots: MapSpot[];
  width: number;
  height: number;
  fallback: Region;
  focus?: { n: number | null; key: number };
  bottomInset: number;
  moveTo: (r: Region) => void;
  regionRef: RefObject<Region | null>;
}) {
  const home = fitRegion(
    spots.map((s) => s.pos),
    width,
    height,
    { ...PAD, bottom: PAD.bottom + bottomInset },
    MIN_SPAN,
    fallback,
  );

  // A different set of spots (a filter chip, or the map's size): frame them.
  const spotsKey = `${spots.map((s) => `${s.n}:${s.pos.join(',')}`).join('|')}@${width}x${height}`;
  const lastKey = useRef(spotsKey);
  useEffect(() => {
    if (lastKey.current === spotsKey) return;
    lastKey.current = spotsKey;
    moveTo(home);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- home follows spotsKey
  }, [spotsKey]);

  // Glide to a picked spot (or back to everything).
  const focusKey = focus?.key ?? 0;
  useEffect(() => {
    if (!focusKey) return;
    const spot = spots.find((s) => s.n === focus?.n);
    if (!spot) {
      moveTo(home);
      return;
    }
    const now = regionRef.current ?? home;
    moveTo(regionForSpot(spot, spots, now, width, height, width / 2, (height - bottomInset) / 2 + PIN_REACH / 2));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when asked to focus, with the latest map
  }, [focusKey]);

  /** A cluster tapped: zoom in until its spots separate, or for spots on the very same spot, pick the first. */
  const openCluster = (members: MapSpot[], onPin: (n: number) => void) => {
    if (sameSpot(members)) {
      onPin(Math.min(...members.map((m) => m.n)));
      return;
    }
    moveTo(fitRegion(members.map((m) => m.pos), width, height, { ...PAD, bottom: PAD.bottom + bottomInset }, 0.002, home));
  };
  return { home, openCluster, showAll: () => moveTo(home) };
}

/**
 * The pins, clusters and names drawn over the map. Clusters and names are worked out from where the map last came to
 * rest (`settled`), so they don't flicker while you pinch, and follow it live (`live`) as you drag. Only the pins and
 * names take taps; the rest of the map still drags and pinches.
 */
export function MapPins({
  spots,
  live,
  settled,
  width,
  height,
  selected,
  stay,
  onPin,
  onCluster,
  bottomInset = 0,
}: {
  spots: MapSpot[];
  live: Region;
  settled: Region;
  width: number;
  height: number;
  selected: number | null;
  stay: number | null;
  onPin: (n: number) => void;
  onCluster: (members: MapSpot[]) => void;
  /** Names stay out of the bottom this tall (the card). */
  bottomInset?: number;
}) {
  const clusters = clusterSpots(spots, settled, width, height);
  // Names go where they fit, worked out at rest; clusters only take up room. The picked spot's name goes first.
  const labels = placeLabels(
    clusters.map((c) => (c.members.length > 1 ? { n: 10000 + c.members[0].n, name: null, at: c.at } : { n: c.members[0].n, name: c.members[0].n === stay ? `Your stay · ${c.members[0].name}` : c.members[0].name, at: c.at })),
    width,
    height - bottomInset,
    selected,
  );
  const shown = clusters
    .map((c) => ({ ...c, live: toScreen(c.pos, live, width, height), settledAt: c.at }))
    .filter((c) => c.live[0] > -60 && c.live[0] < width + 60 && c.live[1] > -40 && c.live[1] < height + 60)
    // Picked and your stay on top, then best picks over the rest.
    .sort((a, b) => rank(b, selected, stay) - rank(a, selected, stay));

  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {shown.map((c) => {
        if (c.members.length > 1) return null;
        const s = c.members[0];
        const box = labels.get(s.n);
        if (!box) return null;
        const dx = c.live[0] - c.settledAt[0];
        const dy = c.live[1] - c.settledAt[1];
        const on = s.n === selected || s.n === stay;
        return (
          <Pressable
            key={`label-${s.n}`}
            onPress={() => onPin(s.n)}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ position: 'absolute', left: box.x + dx, top: box.y + dy, width: box.w, height: box.h, alignItems: 'center', justifyContent: 'center' }}
          >
            <View style={{ maxWidth: box.w, paddingHorizontal: 6, height: 18, borderRadius: 6, justifyContent: 'center', backgroundColor: on ? colors.ink : colors.bg, borderWidth: on ? 0 : StyleSheet.hairlineWidth, borderColor: colors.line }}>
              <Text numberOfLines={1} style={{ fontFamily: fonts.sansSemiBold, fontSize: 11, lineHeight: 14, color: on ? colors.onDark : colors.ink }}>
                {s.n === stay ? `Your stay · ${s.name}` : s.name}
              </Text>
            </View>
          </Pressable>
        );
      })}
      {shown.map((c) =>
        c.members.length > 1 ? (
          <ClusterBubble key={`c-${c.members[0].n}`} at={c.live} members={c.members} onPress={() => onCluster(c.members)} />
        ) : (
          <Pin key={c.members[0].n} at={c.live} spot={c.members[0]} picked={c.members[0].n === selected} stay={c.members[0].n === stay} onPress={() => onPin(c.members[0].n)} />
        ),
      )}
    </View>
  );
}

function rank(c: { members: MapSpot[] }, selected: number | null, stay: number | null) {
  if (c.members.some((m) => m.n === selected)) return 1e6;
  if (c.members.some((m) => m.n === stay)) return 1e5;
  return -Math.min(...c.members.map((m) => m.n));
}

/** A pin: the kind's icon and the spot's number on a coloured tag with a white edge, pointing down at the spot. */
function Pin({ at, spot, picked, stay, onPress }: { at: [number, number]; spot: MapSpot; picked: boolean; stay: boolean; onPress: () => void }) {
  const k = kindOf(spot.kind);
  const edge = picked || stay ? colors.ink : colors.bg;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityState={{ selected: picked }}
      accessibilityLabel={`${spot.n}. ${spot.name}, ${spot.kind === 'Hidden gem' ? 'hidden gem' : k.label.toLowerCase()}`}
      style={{ position: 'absolute', left: at[0] - 30, top: at[1] - 33, width: 60, height: 36, alignItems: 'center', transform: picked ? [{ scale: 1.15 }, { translateY: -2 }] : undefined }}
    >
      <View
        style={{
          height: 28,
          minWidth: 28,
          paddingHorizontal: 7,
          borderRadius: 14,
          backgroundColor: k.colour,
          borderWidth: 2,
          borderColor: edge,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 3,
          shadowColor: colors.ink,
          shadowOpacity: 0.25,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 1 },
          elevation: 3,
          zIndex: 1,
        }}
      >
        <KindIcon kind={spot.kind} color={k.on} size={13} />
        <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, lineHeight: 16, color: k.on, fontVariant: ['tabular-nums'] }}>{spot.n}</Text>
      </View>
      {/* The point under the tag. */}
      <View style={{ width: 10, height: 10, marginTop: -7, backgroundColor: k.colour, borderRightWidth: 2, borderBottomWidth: 2, borderColor: edge, transform: [{ rotate: '45deg' }] }} />
    </Pressable>
  );
}

/** Spots too close to tell apart at this zoom: a dark circle with how many. Tap to zoom in until they separate. */
function ClusterBubble({ at, members, onPress }: { at: [number, number]; members: MapSpot[]; onPress: () => void }) {
  const size = members.length >= 10 ? 40 : 34;
  const together = sameSpot(members);
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={`${members.length} places here: ${members.map((m) => `${m.n}. ${m.name}`).join(', ')}. ${together ? 'Show the first' : 'Zoom in'}`}
      style={{
        position: 'absolute',
        left: at[0] - size / 2,
        top: at[1] - size + 2,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.ink,
        borderWidth: 2.5,
        borderColor: colors.bg,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.ink,
        shadowOpacity: 0.3,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 1 },
        elevation: 4,
      }}
    >
      <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, lineHeight: 17, color: colors.onDark }}>{members.length}</Text>
      {/* A dot per kind inside, so you can tell a cluster of restaurants from a cluster of hotels. */}
      <View style={{ position: 'absolute', bottom: -5, flexDirection: 'row', gap: 2 }}>
        {[...new Set(members.map((m) => (m.kind === 'Hidden gem' ? 'Do' : m.kind)))].map((k) => (
          <View key={k} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: kindOf(k).colour, borderWidth: 1.5, borderColor: colors.bg }} />
        ))}
      </View>
    </Pressable>
  );
}

/** "Show all": back to the first view, once you've moved away from it. */
export function ShowAllButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Show every place on the map"
      hitSlop={6}
      style={{ position: 'absolute', top: 10, right: 10, backgroundColor: colors.bg, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, shadowColor: colors.ink, shadowOpacity: 0.15, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 2 }}
    >
      <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 12, lineHeight: 16, color: colors.ink }}>Show all</Text>
    </Pressable>
  );
}
