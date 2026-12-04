import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';

import { APP_NAME } from '@/constants/brand';
import { colors, fonts, GUTTER, radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { faceStack, firstName, inviteMessage, isHiddenName, looksLikeCode, ROLE_LABEL, showCode, type BoardPerson } from '@/lib/boardPeople';
import { boardInviteCode, inviteToBoard, joinBoardWithCode, leaveBoard, removeBoardMember, setBoardMemberRole, setItemNote } from '@/lib/boardSharing';
import { fetchFollows, type FollowRow } from '@/lib/friends';
import { useKeyboardOverlap } from '@/lib/keyboard';
import { shareText } from '@/lib/share';
import { useTripPhoto } from '@/lib/useTripPhoto';
import { Avatar } from './Avatar';
import { SearchIcon } from './Icons';
import { Text } from './Text';
import { Button, Card, Chip, Input } from './ui';

/**
 * Shared boards (owner, 4 Dec 2026): the faces in a board's header, "Who's on this board", inviting people (people
 * you follow or who follow you, or a join code for friends not on the app yet), notes, and joining with a code.
 */

/** One face: their picture, or initials. */
export function Face({ person, size = 28, ring = false }: { person: Pick<BoardPerson, 'name' | 'avatarPath'>; size?: number; ring?: boolean }) {
  const uri = useTripPhoto(person.avatarPath);
  return (
    <View style={ring ? { borderRadius: size / 2 + 2, borderWidth: 2, borderColor: colors.card } : undefined}>
      <Avatar name={isHiddenName(person.name) ? '?' : person.name} uri={uri} size={size} />
    </View>
  );
}

/** Up to four overlapping faces, then "+3". */
export function FaceStack({ people, size = 28 }: { people: BoardPerson[]; size?: number }) {
  const { faces, more } = faceStack(people);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {faces.map((p, i) => (
        <View key={p.userId} style={{ marginLeft: i ? -size * 0.32 : 0 }}>
          <Face person={p} size={size} ring />
        </View>
      ))}
      {more > 0 && (
        <View style={{ marginLeft: -size * 0.32, width: size + 4, height: size + 4, borderRadius: size / 2 + 2, backgroundColor: colors.sageSoft, borderWidth: 2, borderColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: size * 0.4, color: colors.olive }}>+{more}</Text>
        </View>
      )}
    </View>
  );
}

/** A page sheet with a heading and a Done/Cancel link. */
function Sheet({ visible, title, onClose, closeLabel = 'Done', children }: { visible: boolean; title: string; onClose: () => void; closeLabel?: string; children: React.ReactNode }) {
  const root = useRef<ComponentRef<typeof View>>(null);
  const overlap = useKeyboardOverlap(root);
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View ref={root} style={{ flex: 1, backgroundColor: colors.bg, paddingBottom: overlap }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: GUTTER, paddingTop: 18, paddingBottom: 10 }}>
          <Text variant="heading" accessibilityRole="header" style={{ flex: 1 }}>
            {title}
          </Text>
          <Pressable onPress={onClose} accessibilityRole="button" hitSlop={10}>
            <Text variant="link">{closeLabel}</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: 32, gap: 14 }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

/** A thin line between rows. */
const rowStyle = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line };

/**
 * "Who's on this board": the owner, members (the owner can switch them between Can edit and Can view, or take them
 * off) and open invites; "Invite people" for the owner, "Leave this board" for everyone else.
 */
