import * as Haptics from 'expo-haptics';
import type { TabTriggerSlotProps } from 'expo-router/ui';
import { forwardRef, useEffect, useState, type ComponentRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/constants/theme';
import { CompassIcon, HeartIcon, HomeIcon, PersonIcon, PlusIcon } from './Icons';
import { Text } from './Text';

type Icon = (p: { color: string; filled?: boolean; hole?: string }) => React.ReactElement;

/** The soft pill behind the active tab's icon. */
const PILL = colors.sageSoft;

/**
 * The tabs: Home, Explore, the "+" (Add a trip), Saved, You.
 * Expo Router needs <TabTrigger>s written directly inside <TabList> in the
 * layout file, so src/app/(tabs)/_layout.tsx renders them; this file only
 * provides the look.
 */
export const TABS: { name: string; href: '/' | '/explore' | '/add' | '/saved' | '/profile'; label: string; Icon: Icon }[] = [
  { name: 'index', href: '/', label: 'Home', Icon: HomeIcon },
  { name: 'explore', href: '/explore', label: 'Explore', Icon: CompassIcon },
  { name: 'add', href: '/add', label: 'Add a trip', Icon: PlusIcon },
  { name: 'saved', href: '/saved', label: 'Saved', Icon: HeartIcon },
  { name: 'profile', href: '/profile', label: 'You', Icon: PersonIcon },
];

export function useTabBarStyle() {
  const insets = useSafeAreaInsets();
  return [styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }];
}

/**
 * One tab (owner, Nov 2026: "clearly show which tab you're on"). Active: the icon fills in deep green (the + button's
 * green) on a soft sage pill, and the label turns green and bolder. Inactive: outline icons in soft taupe with muted
 * labels. Switching cross-fades the icons and fades/widens the pill in about 0.2 s (no bounce), with a light haptic tap
 * on phones. `isFocused` comes from the router, so the highlight follows links, Postcards and the back button too.
 * The "+" (`primary`) keeps its own raised button and is never shown as active.
 */
export const TabButton = forwardRef<ComponentRef<typeof Pressable>, TabTriggerSlotProps & { label: string; Icon: Icon; primary?: boolean }>(
  function TabButton({ label, Icon, primary, isFocused, onPress, ...props }, ref) {
    const on = !!isFocused && !primary;
    const [anim] = useState(() => new Animated.Value(on ? 1 : 0));
    useEffect(() => {
      Animated.timing(anim, { toValue: on ? 1 : 0, duration: 190, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }, [on, anim]);
    const press = (e: GestureResponderEvent) => {
      // A light tap when you move to another tab (iPhone and Android; nothing on the web).
      if (!primary && !isFocused && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
      onPress?.(e);
    };
    return (
      <Pressable
        ref={ref}
        {...props}
        onPress={press}
        accessibilityRole={primary ? 'button' : 'tab'}
        accessibilityState={primary ? undefined : { selected: on }}
        aria-selected={primary ? undefined : on}
        accessibilityLabel={label}
        style={styles.tab}
      >
        {primary ? (
          <View style={styles.primary}>
            <PlusIcon color={colors.onDark} size={24} strokeWidth={2.4} />
          </View>
        ) : (
          <>
            <View style={styles.iconWrap}>
              <Animated.View style={[styles.pill, { opacity: anim, transform: [{ scaleX: anim.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }] }]} />
              {/* The outline icon fades out as the filled one fades in. */}
              <Animated.View style={{ opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }}>
                <Icon color={colors.tabIdle} />
              </Animated.View>
              <Animated.View style={[StyleSheet.absoluteFill, styles.center, { opacity: anim }]}>
                <Icon color={colors.action} filled hole={PILL} />
              </Animated.View>
            </View>
            <Text style={{ fontFamily: on ? fonts.sansSemiBold : fonts.sansMedium, fontSize: 11, lineHeight: 14, color: on ? colors.action : colors.muted, marginTop: 3 }}>{label}</Text>
          </>
        )}
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: 'rgba(242,237,226,0.97)',
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  // At least 48 points tall so every tab is easy to hit.
  tab: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', minHeight: 50, paddingVertical: 2 },
  iconWrap: { width: 58, height: 30, alignItems: 'center', justifyContent: 'center' },
  pill: { position: 'absolute', top: 0, left: 0, width: 58, height: 30, borderRadius: 15, backgroundColor: PILL },
  center: { alignItems: 'center', justifyContent: 'center' },
  primary: {
    marginTop: -22,
    marginBottom: 4,
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.bg,
    shadowColor: colors.action,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
});
