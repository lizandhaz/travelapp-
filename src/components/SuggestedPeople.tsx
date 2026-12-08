import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { colors, fonts, radius } from '@/constants/theme';
import { getForAccount, setForAccount } from '@/lib/accountStore';
import { follow } from '@/lib/friends';
import { exampleSuggestions, rankSuggestions, type RankedSuggestion } from '@/lib/suggest';
import { fetchSuggestedPeople } from '@/lib/suggestedPeople';
import { useTaste } from '@/lib/taste';
import { PersonFace } from './Avatar';
import { Row } from './cards';
import { CloseIcon, PeopleIcon } from './Icons';
import { Text } from './Text';
import { ExampleTag, SectionHeader } from './ui';

/** Cards you've closed with × (people's ids, and 'contacts'), kept on the phone for each account. */
const HIDDEN_KEY = 'home-suggested-hidden';
const CARD_W = 156;

/**
 * "Suggested for you" in Home's feed (owner, 8 Dec 2026, after Beli's row; was "Popular on COVA" for people who
 * followed nobody): a Connect contacts card, then people with taste like yours who are popular here, each with the
 * truest reason ("Also loves beaches and islands", "Similar taste to you", "Follows you", "12 followers") and Follow.
 * Every card has a × that hides it for good. Real people are public adults only (the database's suggested_people());
 * the example friends (each marked EXAMPLE) fill in only for someone who follows nobody yet.
 */
export function SuggestedPeople({ examples, onConnect }: { examples: boolean; onConnect: () => void }) {
  const t = useTaste();
  const [people, setPeople] = useState<RankedSuggestion[] | null>(null);
  const [hidden, setHidden] = useState<string[] | null>(null);
  const me = { tags: t.profile.tags, confidence: t.profile.confidence };
  const key = JSON.stringify(me);
  useEffect(() => {
    let live = true;
    const { tags, confidence } = JSON.parse(key) as typeof me;
    fetchSuggestedPeople()
      .catch(() => [])
      .then((real) => live && setPeople(rankSuggestions(real.length || !examples ? real : exampleSuggestions(), { tags, confidence }, 12)));
    return () => {
      live = false;
    };
  }, [key, examples]);
  useEffect(() => {
    getForAccount(HIDDEN_KEY)
      .then((raw) => setHidden(raw ? (JSON.parse(raw) as string[]) : []))
      .catch(() => setHidden([]));
  }, []);
  if (!people || !hidden) return null;
  const hide = (id: string) => {
    const next = [...hidden, id];
    setHidden(next);
    setForAccount(HIDDEN_KEY, JSON.stringify(next)).catch(() => {});
  };
  const shown = people.filter((p) => !hidden.includes(p.id));
  const contacts = !hidden.includes('contacts');
  if (!shown.length && !contacts) return null;
  return (
    <View style={{ paddingTop: 18, paddingBottom: 20, backgroundColor: colors.bg }}>
      <SectionHeader action="See all" onAction={() => router.push('/find-friends')}>
        <Text variant="subheading" accessibilityRole="header">Suggested for you</Text>
      </SectionHeader>
      <Row>
        {contacts && <ContactsCard onConnect={onConnect} onHide={() => hide('contacts')} />}
        {shown.map((p) => (
          <PersonCard key={p.id} person={p} onHide={() => hide(p.id)} />
        ))}
      </Row>
    </View>
  );
}

/** A card's ×, top left (EXAMPLE sits top right). */
function HideCard({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={10} style={{ position: 'absolute', top: 8, left: 8, padding: 3, zIndex: 2 }}>
      <CloseIcon color={colors.muted} size={14} />
    </Pressable>
  );
}

const cardStyle = { width: CARD_W, alignItems: 'center', gap: 4, paddingTop: 30, paddingBottom: 16, paddingHorizontal: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card } as const;

