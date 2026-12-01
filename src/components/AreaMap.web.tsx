import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { colors, fonts, radius } from '@/constants/theme';
import { movedFrom, scaleRegion, toScreen, type Region } from '@/lib/mapView';
import { WORLD_PLACES_RAW } from '@/lib/worldPlaces';
import { fallbackRegion, type AreaMapProps } from './AreaMap.types';
import { MapPins, ShowAllButton, useMapCamera } from './MapPins';
import { Text } from './Text';

export { fallbackRegion };

/** Towns and cities (most populous first) for the stand-in's place names. */
let towns: { name: string; at: [number, number] }[] | null = null;
function allTowns() {
  towns ??= WORLD_PLACES_RAW.split(';').map((row) => {
    const [name, , lat, lng] = row.split('|');
    return { name, at: [Number(lat), Number(lng)] as [number, number] };
  });
  return towns;
}

/**
 * Web stand-in for the real map (react-native-maps only runs on phones): a plain light map with the biggest towns'
 * names, the same pins, clusters, card and camera as the phone (components/MapPins.tsx). Drag to move, + and − to zoom.
 * On a phone this is Apple Maps.
 */
export function AreaMap({ slug, name, width, height, spots, selected, stay, focus, onPin, onMapPress, bottomInset = 0 }: AreaMapProps) {
  const regionRef = useRef<Region | null>(null);
  const frame = useRef<number | null>(null);
  const [region, setRegion] = useState<Region | null>(null);
  const [settled, setSettled] = useState<Region | null>(null);

  const set = (r: Region, rest = true) => {
    regionRef.current = r;
    setRegion(r);
    if (rest) setSettled(r);
  };
  // A short glide, like the phone's.
  const moveTo = (to: Region) => {
    const from = regionRef.current;
    if (frame.current != null) cancelAnimationFrame(frame.current);
    if (!from) return set(to);
    let start: number | null = null;
    const step = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / 350);
      const e = 1 - (1 - t) ** 3;
      const mix = (a: number, b: number) => a + (b - a) * e;
      const logMix = (a: number, b: number) => Math.exp(mix(Math.log(a), Math.log(b)));
      const r = { latitude: mix(from.latitude, to.latitude), longitude: mix(from.longitude, to.longitude), latitudeDelta: logMix(from.latitudeDelta, to.latitudeDelta), longitudeDelta: logMix(from.longitudeDelta, to.longitudeDelta) };
      set(r, t === 1);
      frame.current = t < 1 ? requestAnimationFrame(step) : null;
    };
    frame.current = requestAnimationFrame(step);
  };

  const { home, openCluster, showAll } = useMapCamera({ spots, width, height, fallback: fallbackRegion(slug, width, height), focus, bottomInset, moveTo, regionRef });
  const view = region ?? home;
  const rest = settled ?? home;

  useEffect(() => {
    regionRef.current ??= home;
  });

  // Drag to move the map; a tap without moving closes the card.
  const grab = useRef<{ x: number; y: number; from: Region } | null>(null);
  const moved = useRef(0);
  const drag = {
    onStartShouldSetResponder: () => true,
    onResponderGrant: (e: GestureResponderEvent) => {
      grab.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, from: regionRef.current ?? home };
      moved.current = 0;
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const g = grab.current;
      if (!g) return;
      const dx = e.nativeEvent.pageX - g.x;
      const dy = e.nativeEvent.pageY - g.y;
      moved.current = Math.max(moved.current, Math.abs(dx) + Math.abs(dy));
      set({ ...g.from, longitude: g.from.longitude - (dx / width) * g.from.longitudeDelta, latitude: g.from.latitude + (dy / height) * g.from.latitudeDelta }, false);
    },
    onResponderRelease: () => {
      grab.current = null;
      if (moved.current < 4) onMapPress?.();
      else if (regionRef.current) set(regionRef.current);
    },
  };

  // Town names that fit, most populous first, away from the pins.
  const shownTowns: { name: string; x: number; y: number }[] = [];
  for (const t of allTowns()) {
    if (shownTowns.length >= 7) break;
    const [x, y] = toScreen(t.at, view, width, height);
    if (x < 30 || x > width - 30 || y < 16 || y > height - 16) continue;
    if (shownTowns.some((o) => Math.abs(o.x - x) < 90 && Math.abs(o.y - y) < 24)) continue;
    shownTowns.push({ name: t.name, x, y });
  }

  return (
    <View style={{ width, height, backgroundColor: colors.skySoft, overflow: 'hidden' }} accessibilityLabel={`Map of ${name}`}>
      <View {...drag} style={StyleSheet.absoluteFill}>
        {shownTowns.map((t) => (
          <View key={`${t.name}-${t.x}`} pointerEvents="none" style={{ position: 'absolute', left: t.x - 60, top: t.y - 9, width: 120, alignItems: 'center' }}>
            <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: colors.muted, marginBottom: 2 }} />
            <Text numberOfLines={1} style={{ fontFamily: fonts.sansMedium, fontSize: 11, lineHeight: 13, color: colors.muted }}>
              {t.name}
            </Text>
          </View>
        ))}
      </View>
      <MapPins spots={spots} live={view} settled={rest} width={width} height={height} selected={selected} stay={stay} onPin={onPin} onCluster={(m) => openCluster(m, onPin)} bottomInset={bottomInset} />
      {spots.length > 0 && movedFrom(rest, home) && <ShowAllButton onPress={showAll} />}
      <View style={{ position: 'absolute', left: 10, top: 10, gap: 6 }}>
        {(['+', '−'] as const).map((sign) => (
          <Pressable
            key={sign}
            onPress={() => moveTo(scaleRegion(regionRef.current ?? home, sign === '+' ? 0.5 : 2))}
            accessibilityRole="button"
            accessibilityLabel={sign === '+' ? 'Zoom in' : 'Zoom out'}
            style={{ width: 30, height: 30, borderRadius: radius.pill, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}
          >
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 16, lineHeight: 18, color: colors.ink }}>{sign}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
