import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { colors, fonts, radius } from '@/constants/theme';

/**
 * Follow buttons, shared by Find friends and People: Follow (olive), Following / Requested (outline; tapping asks once
 * more before unfollowing or cancelling), and the small pills and two-step links they're made of.
 */

export function Pill({ label, filled = false, onPress, a11y }: { label: string; filled?: boolean; onPress?: () => void; a11y: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      hitSlop={4}
      style={({ pressed }) => ({
        borderRadius: radius.pill,
        paddingHorizontal: 16,
        paddingVertical: 8,
        minWidth: 96,
        alignItems: 'center',
        backgroundColor: filled ? colors.action : colors.card,
        borderWidth: 1,
        borderColor: filled ? colors.action : colors.line,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Text maxFontSizeMultiplier={1.4} style={{ fontFamily: fonts.sansSemiBold, fontSize: 14, color: filled ? colors.onDark : colors.ink }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** A pill that asks once more before doing something you'd regret (unfollow, remove, cancel). */
export function Confirm({ label, confirm, a11y, onConfirm, quiet = false }: { label: string; confirm: string; a11y: string; onConfirm: () => void; quiet?: boolean }) {
  const [asking, setAsking] = useState(false);
  if (asking)
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={() => setAsking(false)} accessibilityRole="button" hitSlop={6}>
          <Text variant="small" style={{ color: colors.muted }}>
            Keep
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setAsking(false);
            onConfirm();
          }}
          accessibilityRole="button"
          accessibilityLabel={confirm}
          hitSlop={6}
        >
          <Text variant="small" style={{ color: colors.accentText, fontFamily: fonts.sansSemiBold }}>
            {confirm}
          </Text>
        </Pressable>
      </View>
    );
  return quiet ? (
    <Pressable onPress={() => setAsking(true)} accessibilityRole="button" accessibilityLabel={a11y} hitSlop={6}>
      <Text variant="small" style={{ color: colors.muted }}>
        {label}
      </Text>
    </Pressable>
  ) : (
    <Pill label={label} onPress={() => setAsking(true)} a11y={a11y} />
  );
}

/** Follow → Following (or Requested, for a private account); Following / Requested ask before undoing. */
export function FollowButton({
  name,
  status,
  followsYou = false,
  backLabel = false,
  onFollow,
  onUndo,
}: {
  name: string;
  status: 'following' | 'requested' | 'none';
  followsYou?: boolean;
  /** "Follow back" for someone who follows you (People); Find friends says "Follow" and shows "Follows you" beside it. */
  backLabel?: boolean;
  onFollow: () => void;
  onUndo: () => void;
}) {
  if (status === 'none') return <Pill label={backLabel && followsYou ? 'Follow back' : 'Follow'} filled onPress={onFollow} a11y={`Follow ${name}`} />;
  return (
    <Confirm
      label={status === 'following' ? 'Following' : 'Requested'}
      confirm={status === 'following' ? 'Unfollow' : 'Cancel request'}
      a11y={status === 'following' ? `You follow ${name}. Tap to unfollow` : `Request sent to ${name}. Tap to cancel`}
      onConfirm={onUndo}
    />
  );
}
