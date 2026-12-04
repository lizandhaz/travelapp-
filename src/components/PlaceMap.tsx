import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { colors } from '@/constants/theme';
import { placeMapView } from '@/lib/placeMapView';
import { WORLD_LAND_PATH } from '@/lib/worldMap';

/**
 * A trip's place on the map, in the same style as the travel map on profiles (TravelMap.tsx): soft sage land on a
 * cream-to-white sea, with the same terracotta pin. Zoomed to the region around a town or city, or to the whole country
 * for a country-only trip (lib/placeMapView.ts). Fills its parent (absolute).
 *
 * Owner, 4 Dec 2026: the header of a trip without a photo was a plain pink gradient. The trip page's header and every
 * postcard front without a photo (feed, profiles' trips, saved trips) use this, so they all look the same.
 */
export function PlaceMap({ place, country, width, height }: { place: string; country?: string | null; width: number; height: number }) {
  const { view, pin } = placeMapView({ place, country }, width / height);
  // Points on screen → map units, so the pin and coastlines stay the same size however far we zoom.
  const unit = view.w / width;
  return (
    <View pointerEvents="none" accessible accessibilityRole="image" accessibilityLabel={`Map of ${place}`} style={{ position: 'absolute', left: 0, top: 0, width, height }}>
      <Svg width={width} height={height} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="pm-sea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.card} />
            <Stop offset="1" stopColor={colors.bg} />
          </LinearGradient>
        </Defs>
        <Rect x={view.x} y={view.y} width={view.w} height={view.h} fill="url(#pm-sea)" />
        <Path d={WORLD_LAND_PATH} fill={colors.mapLand} fillOpacity={0.62} stroke={colors.card} strokeWidth={unit * 1} strokeLinejoin="round" />
        {pin && (
          <>
            <Circle cx={pin.x} cy={pin.y} r={unit * 14} fill={colors.accent} opacity={0.16} />
            <Circle cx={pin.x} cy={pin.y} r={unit * 6} fill={colors.accent} stroke={colors.card} strokeWidth={unit * 2.2} />
          </>
        )}
      </Svg>
    </View>
  );
}
