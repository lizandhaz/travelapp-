import { router } from 'expo-router';
import { createContext, forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type PressableProps,
  type ScrollViewProps,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, GUTTER, MAX_WIDTH, radius, TAB_BAR_HEIGHT, WIDE_MAX_WIDTH } from '@/constants/theme';
import { BackIcon } from './Icons';
import { Text } from './Text';

/**
 * Lets a slider hold the page still while you drag it (owner, Nov 2026: dragging the price slider moved the page).
 * `useScrollLock()(true)` when the drag starts, `(false)` when it ends. Does nothing outside a Screen.
 */
const ScrollLock = createContext<(locked: boolean) => void>(() => {});
export const useScrollLock = () => useContext(ScrollLock);

/**
 * Keeps the text box you're typing in, and the suggestions under it, in view (owner, 4 Dec 2026: "whichever field I'm
 * typing in always stays fully visible above the keyboard"). A page that scrolls (`useFieldReveal`) provides it; every
 * `Input` (and any box that calls `useRevealField()`) asks it, when focused, to scroll the box to just below the top of
 * what's visible. So the box is never under a sheet's heading or the keyboard, and the space under it is free for its
 * suggestions. Elsewhere it does nothing.
 */
type RevealTarget = ComponentRef<typeof View>;
const RevealField = createContext<((field: RevealTarget | null) => void) | null>(null);
export const useRevealField = () => useContext(RevealField);

/** For a scrolling page: refs for its ScrollView and the View wrapping its content, and the reveal to provide. */
export function useFieldReveal(gap = 12) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const contentRef = useRef<ComponentRef<typeof View>>(null);
  const fieldRef = useRef<RevealTarget | null>(null);
  const go = useCallback(() => {
    const f = fieldRef.current;
    const c = contentRef.current;
    if (!f || !c) return;
    f.measureLayout(
      c,
      (_x, y) => scrollRef.current?.scrollTo({ y: Math.max(0, y - gap), animated: true }),
      () => {},
    );
  }, [gap]);
  // Again once the keyboard is fully up: only then can the page scroll far enough.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', go);
    return () => sub.remove();
  }, [go]);
  const reveal = useCallback(
    (f: RevealTarget | null) => {
      fieldRef.current = f;
      if (f) [60, 320].forEach((ms) => setTimeout(go, ms));
    },
    [go],
  );
  return { scrollRef, contentRef, reveal };
}

/** A ScrollView plus the provider and content wrapper `useFieldReveal` needs. */
export function RevealProvider({ reveal, content, children }: { reveal: (f: RevealTarget | null) => void; content: Ref<ComponentRef<typeof View>>; children: React.ReactNode }) {
  return (
    <RevealField.Provider value={reveal}>
      <View ref={content} collapsable={false}>
        {children}
      </View>
    </RevealField.Provider>
  );
}

/** Room left under a page's last thing, above the tab bar or the bottom of the screen (owner, 4 Dec 2026: 24–40). */
const PAGE_END = 32;

/**
 * Scrolling screen with safe-area padding at the top and room for the tab bar below.
 *
 * `keyboard`: the page has text boxes, so on iPhone it makes room for the keyboard. Only pages with text boxes ask for
 * it (owner, 4 Dec 2026: a huge empty space at the bottom of You). iOS tells every open page when the keyboard comes
 * and goes, and a page left open behind another (You behind Add a trip) could keep the keyboard's room after it went.
 */
export const Screen = forwardRef<ComponentRef<typeof ScrollView>, ScrollViewProps & { tabBar?: boolean; contentStyle?: ViewStyle; noTopInset?: boolean; revealFields?: boolean; keyboard?: boolean; /** Home and Explore: up to WIDE_MAX_WIDTH on iPad instead of the usual column. */ wide?: boolean }>(
  function Screen({ children, tabBar = false, contentStyle, noTopInset = false, revealFields = false, keyboard = false, wide = false, ...props }, ref) {
    const insets = useSafeAreaInsets();
    const [locked, setLocked] = useState(false);
    const { scrollRef, contentRef, reveal } = useFieldReveal();
    useImperativeHandle(ref, () => scrollRef.current as ComponentRef<typeof ScrollView>, [scrollRef]);
    return (
      // The provider sits outside the ScrollView: inside, it would be the ScrollView's only child, and a screen's
      // stickyHeaderIndices={[0]} would pin the whole page (owner, Nov 2026: Explore stopped scrolling).
      <ScrollLock.Provider value={setLocked}>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1, backgroundColor: colors.bg }}
        // The page is a centred column (a no-op on phones): MAX_WIDTH, or WIDE_MAX_WIDTH for Home and Explore on iPad.
        contentContainerStyle={[
          { width: '100%', maxWidth: wide ? WIDE_MAX_WIDTH : MAX_WIDTH, alignSelf: 'center' },
          { paddingTop: noTopInset ? 0 : insets.top, paddingBottom: tabBar ? TAB_BAR_HEIGHT + Math.max(insets.bottom, 8) + PAGE_END : insets.bottom + PAGE_END },
          contentStyle,
        ]}
        keyboardShouldPersistTaps="handled"
        // iPhone: scroll so a focused text box isn't hidden behind the keyboard (pages with text boxes only).
        automaticallyAdjustKeyboardInsets={keyboard || revealFields}
        {...props}
        scrollEnabled={!locked && (props.scrollEnabled ?? true)}
      >
        {/* `revealFields`: keep a focused text box near the top (a page of text boxes, like Add a trip). */}
        {revealFields ? (
          <RevealProvider reveal={reveal} content={contentRef}>
            {children}
          </RevealProvider>
        ) : (
          children
        )}
      </ScrollView>
      </ScrollLock.Provider>
    );
  },
);

