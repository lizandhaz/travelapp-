import { REC } from './recWeights';

/**
 * Friends in the recommendation engine (one model shared by places, stays, restaurants and things to do; owner, 4 Dec
 * 2026: "trusted because your friends loved them").
 *  - How each friend rates: their own average and spread, so someone who gives everything 9.5 isn't a rave every time
 *    (shrunk towards a neutral 8 until they've rated a few things).
 *  - How far to trust them: their taste against yours (the kinds of place they rate above their own average), how
 *    alike you scored places you've both been, hotels you both loved, and trips you went on together. "Your taste is
 *    similar" is only said once that's measured on at least three things.
 *  - What they make of one thing: one vote per friend, read against a neutral 8 and (more) against their own average,
 *    weighted by trust; no friend gives more than half of what friends can add; someone new counts half.
 * Only friends whose trips you're allowed to see ever reach here (lib/taste.tsx); the example friends only count until
 * you follow someone real, and any reason naming one says "(example)".
 * Pure (tests/recEngine.test.mjs, tests/recommend.test.mjs).
 */

type Tags = Record<string, number>;

/** One rating a friend has given a place (from a trip they shared with you). */
export type FriendRatingIn = { friend: string; placeKey: string; score: number; tags?: Tags; example?: boolean };
/** One hotel or restaurant a friend picked (their score, or null for a recommendation). */
export type FriendPickIn = { friend: string; kind: 'stay' | 'eat'; name: string; score: number | null; example?: boolean };

