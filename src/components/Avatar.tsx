import { Image } from 'expo-image';
import { View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { isHiddenName } from '@/lib/boardPeople';
import { photos, type PhotoName } from '@/lib/photos';
import { useTripPhoto } from '@/lib/useTripPhoto';
import { Text } from './Text';

/** A round face photo, or initials on a palette colour (picked from the name) when there's no photo. */
export function Avatar({ face, uri, name, size = 40 }: { face?: PhotoName | null; uri?: string | null; name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const shades = [colors.olive, colors.accentDeep, colors.skyDeep];
  const bg = shades[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % shades.length];
  return (
    <View
      accessibilityElementsHidden
      style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}
    >
      {uri || face ? (
        <Image source={uri ? { uri } : photos[face!]} style={{ width: size, height: size }} contentFit="cover" />
      ) : (
        <Text style={{ fontFamily: fonts.display, fontSize: size * 0.38, color: colors.onDark }}>{initials}</Text>
      )}
    </View>
  );
}

/**
 * A real person's face: their profile picture from storage (when you're allowed to see it), else their initials. Someone
 * the database won't name to you ("Someone", "A member": a block, or an under-18 you don't know) shows "?" rather than
 * an initial. Used everywhere a real person appears (boards, invites, Notifications, suggestions, "Went with").
 */
export function PersonFace({ name, avatarPath, size = 40, ring = false }: { name: string; avatarPath: string | null | undefined; size?: number; ring?: boolean }) {
  const uri = useTripPhoto(avatarPath ?? null);
  const face = <Avatar name={isHiddenName(name) ? '?' : name} uri={uri} size={size} />;
  return ring ? <View style={{ borderRadius: size / 2 + 2, borderWidth: 2, borderColor: colors.card }}>{face}</View> : face;
}
