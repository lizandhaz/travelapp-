import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { Text } from '@/components/Text';
import { BackButton, Button, Chip, Input, PageTitle, Screen } from '@/components/ui';
import { APP_NAME } from '@/constants/brand';
import { colors, fonts, GUTTER, radius } from '@/constants/theme';
import { SearchIcon } from '@/components/Icons';
import { PlacePicker } from '@/components/trip/PlacePicker';
import { getHotelPrefs, saveHotelPrefs } from '@/lib/hotelPrefs';
import { ALL_PLACES } from '@/lib/knownPlaces';
import { isLoved, loveHotel, unloveHotel, type LovedHotel } from '@/lib/lovedHotels';
import { searchHotels, slugForPlaceName, type HotelHit } from '@/lib/placeStays';
import { useTaste } from '@/lib/taste';
import type { Place } from '@/lib/trips';
import { BUDGETS, EMPTY_HOTEL_PREFS, PICK_BRANDS, STYLE_LABEL, type HotelBudget, type HotelPrefs, type HotelStyle } from '@/lib/hotels';

const STYLES = Object.keys(STYLE_LABEL) as HotelStyle[];
const BUDGET_KEYS = Object.keys(BUDGETS) as HotelBudget[];

/**
 * "Hotels you love" (owner, Nov 2026: "I love Ikos resorts, Four Seasons etc, something that's luxury but not too
 * expensive"): brands you love, your budget a night and what you look for in a hotel. Every hotel's score uses it
 * (lib/hotels.ts): brands you love and ones like them go up, and so do hotels within your budget. All taps, all optional.
 * Opened from Settings → Your taste and from "Where to stay" on a place page.
 */