/** Small uppercase label above a big heading. */
export function PageTitle({ label, children, right }: { label?: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ paddingHorizontal: GUTTER, paddingTop: 20, paddingBottom: 18, flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
      <View style={{ flex: 1, gap: 6 }}>
        {label && <Text variant="label">{label}</Text>}
        {children}
      </View>
      {right}
    </View>
  );
}

/** Section heading with an optional "See all" link on the right. */
export function SectionHeader({ children, action, onAction }: { children: React.ReactNode; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: GUTTER, marginBottom: 12 }}>
      <View style={{ flexShrink: 1 }}>{typeof children === 'string' ? <Text variant="heading" accessibilityRole="header">{children}</Text> : children}</View>
      {action && (
        <Pressable onPress={onAction} accessibilityRole="link" hitSlop={10}>
          <Text variant="link">{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Round white icon button (search, notifications, settings, back). */
export function IconCircle({
  children,
  onPress,
  label,
  badge = 0,
  dot = false,
  dotLabel,
  style,
}: {
  children: React.ReactNode;
  onPress: () => void;
  label: string;
  badge?: number;
  /** A small terracotta dot instead of a number (something's waiting, e.g. follow requests); `dotLabel` says what. */
  dot?: boolean;
  dotLabel?: string;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge} new` : dot ? `${label}, ${dotLabel ?? 'something new'}` : label}
      hitSlop={6}
      style={({ pressed }) => [styles.iconCircle, pressed && { opacity: 0.7, transform: [{ scale: 0.94 }] }, style]}
    >
      {children}
      {dot && !badge && <View style={styles.dot} />}
      {badge > 0 && (
        <View style={styles.badge}>
          <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.sansBold, fontSize: 10, color: colors.bg }}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function BackButton({ onPhoto = false }: { onPhoto?: boolean }) {
  return (
    <IconCircle label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={onPhoto ? { borderWidth: 0 } : undefined}>
      <BackIcon color={colors.ink} />
    </IconCircle>
  );
}

type ButtonKind = 'dark' | 'accent' | 'outline';

export function Button({
  title,
  kind = 'dark',
  size = 'md',
  style,
  disabled,
  icon,
  ...props
}: PressableProps & { title: string; kind?: ButtonKind; size?: 'md' | 'lg' | 'sm'; style?: ViewStyle; /** Shown before the title (draw it in the button's text colour). */ icon?: React.ReactNode }) {
  const bg = kind === 'dark' ? colors.olive : kind === 'accent' ? colors.action : colors.card;
  const fg = kind === 'outline' ? colors.ink : colors.onDark;
  const pad = size === 'lg' ? 18 : size === 'sm' ? 9 : 14;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderRadius: radius.pill,
          paddingVertical: pad,
          paddingHorizontal: size === 'sm' ? 16 : 22,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          borderWidth: kind === 'outline' ? 1 : 0,
          borderColor: colors.line,
          opacity: disabled ? 0.6 : pressed ? 0.88 : 1,
        },
        style,
      ]}
      {...props}
    >
      {icon}
      <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: size === 'lg' ? 18 : size === 'sm' ? 14 : 16, color: fg }}>{title}</Text>
    </Pressable>
  );
}

export const Input = forwardRef<ComponentRef<typeof TextInput>, TextInputProps & { icon?: React.ReactNode }>(function Input(
  { style, icon, onFocus, onBlur, ...props },
  ref,
) {
  const reveal = useRevealField();
  const wrap = useRef<ComponentRef<typeof View>>(null);
  return (
    <View ref={wrap} collapsable={false} style={[styles.inputWrap, props.multiline && { alignItems: 'flex-start' }]}>
      {icon}
      {/* Placeholder in the muted text colour: 5.3:1 on the cream boxes (was 3.2:1, too faint to read for many). */}
      <TextInput
        ref={ref}
        placeholderTextColor={colors.muted}
        style={[styles.input, style]}
        {...props}
        onFocus={(e) => {
          reveal?.(wrap.current);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          reveal?.(null);
          onBlur?.(e);
        }}
      />
    </View>
  );
});

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text variant="label">{label}</Text>
      {children}
      {hint && <Text variant="tiny">{hint}</Text>}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: selected ? colors.action : colors.line,
        backgroundColor: selected ? colors.action : colors.card,
        paddingHorizontal: 16,
        paddingVertical: 9,
      }}
    >
      <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14, color: selected ? colors.onDark : colors.ink }}>{label}</Text>
    </Pressable>
  );
}

/** Two or three options in a white pill, the chosen one in navy ("For you / Friends"). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={styles.segmented}>
      {options.map(([id, text]) => {
        const on = value === id;
        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(id)}
            style={{ flex: 1, borderRadius: radius.pill, paddingVertical: 11, backgroundColor: on ? colors.action : 'transparent' }}
          >
            <Text style={{ textAlign: 'center', fontFamily: fonts.sansSemiBold, fontSize: 15, color: on ? colors.onDark : colors.muted }}>{text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Soft colour fills from the palette, for cards and bands. */
export type Tone = 'white' | 'cream' | 'blush' | 'sage' | 'sky';
export const toneFill = (tone: Tone) =>
  tone === 'cream' ? colors.cream : tone === 'blush' ? colors.blushSoft : tone === 'sage' ? colors.sageSoft : tone === 'sky' ? colors.skySoft : colors.card;

export function Card({ children, style, tone = 'white' }: { children: React.ReactNode; style?: ViewStyle; tone?: Tone }) {
  return <View style={[styles.card, tone !== 'white' && { backgroundColor: toneFill(tone), borderColor: tone === 'cream' ? colors.line : 'transparent' }, style]}>{children}</View>;
}

export function Notice({ tone = 'error', children }: { tone?: 'error' | 'info'; children: React.ReactNode }) {
  return (
    <View
      accessibilityRole="alert"
      style={{
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: tone === 'error' ? colors.stamp : colors.line,
        backgroundColor: tone === 'error' ? colors.blushSoft : colors.card,
        padding: 14,
        gap: 2,
      }}
    >
      {children}
    </View>
  );
}

/** A problem message, with Supabase's own wording in small print underneath (helps spot setup issues). */
/**
 * A page that couldn't load (overnight audit, Nov 2026): back, what went wrong ("Couldn't connect…"), and Try again.
 * Used where a failed connection used to look like "not found".
 */
export function LoadFailed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 16 }}>
        <BackButton />
        <Text variant="body" accessibilityRole="alert">
          {message}
        </Text>
        <Button title="Try again" kind="outline" onPress={onRetry} style={{ alignSelf: 'flex-start' }} />
      </View>
    </Screen>
  );
}

export function ErrorNotice({ error }: { error: { message: string; detail?: string } | null }) {
  if (!error) return null;
  return (
    <Notice>
      <Text variant="body" style={{ fontSize: 14 }}>
        {error.message}
      </Text>
      {!!error.detail && (
        <Text variant="tiny" style={{ marginTop: 6 }} selectable>
          Details: {error.detail}
        </Text>
      )}
    </Notice>
  );
}

export const styles = StyleSheet.create({
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    // Lets a box be narrower than the text field's natural width (the web gives inputs a wide default).
    minWidth: 0,
    paddingVertical: 15,
    fontFamily: fonts.sans,
    fontSize: 17,
    color: colors.ink,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    padding: 4,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.accentDeep,
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.accentDeep,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  gutter: { paddingHorizontal: GUTTER },
});

/** A small "Example" tag for sample content (owner, Nov 2026: make clear what's made up while COVA is in testing). */
export function ExampleTag({ onPhoto = false }: { onPhoto?: boolean }) {
  return (
    <View
      accessibilityLabel="Example"
      style={{ alignSelf: 'center', borderRadius: radius.pill, paddingHorizontal: 7, paddingVertical: 1, backgroundColor: onPhoto ? 'rgba(255,255,255,0.22)' : colors.sand }}
    >
      <Text maxFontSizeMultiplier={1.4} style={{ fontFamily: fonts.sansSemiBold, fontSize: 10, letterSpacing: 0.6, color: onPhoto ? colors.onDark : colors.stampInk }}>EXAMPLE</Text>
    </View>
  );
}