export function MembersSheet({
  visible,
  boardId,
  boardName,
  people,
  isOwner,
  onClose,
  onInvite,
  onChanged,
  onLeft,
}: {
  visible: boolean;
  boardId: string;
  boardName: string;
  people: BoardPerson[];
  isOwner: boolean;
  onClose: () => void;
  onInvite: () => void;
  onChanged: () => void;
  onLeft: () => void;
}) {
  const { session } = useAuth();
  const myId = session?.user.id ?? '';
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const list = people
    .filter((p) => p.status !== 'former')
    .sort((a, b) => (a.role === 'owner' ? -1 : b.role === 'owner' ? 1 : a.status === b.status ? (a.joinedAt ?? '').localeCompare(b.joinedAt ?? '') : a.status === 'member' ? -1 : 1));

  async function act(key: string, work: () => Promise<void>, after = onChanged) {
    setBusy(key);
    setError(null);
    try {
      await work();
      setConfirm(null);
      after();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <Sheet visible={visible} title="Who’s on this board" onClose={onClose}>
      <View>
        {list.map((p) => {
          const me = p.userId === myId;
          const name = me ? 'You' : p.name;
          const invited = p.status === 'invited';
          const canManage = isOwner && !me && p.role !== 'owner';
          return (
            <View key={p.userId} style={{ ...rowStyle, flexWrap: 'wrap' }}>
              <Pressable
                disabled={me || !p.handle}
                onPress={() => {
                  onClose();
                  router.push(`/user/${p.userId}`);
                }}
                accessibilityRole={me || !p.handle ? 'text' : 'link'}
                accessibilityLabel={`${name}, ${invited ? 'invited' : ROLE_LABEL[p.role ?? 'viewer']}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 160 }}
              >
                <Face person={p} size={40} />
                <View style={{ flex: 1 }}>
                  <Text variant="strong" numberOfLines={1}>
                    {name}
                  </Text>
                  <Text variant="tiny" numberOfLines={1}>
                    {[p.handle ? `@${p.handle}` : null, invited ? 'Invited' : ROLE_LABEL[p.role ?? 'viewer']].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              </Pressable>
              {canManage && confirm !== p.userId && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  {!invited && (
                    <Pressable
                      disabled={!!busy}
                      onPress={() => act(p.userId, () => setBoardMemberRole(boardId, p.userId, p.role === 'viewer' ? 'editor' : 'viewer'))}
                      accessibilityRole="button"
                      accessibilityLabel={p.role === 'viewer' ? `Let ${p.name} edit` : `Make ${p.name} view only`}
                      hitSlop={8}
                    >
                      <Text variant="small" style={{ color: colors.accentText, fontFamily: fonts.sansSemiBold }}>
                        {busy === p.userId ? '…' : p.role === 'viewer' ? 'Let them edit' : 'View only'}
                      </Text>
                    </Pressable>
                  )}
                  <Pressable onPress={() => setConfirm(p.userId)} accessibilityRole="button" accessibilityLabel={invited ? `Cancel ${p.name}'s invite` : `Remove ${p.name}`} hitSlop={8}>
                    <Text variant="small" style={{ color: colors.muted, fontFamily: fonts.sansSemiBold }}>
                      {invited ? 'Cancel' : 'Remove'}
                    </Text>
                  </Pressable>
                </View>
              )}
              {canManage && confirm === p.userId && (
                <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10 }}>
                  <Text variant="small" style={{ flex: 1 }}>
                    {invited ? `Cancel the invite to ${firstName(p.name)}?` : `Take ${firstName(p.name)} off? What they added stays.`}
                  </Text>
                  <Button title="Keep" kind="outline" size="sm" onPress={() => setConfirm(null)} />
                  <Button title={invited ? 'Cancel it' : 'Remove'} size="sm" disabled={!!busy} onPress={() => act(p.userId, () => removeBoardMember(boardId, p.userId))} />
                </View>
              )}
            </View>
          );
        })}
      </View>
      {!!error && (
        <Text variant="small" style={{ color: colors.accentText }} accessibilityRole="alert">
          {error}
        </Text>
      )}
      {isOwner ? (
        <Button title="Invite people" onPress={onInvite} />
      ) : confirm === 'leave' ? (
        <Card tone="cream" style={{ padding: 16, gap: 10 }}>
          <Text variant="strong">Leave “{boardName}”?</Text>
          <Text variant="small">It won’t be in your Saved any more. Anything you added stays on the board.</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Stay" kind="outline" size="sm" style={{ flex: 1 }} onPress={() => setConfirm(null)} />
            <Button title={busy ? 'Leaving…' : 'Leave'} size="sm" style={{ flex: 1 }} disabled={!!busy} onPress={() => act('leave', () => leaveBoard(boardId), onLeft)} />
          </View>
        </Card>
      ) : (
        <Pressable onPress={() => setConfirm('leave')} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 6 }}>
          <Text variant="link">Leave this board</Text>
        </Pressable>
      )}
    </Sheet>
  );
}

/**
 * "Invite to Trips with Haz": search the people you follow and who follow you, tick them, choose Can edit or Can
 * view, Send. Under it, a join code to share with friends who aren't on the app yet.
 */