export default function HotelsYouLove() {
  const [prefs, setPrefs] = useState<HotelPrefs | null>(null);
  const [saving, setSaving] = useState(false);
  const mounted = useRef(false);
  const taste = useTaste();
  const loved = taste.lovedHotels;

  useEffect(() => {
    mounted.current = true;
    getHotelPrefs().then((p) => mounted.current && setPrefs(p));
    return () => {
      mounted.current = false;
    };
  }, []);

  const p = prefs ?? EMPTY_HOTEL_PREFS;
  const toggleBrand = (id: string) => setPrefs({ ...p, brands: p.brands.includes(id) ? p.brands.filter((b) => b !== id) : [...p.brands, id] });
  const toggleStyle = (s: HotelStyle) => setPrefs({ ...p, styles: p.styles.includes(s) ? p.styles.filter((x) => x !== s) : [...p.styles, s] });
  const anything = p.brands.length > 0 || p.styles.length > 0 || !!p.budget;

  async function save() {
    setSaving(true);
    await saveHotelPrefs(p);
    if (!mounted.current) return;
    setSaving(false);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <Screen keyboard keyboardShouldPersistTaps="handled">
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 12 }}>
        <BackButton />
      </View>
      <PageTitle label="Your taste">
        <AccentTitle before="Hotels you" accent="love" />
      </PageTitle>

      <View style={{ paddingHorizontal: GUTTER, gap: 30, paddingBottom: 40 }}>
        <HotelSearch loved={loved} />

        <View style={{ gap: 12 }}>
          <Text variant="label" accessibilityRole="header">
            Brands you love
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {PICK_BRANDS.map((b) => (
              <Chip key={b.id} label={b.name} selected={p.brands.includes(b.id)} onPress={() => toggleBrand(b.id)} />
            ))}
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <Text variant="label" accessibilityRole="header">
            Your budget a night
          </Text>
          <View style={{ gap: 8 }} accessibilityRole="radiogroup">
            {BUDGET_KEYS.map((k) => {
              const on = p.budget === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => setPrefs({ ...p, budget: on ? null : k })}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${BUDGETS[k].label}, ${BUDGETS[k].sub}`}
                  accessibilityHint={on ? 'Tap again to clear' : undefined}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    padding: 14,
                    borderRadius: radius.lg,
                    borderWidth: on ? 2 : 1,
                    borderColor: on ? colors.olive : colors.line,
                    backgroundColor: on ? colors.sageSoft : pressed ? colors.sand : colors.card,
                  })}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 16, color: colors.ink }}>{BUDGETS[k].label}</Text>
                    <Text variant="small">{BUDGETS[k].sub}</Text>
                  </View>
                  <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 0 : 1.5, borderColor: colors.muted, backgroundColor: on ? colors.olive : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {on && <Text style={{ color: colors.onDark, fontFamily: fonts.sansSemiBold, fontSize: 13, lineHeight: 16 }}>✓</Text>}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <Text variant="label" accessibilityRole="header">
            What you look for
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {STYLES.map((s) => (
              <Chip key={s} label={STYLE_LABEL[s]} selected={p.styles.includes(s)} onPress={() => toggleStyle(s)} />
            ))}
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <Button title={saving ? 'Saving…' : 'Save'} kind="accent" size="lg" onPress={save} disabled={saving || !prefs} />
          {anything && (
            <Pressable onPress={() => setPrefs(EMPTY_HOTEL_PREFS)} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center', padding: 6 }}>
              <Text variant="link">Clear all</Text>
            </Pressable>
          )}
          <Text variant="tiny" style={{ textAlign: 'center' }}>
            Kept on this phone. Every hotel’s score uses it straight away.
          </Text>
        </View>
      </View>
    </Screen>
  );
}

/**
 * "Hotels you love": search every hotel we know (forgiving of partial names, slips and sound-alikes: "ecos" finds
 * Ikos), tap ♥ to love one, or add one yourself when we don't know it (name and place). Loved hotels are listed
 * underneath, newest first, and show first on their place page.
 */
function HotelSearch({ loved }: { loved: LovedHotel[] }) {
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [where, setWhere] = useState<Place | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const hits = searchHotels(query, 8);

  async function toggle(h: HotelHit) {
    setBusy(true);
    setMessage(null);
    try {
      if (isLoved(loved, h.name, h.place)) await unloveHotel(h.name, h.place);
      else await loveHotel({ name: h.name, place: h.place, country: h.country, slug: h.slug, custom: false });
    } catch (e) {
      setMessage({ text: (e as Error).message, error: true });
    }
    setBusy(false);
  }

  async function addOwn() {
    if (!name.trim() || !where) return;
    setBusy(true);
    setMessage(null);
    try {
      const saved = await loveHotel({ name, place: where.name, country: where.country, slug: slugForPlaceName(where.name), custom: true });
      setMessage({ text: saved === 'account' ? `Added ${name.trim()}. We’ll check it and add it to ${APP_NAME} properly.` : `Added ${name.trim()}.`, error: false });
    } catch (e) {
      setMessage({ text: (e as Error).message, error: true });
      setBusy(false);
      return;
    }
    setBusy(false);
    setAdding(false);
    setName('');
    setWhere(null);
    setQuery('');
  }

  return (
    <View style={{ gap: 12 }}>
      {/* Not "Hotels you love" again: that's the page's title just above. */}
      <Text variant="label" accessibilityRole="header">
        Find a hotel
      </Text>
      <Input
        value={query}
        onChangeText={(q) => {
          setQuery(q);
          setAdding(false);
        }}
        placeholder="Search for a hotel, e.g. Ikos Kissamos"
        accessibilityLabel="Search for a hotel you love"
        autoCorrect={false}
        icon={<SearchIcon color={colors.muted} />}
      />
      {query.trim().length >= 2 && (
        <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, overflow: 'hidden' }}>
          {hits.map((h, i) => {
            const on = isLoved(loved, h.name, h.place);
            return (
              <Pressable
                key={`${h.name}|${h.place}`}
                onPress={() => toggle(h)}
                disabled={busy}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${h.name}, ${h.where}. ${on ? 'Loved. Tap to remove' : 'Tap to love it'}`}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: colors.sand, backgroundColor: pressed ? colors.sageSoft : 'transparent' })}
              >
                <View style={{ flex: 1 }}>
                  <Text variant="strong" numberOfLines={1}>
                    {h.name}
                  </Text>
                  <Text variant="tiny" numberOfLines={1}>
                    {[h.type, h.where, h.priceFrom != null ? `from £${h.priceFrom}` : null].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <Text style={{ fontSize: 22, lineHeight: 26, color: on ? colors.accentDeep : colors.muted }}>{on ? '♥' : '♡'}</Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => {
              setAdding(true);
              setName(query.trim());
            }}
            accessibilityRole="button"
            style={({ pressed }) => ({ paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: hits.length ? 1 : 0, borderTopColor: colors.sand, backgroundColor: pressed ? colors.sageSoft : 'transparent' })}
          >
            <Text variant="link">{hits.length ? 'Not here? Add it yourself' : `Can’t find “${query.trim()}”? Add it yourself`}</Text>
          </Pressable>
        </View>
      )}
      {adding && (
        <View style={{ gap: 10, padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.sageSoft }}>
          <Text variant="strong">Add a hotel</Text>
          <Input value={name} onChangeText={setName} placeholder="Hotel name" accessibilityLabel="Hotel name" autoCorrect={false} />
          <PlacePicker value={where} onChange={setWhere} places={ALL_PLACES} placeholder="Where is it? e.g. Kissamos, Crete" accessibilityLabel="Where the hotel is" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Add and love it" kind="accent" size="sm" onPress={addOwn} disabled={busy || !name.trim() || !where} style={{ flex: 1 }} />
            <Button title="Cancel" kind="outline" size="sm" onPress={() => setAdding(false)} style={{ flex: 1 }} />
          </View>
        </View>
      )}
      {!!message && (
        <Text variant="small" accessibilityLiveRegion="polite" style={{ color: message.error ? colors.accentText : colors.olive }}>
          {message.text}
        </Text>
      )}
      {loved.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {loved.map((h) => (
            <Pressable
              key={`${h.name}|${h.place}`}
              onPress={() => unloveHotel(h.name, h.place).catch((e: Error) => setMessage({ text: e.message, error: true }))}
              accessibilityRole="button"
              accessibilityLabel={`${h.name}, ${h.place}. Loved. Tap to remove`}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%', paddingLeft: 12, paddingRight: 10, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: pressed ? colors.blushSoft : colors.card, borderWidth: 1, borderColor: colors.line })}
            >
              <Text style={{ color: colors.accentDeep, fontSize: 13 }}>♥</Text>
              <Text variant="small" numberOfLines={1} style={{ color: colors.ink, flexShrink: 1 }}>
                {h.name}
              </Text>
              <Text variant="tiny" numberOfLines={1} style={{ flexShrink: 0 }}>
                {h.place}
                {h.custom ? ' · added by you' : ''}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 14, marginLeft: 2 }}>×</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
