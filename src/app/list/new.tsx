import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';

import { PinIcon } from '@/components/Icons';
import { PeopleSearch } from '@/components/PeopleSearch';
import { photoForItem, placeSlugForItem } from '@/components/lists';
import { PhotoFill } from '@/components/Photo';
import { Text } from '@/components/Text';
import { PlacePicker } from '@/components/trip/PlacePicker';
import { BackButton, Button, ErrorNotice, Field, Input, PageTitle, Screen, Segmented } from '@/components/ui';
import { APP_NAME } from '@/constants/brand';
import { colors, fonts, GUTTER, radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { addToBoard, createBoard, fetchBoard, updateBoard, type Board, type ItemKind } from '@/lib/boards';
import { inviteLink, inviteMessage } from '@/lib/boardPeople';
import { boardInviteCode, inviteToBoard } from '@/lib/boardSharing';
import { boardDestination, canBeDestination, destinationGroups, type BoardLayout } from '@/lib/boardShape';
import { countryOf } from '@/lib/knownPlaces';
import type { PhotoName } from '@/lib/photos';
import { getPlace } from '@/lib/sample';
import { invitedLine, type Invitee } from '@/lib/inviteSearch';
import { shareText } from '@/lib/share';
import { fetchPlaces, type Place, type Visibility } from '@/lib/trips';

const WHO = [
  ['private', 'Just me'],
  ['friends', 'Followers'],
] as const;

/** Good cover photos to pick from, after the destination's own photos and the photos of places already on the board. */
const COVER_CHOICES: PhotoName[] = ['maldives-1', 'own-maldives-hammock', 'como-1', 'own-corfu', 'paris-1', 'own-skiing', 'own-whitsundays', 'own-las-vegas', 'own-victoria-falls', 'own-tuscany'];

/** A place's photos (its page's, or the one we have for its name). */
function photosOfPlace(p: { name: string; slug?: string | null } | null): PhotoName[] {
  if (!p?.name) return [];
  const slug = p.slug ?? placeSlugForItem({ slug: null, name: p.name });
  const page = slug ? getPlace(slug) : null;
  const one = photoForItem({ slug, name: p.name });
  return [...new Set([...(page?.photo ? [page.photo] : []), ...(page?.photos ?? []), ...(one ? [one] : [])])];
}

/**
 * Make a new board, or edit one (?id=…). First the kind of board (owner, Nov 2026): "A trip to one place" (pick the
 * place: its name, photo and "Crete, Greece" label come from it) or "A collection of places". Coming from "Save to a
 * board" (?place=…, or a hotel/restaurant with ?kind=…&parent=…), that place (or its place) is the starting point and
 * the thing being saved is added to the new board. Editing can change the type where it makes sense.
 */
export default function ListForm() {
  const { id, place, country, slug, kind: itemKind, parent, parentSlug } = useLocalSearchParams<{
    id?: string;
    place?: string;
    country?: string;
    slug?: string;
    kind?: ItemKind;
    parent?: string;
    parentSlug?: string;
  }>();
  const editing = !!id;
  const savingSpot = !!place && !!itemKind && itemKind !== 'place';
  // Saving something to a new board: its place is the board's destination to start with.
  const start: Place | null = savingSpot ? (parent ? { name: parent, country: country ?? '' } : null) : place ? { name: place, country: country ?? '' } : null;
  const [layout, setLayout] = useState<BoardLayout | null>(editing ? null : start ? 'destination' : null);
  const [destination, setDestination] = useState<Place | null>(start);
  const [name, setName] = useState(start?.name ?? '');
  const [named, setNamed] = useState(false); // typed their own name, so picking a place no longer changes it
  const [visibility, setVisibility] = useState<Visibility>('private');
  const [boardKind, setBoardKind] = useState<'list' | 'wish'>('list');
  const [cover, setCover] = useState<string | null>(null);
  const [board, setBoard] = useState<Board | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ message: string } | null>(null);
  // "Plan it with" (owner, 4 Dec 2026): people to invite as the board is made, and an invite link to share once it is.
  const { profile } = useAuth();
  const [invitees, setInvitees] = useState<Invitee[]>([]);
  const [shareLinkAfter, setShareLinkAfter] = useState(false);

  useEffect(() => {
    fetchPlaces().then(setPlaces);
  }, []);
  useEffect(() => {
    if (!id) return;
    fetchBoard(id)
      .then((b) => {
        if (!b) return setError({ message: 'That board couldn’t be found. It may have been deleted.' });
        setBoard(b);
        setName(b.name);
        setNamed(true);
        setVisibility(b.visibility);
        setBoardKind(b.kind);
        setCover(b.cover);
        setLayout(b.layout);
        const d = boardDestination(b.items);
        setDestination(d ? { name: d.place.name, country: d.place.country } : null);
      })
      .catch((e: Error) => setError({ message: e.message }))
      .finally(() => setLoading(false));
  }, [id]);

  const tooLong = name.trim().length > 60;
  const isWish = boardKind === 'wish';
  const placesOnBoard = board ? destinationGroups(board.items).filter((g) => g.place.name) : [];
  const canOnePlace = !board || canBeDestination(board.items);
  const destSlug = destination ? placeSlugForItem({ slug: slug && !savingSpot ? slug : savingSpot ? parentSlug || null : null, name: destination.name }) : null;
  const coverChoices = [
    ...new Set([
      ...(layout === 'destination' ? photosOfPlace(destination ? { name: destination.name, slug: destSlug } : null) : []),
      ...placesOnBoard.flatMap((g) => photosOfPlace({ name: g.place.name, slug: g.place.slug })),
      ...COVER_CHOICES,
    ]),
  ];
  const needsPlace = layout === 'destination' && !destination && !(board && placesOnBoard.length === 1);

  function pickDestination(p: Place | null) {
    setDestination(p);
    if (p && !named) setName(p.name);
    setCover(null); // the new place's photo, by default
  }

  async function save() {
    if (!name.trim() || tooLong || !layout || needsPlace) return;
    setSaving(true);
    setError(null);
    try {
      const dest = destination ? { ...destination, country: countryOf(destination), slug: destSlug } : null;
      if (editing && board) {
        await updateBoard(board.id, isWish ? { visibility, cover } : { name, visibility, cover, layout });
        // Made into a one-place board with no place on it yet: the chosen place becomes its destination.
        if (!isWish && layout === 'destination' && dest && placesOnBoard.length === 0) await addToBoard(board.id, dest);
        router.back();
        return;
      }
      const newId = await createBoard(name, visibility, layout);
      if (cover) await updateBoard(newId, { cover });
      if (layout === 'destination' && dest) await addToBoard(newId, dest);
      // Invites go out once the board is made, as from a board's Invite sheet (editors). The board is there either way.
      let inviteProblem: string | null = null;
      if (invitees.length) {
        try {
          await inviteToBoard(newId, invitees.map((p) => p.id), 'editor');
        } catch (e) {
          inviteProblem = e instanceof Error ? e.message : 'Something went wrong.';
        }
      }
      if (shareLinkAfter) {
        try {
          const code = await boardInviteCode(newId, 'get');
          if (code) await shareText(name.trim(), inviteMessage(name.trim(), inviteLink(code), APP_NAME, profile?.name));
        } catch {
          inviteProblem = inviteProblem ?? 'The invite link couldn’t be made.';
        }
      }
      if (inviteProblem) Alert.alert('Your board is made', `${inviteProblem} You can invite people from the board.`);
      if (place) {
        if (savingSpot) await addToBoard(newId, { name: place, country: country ?? '', slug: null, kind: itemKind, parentName: parent || null, parentSlug: parentSlug || null });
        else if (layout === 'collection') await addToBoard(newId, { name: place, country: country ?? '', slug: slug || null });
        router.back();
      } else {
        router.replace(`/list/${newId}`);
      }
    } catch (e) {
      setError({ message: e instanceof Error ? e.message : 'Something went wrong. Please try again.' });
      setSaving(false);
    }
  }

  const title = editing ? (isWish ? 'Want to go' : 'Edit your board') : place ? `Save ${place} to a new board` : 'Start a new board';

  return (
    <Screen revealFields keyboardShouldPersistTaps="handled">
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14 }}>
        <BackButton />
      </View>
      <PageTitle label={editing ? 'Edit board' : 'New board'}>
        <Text variant="title">{title}</Text>
      </PageTitle>
      {loading ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <View style={{ paddingHorizontal: GUTTER, gap: 22, paddingBottom: 40 }}>
          {!isWish && (
            <Field label={editing ? 'Board type' : 'What’s this board for?'}>
              <View style={{ gap: 10 }} accessibilityRole="radiogroup">
                <TypeCard
                  selected={layout === 'destination'}
                  disabled={!canOnePlace}
                  onPress={() => setLayout('destination')}
                  title="A trip to one place"
                  line={canOnePlace ? 'One destination, with its hotels, restaurants and things to do.' : `This board has ${placesOnBoard.length} places. Remove all but one to make it a one-place board.`}
                  art={<PinIcon color={layout === 'destination' ? colors.onDark : colors.olive} size={22} />}
                />
                <TypeCard
                  selected={layout === 'collection'}
                  onPress={() => setLayout('collection')}
                  title="A collection of places"
                  line="Several destinations, each with the spots you save there."
                  art={<Stack on={layout === 'collection'} />}
                />
              </View>
            </Field>
          )}

          {layout === 'destination' && !isWish && (!board || placesOnBoard.length === 0) && (
            <Field label="Which place?">
              <PlacePicker value={destination} onChange={pickDestination} places={places} placeholder="Search a city, island or region" accessibilityLabel="The place this board is about" />
            </Field>
          )}
          {layout === 'destination' && !isWish && board && placesOnBoard.length === 1 && (
            <Text variant="small">This board is about {placesOnBoard[0].place.name}.</Text>
          )}

          {(layout || isWish) && (
            <>
              {!isWish && (
                <Field label="Name" hint={tooLong ? 'Keep it to 60 characters or fewer.' : undefined}>
                  <Input
                    value={name}
                    onChangeText={(t) => {
                      setName(t);
                      setNamed(true);
                    }}
                    placeholder={layout === 'destination' ? 'Crete, Kyoto…' : 'Summer 2027, Honeymoon ideas…'}
                    accessibilityLabel="Board name"
                    maxLength={80}
                    returnKeyType="done"
                    onSubmitEditing={save}
                  />
                </Field>
              )}
              <Field label="Cover photo">
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  <CoverChoice label={layout === 'destination' ? (destination?.name ?? 'Place photo') : 'Collage'} photo={layout === 'destination' ? (photosOfPlace(destination ? { name: destination.name, slug: destSlug } : null)[0] ?? undefined) : undefined} selected={cover == null} onPress={() => setCover(null)} />
                  {coverChoices.map((p) => (
                    <CoverChoice key={p} photo={p} selected={cover === p} onPress={() => setCover(p)} />
                  ))}
                </ScrollView>
              </Field>
              <Field label="Who can see this" hint={visibility === 'friends' ? 'People who follow you will see this board. You can share it any time with the Share button.' : undefined}>
                <Segmented options={WHO} value={visibility} onChange={setVisibility} label="Who can see this" />
              </Field>
              {!editing && !isWish && (
                <Field label="Plan it with" hint={invitees.length ? invitedLine(invitees.map((p) => p.name)) : undefined}>
                  <PeopleSearch picked={invitees} onChange={setInvitees} onShareLink={() => setShareLinkAfter(true)} />
                  {shareLinkAfter && (
                    <Pressable onPress={() => setShareLinkAfter(false)} accessibilityRole="button" accessibilityLabel="You’ll get an invite link to share when the board’s made. Undo" hitSlop={6}>
                      <Text variant="small">
                        You’ll get an invite link to share when the board’s made. <Text variant="link">Undo</Text>
                      </Text>
                    </Pressable>
                  )}
                </Field>
              )}
            </>
          )}
          <ErrorNotice error={error} />
          <Button title={saving ? 'Saving…' : editing ? 'Save' : 'Create board'} disabled={saving || !name.trim() || tooLong || (!isWish && !layout) || needsPlace} onPress={save} />
        </View>
      )}
    </Screen>
  );
}

