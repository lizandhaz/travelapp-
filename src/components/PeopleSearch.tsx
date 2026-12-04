import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { APP_NAME } from '@/constants/brand';
import { appWidth, colors, fonts, GUTTER } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { fetchKnownInvitees, searchInvitees } from '@/lib/boardSharing';
import { canAdd, MIN_REMOTE, plainQuery, rankInvitees, type Invitee } from '@/lib/inviteSearch';
import { useTripPhoto } from '@/lib/useTripPhoto';
import { Avatar } from './Avatar';
import { SearchIcon } from './Icons';
import { Text } from './Text';
import { Input } from './ui';

/**
 * Invite people by typing their name (owner, 4 Dec 2026), the same on "Start a new board" and a board's "Invite"
 * sheet. Matches show under the box as you type (people you know from the first letter, anyone else on the app from
 * two; lib/inviteSearch.ts ranks them); tap one to add them as a chip (× takes them off) and the box clears for the
 * next name. Nobody found: "Share an invite link" for friends who aren't on the app yet.
 *
 * Keeping the box and its matches above the keyboard is the page's job: a page with `<Screen revealFields>`, or a sheet
 * with useFieldReveal + useKeyboardOverlap (BoardSharing's Sheet), scrolls the box to the top when it's focused.
 */
export function PeopleSearch({
  picked,
  onChange,
  onShareLink,
  already,
  max = 20,
}: {
  picked: Invitee[];
  onChange: (people: Invitee[]) => void;
  /** "Share an invite link", offered when nobody matches. */
  onShareLink?: () => void;
  /** People already on the board ('member') or invited, shown but not addable. */
  already?: Map<string, 'member' | 'invited'>;
  /** How many more people the board has room for. */
  max?: number;
}) {
  const { session } = useAuth();
  const me = session?.user.id ?? null;
  const input = useRef<ComponentRef<typeof Input>>(null);
  const [query, setQuery] = useState('');
  const [known, setKnown] = useState<Invitee[] | null>(null);
  const [found, setFound] = useState<{ q: string; people: Invitee[] } | null>(null);

  useEffect(() => {
    let live = true;
    fetchKnownInvitees()
      .then((k) => live && setKnown(k))
      .catch(() => live && setKnown([]));
    return () => {
      live = false;
    };
  }, []);

  // Everyone else on the app, from two letters, a moment after typing stops.
  const q = plainQuery(query);
  useEffect(() => {
    if (q.length < MIN_REMOTE) return;
    let live = true;
    const t = setTimeout(() => {
      searchInvitees(q).then((people) => live && setFound({ q, people }));
    }, 220);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  const remote = found && q.length >= MIN_REMOTE && found.q === q ? found.people : [];
  const searching = q.length >= MIN_REMOTE && found?.q !== q;
  const matches = q ? rankInvitees(q, known ?? [], remote, me) : [];
  const full = picked.length >= max;

  function add(p: Invitee) {
    if (!canAdd(picked, p.id, me, max) || already?.has(p.id)) return;
    onChange([...picked, p]);
    setQuery('');
    input.current?.focus();
  }

  return (
    <View style={{ gap: 10 }}>
      {picked.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityLabel={`Added: ${picked.map((p) => p.name).join(', ')}`}>
          {picked.map((p) => (
            <PersonChip key={p.id} person={p} onRemove={() => onChange(picked.filter((x) => x.id !== p.id))} />
          ))}
        </View>
      )}
      <Input
        ref={input}
        value={query}
        onChangeText={setQuery}
        placeholder="Type a name or @username"
        accessibilityLabel="Type a name or @username to invite"
        autoCorrect={false}
        autoCapitalize="none"
        autoComplete="off"
        returnKeyType="done"
        submitBehavior="submit"
        onSubmitEditing={() => {
          const first = matches.find((p) => !already?.has(p.id) && !picked.some((x) => x.id === p.id));
          if (first) add(first);
        }}
        icon={<SearchIcon color={colors.muted} />}
      />
      {!!q && (
        <View accessibilityRole="list">
          {full && (
            <Text variant="tiny" style={{ paddingVertical: 6 }}>
              A board can have up to 20 people.
            </Text>
          )}
          {matches.map((p) => {
            const on = already?.get(p.id);
            const added = picked.some((x) => x.id === p.id);
            const disabled = !!on || added || full;
            return (
              <Pressable
                key={p.id}
                onPress={() => add(p)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityState={{ disabled }}
                accessibilityLabel={`${p.name}, @${p.handle}${on === 'member' ? ', on the board' : on === 'invited' ? ', invited' : added ? ', added' : ''}`}
                accessibilityHint={disabled ? undefined : 'Adds them to the invite'}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: pressed ? colors.sageSoft : undefined, opacity: disabled && !on && !added ? 0.5 : 1 })}
              >
                <PersonFace person={p} size={36} />
                <View style={{ flex: 1 }}>
                  <Text variant="strong" numberOfLines={1}>
                    {p.name}
                  </Text>
                  <Text variant="tiny" numberOfLines={1}>
                    @{p.handle}
                  </Text>
                </View>
                <Text variant="tiny" style={{ color: colors.olive, fontFamily: fonts.sansSemiBold }}>
                  {on === 'member' ? 'On the board' : on === 'invited' ? 'Invited' : added ? 'Added' : 'Add'}
                </Text>
              </Pressable>
            );
          })}
          {matches.length === 0 && (searching || !known) && <ActivityIndicator color={colors.accent} style={{ paddingVertical: 10 }} />}
          {matches.length === 0 && !searching && !!known && q.length >= MIN_REMOTE && (
            <View style={{ gap: 4, paddingVertical: 8 }}>
              <Text variant="small">No one found</Text>
              {!!onShareLink && (
                <Pressable onPress={onShareLink} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-start' }}>
                  <Text variant="small">
                    Not on {APP_NAME} yet? <Text variant="link">Share an invite link</Text>
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

/** Their picture (when you're allowed to see it), else initials. */
function PersonFace({ person, size }: { person: Pick<Invitee, 'name' | 'avatarPath'>; size: number }) {
  const uri = useTripPhoto(person.avatarPath);
  return <Avatar name={person.name} uri={uri} size={size} />;
}

/** Someone you've added: face, name and ×. */
function PersonChip({ person, onRemove }: { person: Invitee; onRemove: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 3, paddingRight: 4, height: 34, borderRadius: 17, backgroundColor: colors.sageSoft, borderWidth: 1, borderColor: colors.line, maxWidth: appWidth() - GUTTER * 2 }}>
      <PersonFace person={person} size={26} />
      <Text variant="small" numberOfLines={1} style={{ color: colors.ink, flexShrink: 1, maxWidth: appWidth() - GUTTER * 2 - 70 }}>
        {person.name}
      </Text>
      <Pressable onPress={onRemove} accessibilityRole="button" accessibilityLabel={`Remove ${person.name}`} hitSlop={10} style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 16, lineHeight: 18, color: colors.muted }}>×</Text>
      </Pressable>
    </View>
  );
}
