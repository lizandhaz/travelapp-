import { useRef, useState, type ComponentRef } from 'react';
import { Platform, View } from 'react-native';
import MapView from 'react-native-maps';

import { movedFrom, type Region } from '@/lib/mapView';
import { fallbackRegion, type AreaMapProps } from './AreaMap.types';
import { MapPins, ShowAllButton, useMapCamera } from './MapPins';

export { fallbackRegion };
export type { AreaMapProps };

/**
 * The real map of a place: Apple Maps on iPhone in its light, muted style (owner, 1 Dec 2026: the dark one made pins
 * hard to see), with town and area names but none of Apple's own shops and sights; Google on Android. Both come with
 * Expo Go, no key needed. Our pins are drawn over it (components/MapPins.tsx; Apple's own markers didn't reliably take
 * taps, Nov 2026). It starts framed on every spot and you can pinch from the street out to the world. Never shows your
 * own location (privacy default).
 */
export function AreaMap({ slug, name, width, height, spots, selected, stay, focus, onPin, onMapPress, bottomInset = 0 }: AreaMapProps) {
  const map = useRef<ComponentRef<typeof MapView>>(null);
  const regionRef = useRef<Region | null>(null);
  const { home, openCluster, showAll } = useMapCamera({
    spots,
    width,
    height,
    fallback: fallbackRegion(slug, width, height),
    focus,
    bottomInset,
    moveTo: (r) => map.current?.animateToRegion(r, 450),
    regionRef,
  });
  // Where the map is looking right now (pins follow it as you drag), and where it last came to rest (clusters and names).
  const [live, setLive] = useState<Region>(home);
  const [settled, setSettled] = useState<Region>(home);

  return (
    <View style={{ width, height }}>
      <MapView
        ref={map}
        style={{ width, height }}
        initialRegion={home}
        mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
        userInterfaceStyle="light"
        showsUserLocation={false}
        showsMyLocationButton={false}
        showsPointsOfInterests={false}
        showsBuildings={false}
        showsCompass={false}
        toolbarEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        onPress={onMapPress}
        onRegionChange={(r) => {
          regionRef.current = r;
          setLive(r);
        }}
        onRegionChangeComplete={(r) => {
          regionRef.current = r;
          setLive(r);
          setSettled(r);
        }}
        accessibilityLabel={`Map of ${name}`}
      />
      <MapPins spots={spots} live={live} settled={settled} width={width} height={height} selected={selected} stay={stay} onPin={onPin} onCluster={(m) => openCluster(m, onPin)} bottomInset={bottomInset} />
      {spots.length > 0 && movedFrom(settled, home) && <ShowAllButton onPress={showAll} />}
    </View>
  );
}