/** One of the two kinds of board, as a card you tap. */
function TypeCard({ selected, disabled = false, onPress, title, line, art }: { selected: boolean; disabled?: boolean; onPress: () => void; title: string; line: string; art: React.ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={`${title}. ${line}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: radius.lg, borderWidth: selected ? 2 : 1, borderColor: selected ? colors.olive : colors.line, backgroundColor: selected ? colors.sageSoft : pressed ? colors.sand : colors.card, opacity: disabled ? 0.55 : 1 })}
    >
      <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: selected ? colors.olive : colors.bg, borderWidth: selected ? 0 : 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>{art}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 18, lineHeight: 23, color: colors.ink }}>{title}</Text>
        <Text variant="small">{line}</Text>
      </View>
    </Pressable>
  );
}

/** Three small stacked cards: a collection. */
function Stack({ on }: { on: boolean }) {
  const c = on ? colors.onDark : colors.olive;
  return (
    <View style={{ width: 24, height: 22 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ position: 'absolute', left: i * 4, top: 8 - i * 4, width: 14, height: 14, borderRadius: 3, borderWidth: 1.6, borderColor: c, backgroundColor: on ? colors.olive : colors.bg }} />
      ))}
    </View>
  );
}

/** One cover option: a photo, or the default (the place's photo, or "Collage" of the board's places). */
function CoverChoice({ photo, label, selected, onPress }: { photo?: PhotoName; label?: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label ? `${label} (default)` : `Cover photo ${photo}`}
      style={{ width: 76, height: 76, borderRadius: 14, overflow: 'hidden', borderWidth: selected ? 3 : 1, borderColor: selected ? colors.action : colors.line, backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}
    >
      {photo ? <PhotoFill photo={photo} /> : null}
      {!!label && (
        <View style={photo ? { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', paddingVertical: 2 } : undefined}>
          <Text variant="tiny" numberOfLines={1} style={{ color: photo ? colors.onDark : colors.ink, textAlign: 'center', paddingHorizontal: 4 }}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