export function BoardInviteSheet({
  visible,
  boardId,
  boardName,
  people,
  onClose,
  onDone,
}: {
  visible: boolean;
  boardId: string;
  boardName: string;
  people: BoardPerson[];
  onClose: () => void;
  onDone: () => void;
}) {
  const { profile } = useAuth();
  const [known, setKnown] = useState<FollowRow[] | null>(null);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [role, setRole] = useState<'editor' | 'viewer'>('editor');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [codeNote, setCodeNote] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    let live = true;
    fetchFollows()
      .then((f) => {
        if (!live) return;
        // People you know: you follow them or they follow you (accepted), each once.
        const seen = new Set<string>();
        setKnown([...f.following, ...f.followers].filter((p) => !seen.has(p.userId) && seen.add(p.userId)).sort((a, b) => a.name.localeCompare(b.name)));
      })
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [visible]);

  const on = new Map(people.filter((p) => p.status !== 'former').map((p) => [p.userId, p.status]));
  const q = query.trim().toLowerCase().replace(/^@/, '');
  const shown = (known ?? []).filter((p) => !q || p.name.toLowerCase().includes(q) || p.handle.toLowerCase().startsWith(q));

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const n = await inviteToBoard(boardId, picked, role);
      const names = (known ?? []).filter((p) => picked.includes(p.userId)).map((p) => firstName(p.name));
      setSent(n ? `Invited ${names.join(', ')}. They’ll get a Postcard to accept.` : 'They’re already invited.');
      setPicked([]);
      setQuery('');
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function shareCode(action: 'get' | 'new' = 'get') {
    setCodeNote(null);
    try {
      const c = await boardInviteCode(boardId, action);
      if (!c) return;
      setCode(c);
      if (action === 'new') return setCodeNote('New code made. The old one no longer works.');
      const done = await shareText(boardName, inviteMessage(boardName, c, APP_NAME, profile?.name));
      if (done === 'copied') setCodeNote('Invite copied. Paste it into a message.');
      else if (done === false) setCodeNote('Sharing isn’t available here. Send them the code above.');
    } catch (e) {
      setCodeNote(e instanceof Error ? e.message : 'Something went wrong.');
    }
  }

  async function codeOff() {
    try {
      await boardInviteCode(boardId, 'off');
      setCode(null);
      setCodeNote('The code is off. Nobody new can join with it.');
    } catch (e) {
      setCodeNote(e instanceof Error ? e.message : 'Something went wrong.');
    }
  }

  return (
    <Sheet
      visible={visible}
      title={`Invite to ${boardName}`}
      onClose={() => {
        setSent(null);
        setError(null);
        setCodeNote(null);
        setPicked([]);
        onClose();
      }}
      closeLabel={picked.length ? 'Cancel' : 'Done'}
    >
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }} accessibilityRole="radiogroup" accessibilityLabel="What they can do">
        <Chip label="Can edit" selected={role === 'editor'} onPress={() => setRole('editor')} accessibilityLabel="Can edit: add and remove places, and write notes" />
        <Chip label="Can view" selected={role === 'viewer'} onPress={() => setRole('viewer')} accessibilityLabel="Can view: look and heart places" />
      </View>
      <Text variant="tiny">{role === 'editor' ? 'They can add and remove places, hotels and restaurants, and write notes.' : 'They can look and heart places, but not change anything.'}</Text>
      <Input value={query} onChangeText={setQuery} placeholder="Search people you follow" accessibilityLabel="Search people you follow" autoCorrect={false} autoCapitalize="none" icon={<SearchIcon color={colors.muted} />} />
      {picked.length > 0 && <Button title={busy ? 'Inviting…' : `Invite ${picked.length}`} disabled={busy} onPress={send} />}
      {!!sent && (
        <Text variant="small" style={{ color: colors.olive }} accessibilityRole="alert">
          {sent}
        </Text>
      )}
      {!!error && (
        <Text variant="small" style={{ color: colors.accentText }} accessibilityRole="alert">
          {error}
        </Text>
      )}
      {!known && !error ? (
        <ActivityIndicator color={colors.accent} />
      ) : known && known.length === 0 ? (
        <Text variant="small">You can invite people you follow or who follow you. Or send a code below.</Text>
      ) : (
        <View>
          {shown.length === 0 && <Text variant="small">No one you follow matches “{query.trim()}”.</Text>}
          {shown.map((p) => {
            const status = on.get(p.userId);
            const ticked = picked.includes(p.userId);
            return (
              <Pressable
                key={p.userId}
                disabled={!!status}
                onPress={() => setPicked((xs) => (ticked ? xs.filter((x) => x !== p.userId) : [...xs, p.userId]))}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: ticked || !!status, disabled: !!status }}
                accessibilityLabel={`${p.name}, @${p.handle}${status === 'member' ? ', on the board' : status === 'invited' ? ', invited' : ''}`}
                style={rowStyle}
              >
                <Avatar name={p.name} size={38} />
                <View style={{ flex: 1 }}>
                  <Text variant="strong" numberOfLines={1}>
                    {p.name}
                  </Text>
                  <Text variant="tiny" numberOfLines={1}>
                    @{p.handle}
                  </Text>
                </View>
                {status ? (
                  <Text variant="tiny" style={{ color: colors.olive }}>
                    {status === 'member' ? 'On the board' : 'Invited'}
                  </Text>
                ) : (
                  <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: ticked ? colors.action : colors.line, backgroundColor: ticked ? colors.action : colors.card, alignItems: 'center', justifyContent: 'center' }}>
                    {ticked && <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 13, lineHeight: 15, color: colors.onDark }}>✓</Text>}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={{ gap: 10, marginTop: 10 }}>
        <Text variant="subheading">Friends not on {APP_NAME} yet?</Text>
        <Text variant="small">Send them a code. Once they’ve joined {APP_NAME}, they enter it in Saved → “Join a board with a code”, and can edit with you.</Text>
        {!!code && (
          <Card tone="cream" style={{ padding: 14, alignItems: 'center', gap: 4 }}>
            <Text variant="label">Join code</Text>
            <Text selectable style={{ fontFamily: fonts.displayBold, fontSize: 28, letterSpacing: 2, color: colors.ink }} accessibilityLabel={`Join code ${code.split('').join(' ')}`}>
              {showCode(code)}
            </Text>
          </Card>
        )}
        <Button title="Share a join code" kind="outline" onPress={() => shareCode('get')} />
        {!!code && (
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24 }}>
            <Pressable onPress={() => shareCode('new')} accessibilityRole="button" hitSlop={8}>
              <Text variant="link">New code</Text>
            </Pressable>
            <Pressable onPress={codeOff} accessibilityRole="button" hitSlop={8}>
              <Text variant="link">Turn the code off</Text>
            </Pressable>
          </View>
        )}
        {!!codeNote && (
          <Text variant="small" accessibilityRole="alert">
            {codeNote}
          </Text>
        )}
      </View>
    </Sheet>
  );
}