export type FriendInfo = {
  /** Their usual score (shrunk towards 8 while they’ve rated little). */
  centre: number;
  /** How widely they score. */
  spread: number;
  /** How many things they've rated. */
  n: number;
  /** −1 (opposite taste) … 1 (the same). */
  alike: number;
  /** How many things that's measured on. */
  measured: number;
  /** REC.friends.trust.min … max. */
  trust: number;
  /** Trust × (half for someone new). */
  weight: number;
  /** "Your taste is similar" may be said. */
  similar: boolean;
  example: boolean;
};
export type FriendModel = Record<string, FriendInfo>;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/** Cosine similarity that keeps signs: −1 (opposite tastes) to 1 (the same). */
export function signedSimilarity(a: Tags, b: Tags): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const v of Object.values(a)) na += v * v;
  for (const [k, v] of Object.entries(b)) {
    nb += v * v;
    dot += (a[k] ?? 0) * v;
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/** An unknown friend (a pick from someone we have no ratings for): neutral, and new. */
export function defaultFriend(example = false): FriendInfo {
  return { centre: REC.friends.neutral, spread: 1, n: 0, alike: 0, measured: 0, trust: 1, weight: REC.friends.newAccount.newShare, similar: false, example };
}

/**
 * Every friend's rating habits and how far to trust them. `you.lovedHotels` are hotelKey()s; `together` counts trips
 * you were tagged on together, per friend.
 */
export function friendModel(
  ratings: FriendRatingIn[],
  you: { tags: Tags; been: Record<string, number>; confidence: number; lovedHotels?: string[] },
  picks: FriendPickIn[] = [],
  together: Record<string, number> = {},
  hotelKey: (name: string) => string = (s) => s.trim().toLowerCase(),
): FriendModel {
  const F = REC.friends;
  const out: FriendModel = {};
  const names = new Set([...ratings.map((r) => r.friend), ...picks.map((p) => p.friend)]);
  for (const friend of names) {
    const mine = ratings.filter((r) => r.friend === friend);
    const theirPicks = picks.filter((p) => p.friend === friend);
    const scores = [...mine.map((r) => r.score), ...theirPicks.map((p) => p.score).filter((s): s is number => s != null)];
    const n = scores.length;
    const mean = n ? scores.reduce((a, b) => a + b, 0) / n : F.neutral;
    const variance = n ? scores.reduce((a, s) => a + (s - mean) ** 2, 0) / n : 1;
    const centre = (n * mean + F.shrink * F.neutral) / (n + F.shrink);
    const spread = Math.max(0.35, Math.sqrt((n * variance + F.shrink * 1) / (n + F.shrink)));

    // Their taste: the kinds of place they rate above their own usual.
    const theirs: Tags = {};
    // (Their taste is read against their own usual, so someone who rates everything highly still has a taste.)
    for (const r of mine) for (const [t, v] of Object.entries(r.tags ?? {})) theirs[t] = (theirs[t] ?? 0) + (r.score - centre) * v;
    const youKnown = you.confidence >= 0.5 && Object.keys(you.tags).length > 0;
    const tasteAlike = mine.length && youKnown ? signedSimilarity(you.tags, theirs) * Math.min(1, mine.length / 4) : 0;
    // Places you've both been: how close your scores are.
    const shared = mine.filter((r) => you.been[r.placeKey] != null);
    const agree = shared.length ? clamp(1 - shared.reduce((a, r) => a + Math.abs(r.score - you.been[r.placeKey]), 0) / shared.length / 1.5, -1, 1) * Math.min(1, shared.length / 3) : 0;
    // Hotels you both loved, and trips together.
    const loved = new Set(you.lovedHotels ?? []);
    const bothLoved = theirPicks.filter((p) => p.kind === 'stay' && (p.score ?? 0) >= 8.5 && loved.has(hotelKey(p.name))).length;
    const trips = together[friend] ?? 0;
    const alike = clamp(0.7 * tasteAlike + 0.6 * agree + 0.25 * Math.min(2, bothLoved) + 0.15 * Math.min(2, trips), -1, 1);
    const measured = (youKnown ? Math.min(3, mine.length) : 0) + shared.length + bothLoved + trips;
    const trust = clamp(1 + F.trust.slope * alike, F.trust.min, F.trust.max);
    const example = [...mine, ...theirPicks].some((x) => x.example);
    out[friend] = {
      centre,
      spread,
      n,
      alike,
      measured,
      trust,
      weight: trust * (n < F.newAccount.trips ? F.newAccount.newShare : 1),
      similar: measured >= F.similar.minMeasured && alike >= F.similar.alike,
      example,
    };
  }
  return out;
}

/** A friend's name as we say it in a reason: example friends say so (owner, 4 Dec 2026). */
export function friendLabel(name: string, info: FriendInfo | undefined): string {
  return info?.example ? `${name} (example)` : name;
}

/** One friend's say on one thing. */
export type FriendVote = { friend: string; score: number | null; back?: boolean | null; example?: boolean };

/** How much a friend liked something, about −1.5 … 1.5: against a neutral 8 and (more) against their own usual. */
export function likingOf(v: FriendVote, info: FriendInfo): number {
  const F = REC.friends;
  if (v.score == null) return F.noScore + (v.back ? F.back : 0);
  const absolute = clamp((v.score - F.neutral) / 1.5, -1.5, 1.5);
  const relative = clamp((v.score - info.centre) / info.spread, -2, 2);
  const liking = F.mix.absolute * absolute + F.mix.relative * relative + (v.back ? F.back : v.back === false ? -F.back : 0);
  // A good score (8+) never counts against a place, even from someone who usually scores higher: it was still good.
  return v.score >= F.neutral ? Math.max(0, liking) : liking;
}

export type FriendsPart = {
  value: number;
  /** "Maya loved it, and your taste is similar" / "Maya (example) gave it 9.1" / "Tom gave it 5.5". */
  reason: string | null;
  /** How many friends counted. */
  count: number;
  /** 0–1: how much there is to go on (more trusted friends → more). */
  sureness: number;
  /** The friend whose say counted most, and their score. */
  top: { friend: string; score: number | null } | null;
};

/** What friends make of one thing: points (signed), and the line that says so. */
export function friendsPart(votes: FriendVote[], model: FriendModel): FriendsPart {
  const F = REC.friends;
  const byFriend = new Map<string, { v: number; vote: FriendVote; liking: number }>();
  for (const vote of votes) {
    const info = model[vote.friend] ?? defaultFriend(vote.example);
    const liking = likingOf(vote, info);
    const raw = F.perFriend * liking * info.weight;
    const v = raw >= 0 ? Math.min(raw, F.up * F.maxShare) : Math.max(raw, -F.down * F.maxShare);
    const had = byFriend.get(vote.friend);
    if (!had || Math.abs(v) > Math.abs(had.v)) byFriend.set(vote.friend, { v, vote, liking });
  }
  const ups = [...byFriend.entries()].filter(([, x]) => x.v > 0).sort((a, b) => b[1].v - a[1].v);
  const downs = [...byFriend.entries()].filter(([, x]) => x.v < 0).sort((a, b) => a[1].v - b[1].v);
  const up = Math.min(F.up, ups.reduce((a, [, x], i) => a + x.v * (F.more[i] ?? 0.1), 0));
  const down = Math.max(-F.down, downs.reduce((a, [, x], i) => a + x.v * (F.more[i] ?? 0.1), 0));
  const value = up + down;
  const count = byFriend.size;
  const sureness = 1 - Math.exp(-[...byFriend.keys()].reduce((a, f) => a + (model[f]?.weight ?? 0.5), 0) / 1.5);
  const lead = value >= 0 ? ups[0] : downs[0];
  if (!lead) return { value, reason: null, count, sureness, top: null };
  const [name, { vote }] = lead;
  const info = model[name];
  const label = friendLabel(name, info ?? (vote.example ? defaultFriend(true) : undefined));
  let reason: string;
  if (value < 0) reason = vote.score != null ? `${label} gave it ${vote.score.toFixed(1)}` : `${label} wasn’t keen`;
  else {
    // "Loved it": a clear rave for them (however new they are; how much it counts is the points, not the words).
    const lovers = ups.filter(([, x]) => x.liking >= 0.5).length;
    reason =
      lovers >= 2
        ? `${label} and ${lovers - 1} more ${lovers === 2 ? 'friend' : 'friends'} loved it`
        : info?.similar
          ? `${label} loved it, and your taste is similar`
          : vote.score != null
            ? `${label} gave it ${vote.score.toFixed(1)}`
            : `Recommended by ${label}`;
  }
  return { value, reason, count, sureness, top: { friend: name, score: vote.score } };
}