/**
 * "Connect contacts" (after Beli's): opens the phone's share sheet with a link to the app, so you can send it to people
 * in your contacts. The app doesn't read or upload your contacts (that would need a database change and a privacy check).
 */
function ContactsCard({ onConnect, onHide }: { onConnect: () => void; onHide: () => void }) {
  return (
    <View style={cardStyle}>
      <HideCard label="Hide Connect contacts" onPress={onHide} />
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.sageSoft, alignItems: 'center', justifyContent: 'center' }}>
        <PeopleIcon color={colors.action} size={28} />
      </View>
      <Text numberOfLines={1} style={{ fontFamily: fonts.sansBold, fontSize: 14, lineHeight: 20, color: colors.ink, marginTop: 6 }}>
        Connect contacts
      </Text>
      <Text variant="tiny" numberOfLines={2} style={{ textAlign: 'center', minHeight: 48, color: colors.ink, marginTop: 2 }}>
        Invite friends from your phone
      </Text>
      <Pressable
        onPress={onConnect}
        accessibilityRole="button"
        accessibilityLabel="Invite friends from your contacts"
        hitSlop={6}
        style={({ pressed }) => ({ marginTop: 8, alignSelf: 'stretch', alignItems: 'center', paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.action, opacity: pressed ? 0.85 : 1 })}
      >
        <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.onDark }}>Invite</Text>
      </Pressable>
    </View>
  );
}

function PersonCard({ person: p, onHide }: { person: RankedSuggestion; onHide: () => void }) {
  const [state, setState] = useState<'none' | 'busy' | 'following' | 'requested'>('none');
  const profile = p.example ? `/person/${p.id}` : `/user/${p.id}`;
  const onFollow = async () => {
    if (state !== 'none') return;
    if (p.example) return setState('following');
    setState('busy');
    try {
      setState(await follow(p.id));
    } catch {
      setState('none');
    }
  };
  const done = state === 'following' || state === 'requested';
  return (
    <Pressable
      onPress={() => router.push(profile as never)}
      accessibilityRole="link"
      accessibilityLabel={`${p.name}${p.handle ? `, @${p.handle}` : ''}. ${p.reason}. Open their profile`}
      style={({ pressed }) => [cardStyle, { opacity: pressed ? 0.85 : 1 }]}
    >
      <HideCard label={`Hide ${p.name}`} onPress={onHide} />
      {p.example && (
        <View style={{ position: 'absolute', top: 8, right: 8 }}>
          <ExampleTag />
        </View>
      )}
      <PersonFace name={p.name} avatarPath={p.avatarPath} size={56} />
      <Text numberOfLines={1} style={{ fontFamily: fonts.sansBold, fontSize: 15, lineHeight: 20, color: colors.ink, marginTop: 6 }}>
        {p.name}
      </Text>
      {!!p.handle && (
        <Text variant="tiny" numberOfLines={1}>
          @{p.handle}
        </Text>
      )}
      <Text variant="tiny" numberOfLines={2} style={{ textAlign: 'center', minHeight: 32, color: colors.ink, marginTop: 2 }}>
        {p.reason}
      </Text>
      <Pressable
        onPress={onFollow}
        disabled={state !== 'none'}
        accessibilityRole="button"
        accessibilityLabel={done ? (state === 'following' ? `Following ${p.name}` : `Asked to follow ${p.name}`) : `Follow ${p.name}`}
        hitSlop={6}
        style={{ marginTop: 8, alignSelf: 'stretch', alignItems: 'center', paddingVertical: 8, borderRadius: radius.pill, backgroundColor: done ? colors.card : colors.action, borderWidth: 1, borderColor: done ? colors.line : colors.action }}
      >
        <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 14, color: done ? colors.ink : colors.onDark }}>
          {state === 'following' ? 'Following' : state === 'requested' ? 'Requested' : state === 'busy' ? '…' : 'Follow'}
        </Text>
      </Pressable>
    </Pressable>
  );
}