/** A short note on something on a board ("Go in June, before it's busy"). */
export function NoteSheet({ item, onClose, onSaved }: { item: { id: string; name: string; note: string | null } | null; onClose: () => void; onSaved: () => void }) {
  const [text, setText] = useState(item?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forItem, setForItem] = useState(item?.id);
  if (item?.id !== forItem) {
    setForItem(item?.id);
    setText(item?.note ?? '');
    setError(null);
  }
  async function save(value: string) {
    if (!item) return;
    setBusy(true);
    setError(null);
    try {
      await setItemNote(item.id, value);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sheet visible={!!item} title={item ? `Note on ${item.name}` : 'Note'} onClose={onClose} closeLabel="Cancel">
      <Input value={text} onChangeText={(t) => setText(t.slice(0, 280))} placeholder="Why it’s on here, when to go, who wants it…" accessibilityLabel="Note" multiline autoFocus style={{ minHeight: 90, textAlignVertical: 'top' }} />
      <Text variant="tiny">{text.length} of 280</Text>
      {!!error && (
        <Text variant="small" style={{ color: colors.accentText }} accessibilityRole="alert">
          {error}
        </Text>
      )}
      <Button title={busy ? 'Saving…' : 'Save note'} disabled={busy || text.trim() === (item?.note ?? '')} onPress={() => save(text)} />
      {!!item?.note && (
        <Pressable onPress={() => save('')} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center' }}>
          <Text variant="link">Delete the note</Text>
        </Pressable>
      )}
    </Sheet>
  );
}

/** Saved → "Join a board": type the code a friend sent. */
export function JoinBoardSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function join() {
    setBusy(true);
    setError(null);
    try {
      const id = await joinBoardWithCode(code);
      setCode('');
      onClose();
      router.push(`/list/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sheet visible={visible} title="Join a board" onClose={onClose} closeLabel="Cancel">
      <Text variant="small">Enter the code a friend sent you.</Text>
      <Input
        value={code}
        onChangeText={(t) => setCode(t.toUpperCase().slice(0, 12))}
        placeholder="K7QF-M2PX"
        accessibilityLabel="Join code"
        autoCapitalize="characters"
        autoCorrect={false}
        autoFocus
        onSubmitEditing={() => looksLikeCode(code) && join()}
        style={{ fontFamily: fonts.sansSemiBold, fontSize: 20, letterSpacing: 2 }}
      />
      {!!error && (
        <Text variant="small" style={{ color: colors.accentText }} accessibilityRole="alert">
          {error}
        </Text>
      )}
      <Button title={busy ? 'Joining…' : 'Join'} disabled={busy || !looksLikeCode(code)} onPress={join} />
      <Text variant="tiny" style={{ borderRadius: radius.md }}>
        Codes are 8 letters and numbers. Capitals, spaces and dashes don’t matter.
      </Text>
    </Sheet>
  );
}
