import type { Companions } from './trips';
import { photos, type PhotoName } from './photos';
import { placeDetails, type PlaceDetail } from './placeDetails';
import { friendsFeed, getPlace } from './sample';

/**
 * A friend's trip summary (sample content for now): what they rated it, who they went with, how
 * long they stayed, where they stayed, where they ate, what they did and their tips. Built from the
 * Friends feed, or from the place's details where that friend is named. Used by the friend's trip
 * page and by Postcards. Real friends' trips arrive with friends (plan Step 3).
 */
export type FriendTrip = {
  id: string;
  who: string;
  face: PhotoName | null;
  slug: string;
  place: string;
  region: string;
  month: string;
  score: number;
  quote: string | null;
  /** Who they went with, and how many nights, if they said. */
  companions: Companions | null;
  nights: number | null;
  photos: PhotoName[];
  /** A real trip's photos (private links), used instead of `photos`. */
  photoUrls?: string[];
  /** A real trip's country (sample trips use the place's). */
  country?: string;
  /** A real person's profile picture (private link), used instead of `face`. */
  faceUrl?: string | null;
  stay: { name: string; type: string; score: number | null; sub: string | null; photo: PhotoName | null; wouldReturn?: boolean | null } | null;
  /** "Would you go back?" (owner, Nov 2026). null = not answered. */
  wouldReturn?: boolean | null;
  eats: PlaceDetail['eats'];
  dos: PlaceDetail['dos'];
  tips: PlaceDetail['tips'];
};


/** Photo i of a trip, as props for PhotoFill / PhotoTile / PhotoStamp: { photo } or { uri }, or null. */
export function tripPic(t: FriendTrip, i: number): { photo?: PhotoName; uri?: string } | null {
  if (t.photoUrls) return t.photoUrls[i] ? { uri: t.photoUrls[i] } : null;
  return t.photos[i] ? { photo: t.photos[i] } : null;
}

export const tripId = (who: string, slug: string) => `${who}-${slug}`.toLowerCase();
export const friendTripId = (f: { who: string; slug: string }) => tripId(f.who, f.slug);

/** The place as it reads in "Maya's Maldives trip" (no leading "The"). */
export const tripPlace = (t: { place: string }) => t.place.replace(/^The\s+/i, '');

/** "With friends", "On their own"… */
export function companionsLabel(c: Companions): string {
  return { solo: 'On their own', partner: 'With their partner', friends: 'With friends', family: 'With family', work: 'For work' }[c];
}

// Who they went with and how long for (sample).
const EXTRAS: Record<string, { companions: Companions; nights: number }> = {
  'maya-hydra': { companions: 'partner', nights: 6 },
  'maya-maldives': { companions: 'partner', nights: 7 },
  'maya-marrakech': { companions: 'friends', nights: 4 },
  'priya-positano': { companions: 'partner', nights: 4 },
  'tom-kyoto': { companions: 'friends', nights: 7 },
};

const isPhoto = (name: string): name is PhotoName => name in photos;

/** Sample friends' "Would you go back?": yes for 8.5 and over, no under 7, otherwise not answered. */
export const sampleWouldReturn = (score: number): boolean | null => (score >= 8.5 ? true : score < 7 ? false : null);
const stripQuotes = (q: string | null) => (q ? q.replace(/^[“"]|[”"]$/g, '') : null);

export function getTrip(who: string, slug: string): FriendTrip | null {
  const place = getPlace(slug);
  const detail = placeDetails[slug];
  if (!place) return null;
  const feed = friendsFeed.find((f) => f.who === who && f.slug === slug);
  const said = detail?.said.find((s) => s.who === who);
  if (!feed && !said?.score) return null;
  const id = tripId(who, slug);
  const theirs = <T extends { from: string | null }>(list: T[] | undefined) => (list ?? []).filter((x) => x.from === who);
  const stayed = detail?.stays.find((s) => (feed ? s.name === feed.stayName : (s.sub ?? '').includes(`${who} stayed`)));
  const more = [1, 2, 3, 4, 5].map((n) => `${slug}-${n}`).filter(isPhoto);
  const extras = EXTRAS[id] ?? { companions: 'friends' as Companions, nights: 4 };
  return {
    id,
    who,
    face: feed?.face ?? said?.face ?? null,
    slug,
    place: feed?.place ?? place.name,
    region: feed?.region ?? place.region,
    month: feed?.month ?? said!.month,
    score: feed?.score ?? said!.score!,
    quote: stripQuotes(feed?.quote ?? said?.quote ?? null),
    ...extras,
    wouldReturn: sampleWouldReturn(feed?.score ?? said!.score!),
    // A feed post without photos stays without photos on their trip and postcard too.
    photos: feed && !feed.photo ? [] : [...new Set([...(feed?.photo ? [feed.photo] : []), ...more])],
    stay: feed
      ? { name: feed.stayName, type: feed.stayType, score: feed.stayScore, sub: stayed?.sub ?? null, photo: stayed?.photo ?? null, wouldReturn: feed.stayScore != null ? sampleWouldReturn(feed.stayScore) : null }
      : stayed
        ? { name: stayed.name, type: stayed.type, score: stayed.score, sub: stayed.sub, photo: stayed.photo, wouldReturn: stayed.score != null ? sampleWouldReturn(stayed.score) : null }
        : null,
    eats: theirs(detail?.eats).slice(0, 4),
    dos: theirs(detail?.dos).slice(0, 4),
    tips: theirs(detail?.tips).slice(0, 3),
  };
}

/** A trip by its id ("maya-hydra"). */
export function getFriendTrip(id: string): FriendTrip | null {
  const dash = id.indexOf('-');
  if (dash < 1) return null;
  const who = id.slice(0, dash);
  return getTrip(who.charAt(0).toUpperCase() + who.slice(1), id.slice(dash + 1));
}

/** Each friend who's been to a sample place, once, with whether they'd go back (null = didn't say). */
export function friendsBack(slug: string, who: string[]): { who: string; back: boolean | null }[] {
  return [...new Set(who)].map((w) => ({ who: w, back: getTrip(w, slug)?.wouldReturn ?? null }));
}

/**
 * The one friends line on a place page (owner, 30 Nov 2026: "it said 2 friends but 1 of 1 would go back"). Counted from
 * the same friends whose faces show beside it, so it always adds up: "2 friends would go back", "Jonah would go back",
 * "1 of 2 friends would go back" (a friend who didn't say isn't counted as a yes), "2 friends have been" / "Jonah has
 * been" when none said yes, and nothing (null) when no friend has been.
 */
export function goBackLine(people: { who: string; back: boolean | null }[]): string | null {
  const n = people.length;
  if (!n) return null;
  const yes = people.filter((p) => p.back === true).length;
  if (n === 1) return yes ? `${people[0].who} would go back` : `${people[0].who} has been`;
  if (yes === n) return `${n} friends would go back`;
  if (yes) return `${yes} of ${n} friends would go back`;
  return `${n} friends have been`;
}

/**
 * The same count, short enough for the corner of the score card (owner, 4 Dec 2026: "small, compact, top right"): the
 * faces say who, so the words only count: "1 would go back", "3 would go back", "1 of 2 would go back", "2 have been",
 * "1 has been"; null when no friend has been.
 */
export function goBackShort(people: { who: string; back: boolean | null }[]): string | null {
  const n = people.length;
  if (!n) return null;
  const yes = people.filter((p) => p.back === true).length;
  if (yes === n) return `${n} would go back`;
  if (yes) return `${yes} of ${n} would go back`;
  return n === 1 ? '1 has been' : `${n} have been`;
}
