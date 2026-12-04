import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';

import { APP_NAME } from '@/constants/brand';
import { colors, fonts, GUTTER } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { faceStack, firstName, inviteLink, inviteMessage, isHiddenName, ROLE_LABEL, type BoardPerson } from '@/lib/boardPeople';
import { boardInviteCode, inviteToBoard, leaveBoard, removeBoardMember, setBoardMemberRole, setItemNote } from '@/lib/boardSharing';
import type { Invitee } from '@/lib/inviteSearch';
import { useKeyboardOverlap } from '@/lib/keyboard';
import { shareText } from '@/lib/share';
import { useTripPhoto } from '@/lib/useTripPhoto';
import { Avatar } from './Avatar';
import { PeopleSearch } from './PeopleSearch';
import { Text } from './Text';
import { Button, Card, Chip, Input, RevealProvider, useFieldReveal } from './ui';

/**
 * Shared boards (owner, 4 Dec 2026): the faces in a board's header, "Who's on this board", inviting people (typing
 * their name, PeopleSearch, or an invite link for friends not on the app yet) and notes.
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
  // A focused box (the invite search, a note) scrolls up under the heading, with room under it for its matches.
  const { scrollRef, contentRef, reveal } = useFieldReveal();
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
        <ScrollView ref={scrollRef} contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: 32 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
          <RevealProvider reveal={reveal} content={contentRef}>
            <View style={{ gap: 14 }}>{children}</View>
          </RevealProvider>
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
  const [picked, setPicked] = useState<Invitee[]>([]);
  const [role, setRole] = useState<'editor' | 'viewer'>('editor');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [codeNote, setCodeNote] = useState<string | null>(null);

  // Already on the board or invited: shown in the matches, but not addable. A board has room for 20 besides its owner.
  const already = new Map(people.filter((p) => p.role !== 'owner' && (p.status === 'member' || p.status === 'invited')).map((p) => [p.userId, p.status as 'member' | 'invited']));
  const room = Math.max(0, 20 - already.size);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const n = await inviteToBoard(boardId, picked.map((p) => p.id), role);
      setSent(n ? `Invited ${picked.map((p) => firstName(p.name)).join(', ')}. They’ll get a Postcard to accept.` : 'They’re already invited.');
      setPicked([]);
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  // Behind the scenes a link carries the board's join code (lib/boardInviteLink.ts); nobody sees or types the code.
  async function shareLink(action: 'get' | 'new' = 'get') {
    setCodeNote(null);
    try {
      const c = await boardInviteCode(boardId, action);
      if (!c) return;
      setCode(c);
      if (action === 'new') return setCodeNote('New link made. The old one no longer works.');
      const done = await shareText(boardName, inviteMessage(boardName, inviteLink(c), APP_NAME, profile?.name));
      if (done === 'copied') setCodeNote('Invite link copied. Paste it into a message.');
      else if (done === false) setCodeNote('Sharing isn’t available here.');
    } catch (e) {
      setCodeNote(e instanceof Error ? e.message : 'Something went wrong.');
    }
  }

  async function linkOff() {
    try {
      await boardInviteCode(boardId, 'off');
      setCode(null);
      setCodeNote('The link is off. Nobody new can join with it.');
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
      <PeopleSearch picked={picked} onChange={(xs) => (setPicked(xs), setSent(null))} already={already} max={room} onShareLink={() => shareLink('get')} />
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

      <View style={{ gap: 10, marginTop: 10 }}>
        <Text variant="subheading">Friends not on {APP_NAME} yet?</Text>
        <Text variant="small">Send them a link. It opens the board, or asks them to join {APP_NAME} first, and they can edit with you.</Text>
        <Button title="Share an invite link" kind="outline" onPress={() => shareLink('get')} />
        {!!code && (
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24 }}>
            <Pressable onPress={() => shareLink('new')} accessibilityRole="button" accessibilityLabel="Make a new link (the old one stops working)" hitSlop={8}>
              <Text variant="link">New link</Text>
            </Pressable>
            <Pressable onPress={linkOff} accessibilityRole="button" hitSlop={8}>
              <Text variant="link">Turn the link off</Text>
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
