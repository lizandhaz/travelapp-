/**
 * Destination stamps (owner, 3 Dec 2026: "use the same stamps on destination pages, to show what each place is suited
 * for"). One list of tastes for both profiles and destinations, so they can be matched: `STAMP_TAGS`, in the engine's
 * own words (beach, island…), drawn by components/TasteIcons.tsx and named by TASTE_LABELS in taste.tsx. Each
 * destination has 2 to 4, strongest first, for what it's genuinely known for (DESTINATION_TAGS.md, approved by the
 * owner). Pure, so tests/destinationTags.test.mjs checks it.
 *
 * luxury, tropical, shortbreak and golf stay in the engine for scoring (price, climate, trip length) but aren't stamps.
 */
export const STAMP_TAGS = [
  'beach', 'island', 'city', 'culture', 'history', 'food', 'coast', 'countryside', 'lakes', 'mountains', 'ski', 'hiking',
  'outdoors', 'wildlife', 'wellness', 'nightlife', 'slow', 'family', 'themeparks', 'romance', 'adventure',
] as const;
export type StampTag = (typeof STAMP_TAGS)[number];

const STAMPS = new Set<string>(STAMP_TAGS);
export const isStampTag = (t: string): t is StampTag => STAMPS.has(t);

export const DESTINATION_TAGS: Record<string, StampTag[]> = {
  algarve: ['beach', 'coast', 'family'],
  athens: ['history', 'culture', 'city', 'food'],
  avoriaz: ['ski', 'family', 'mountains'],
  barcelona: ['city', 'food', 'culture', 'nightlife'],
  bath: ['history', 'wellness', 'city'],
  borabora: ['island', 'beach', 'romance'],
  bordeaux: ['food', 'city', 'countryside'],
  brighton: ['coast', 'nightlife', 'city'],
  cambridge: ['history', 'culture', 'city'],
  capri: ['island', 'coast', 'romance'],
  chamonix: ['mountains', 'adventure', 'ski'],
  cheltenham: ['culture', 'countryside'],
  cinqueterre: ['coast', 'hiking', 'food'],
  comporta: ['beach', 'slow'],
  copenhagen: ['city', 'food', 'culture'],
  corfu: ['beach', 'island', 'family'],
  costabrava: ['coast', 'beach', 'food'],
  cotswolds: ['countryside', 'hiking', 'slow'],
  courchevel: ['ski', 'mountains'],
  crete: ['beach', 'island', 'food', 'history'],
  croatia: ['coast', 'island', 'history'],
  cyprus: ['beach', 'island', 'history'],
  deia: ['mountains', 'coast', 'romance'],
  dubai: ['city', 'beach', 'family'],
  florence: ['culture', 'history', 'food', 'city'],
  grancanaria: ['beach', 'island', 'family'],
  hamiltonisland: ['island', 'family', 'beach'],
  heidelberg: ['history', 'culture', 'city'],
  hydra: ['island', 'slow', 'romance'],
  ibiza: ['nightlife', 'beach', 'island'],
  kitzbuhel: ['ski', 'mountains', 'nightlife'],
  kyoto: ['culture', 'history', 'food'],
  seychelles: ['beach', 'island', 'slow'],
  como: ['lakes', 'romance', 'slow'],
  garda: ['lakes', 'family'],
  lakelouise: ['lakes', 'mountains', 'hiking'],
  lanzarote: ['outdoors', 'island', 'beach'],
  lasvegas: ['nightlife', 'city'],
  lisbon: ['city', 'food', 'culture', 'nightlife'],
  longleat: ['wildlife', 'family'],
  madeira: ['hiking', 'outdoors', 'coast'],
  madrid: ['city', 'culture', 'food', 'nightlife'],
  mallorca: ['beach', 'island', 'family'],
  malta: ['history', 'island', 'beach'],
  marbella: ['beach', 'nightlife'],
  marrakech: ['culture', 'food', 'history'],
  mauritius: ['beach', 'island', 'romance'],
  menorca: ['beach', 'island', 'slow'],
  milan: ['city', 'food', 'culture'],
  monaco: ['city', 'nightlife'],
  mykonos: ['nightlife', 'island', 'beach'],
  newyork: ['city', 'culture', 'food', 'nightlife'],
  nice: ['coast', 'city', 'food'],
  orlando: ['themeparks', 'family'],
  oxford: ['history', 'culture', 'city'],
  sicily: ['food', 'culture', 'history', 'city'],
  paris: ['city', 'culture', 'food', 'romance'],
  puglia: ['coast', 'food', 'slow'],
  porto: ['city', 'food', 'culture'],
  positano: ['coast', 'romance', 'food'],
  provence: ['countryside', 'food', 'slow'],
  rhodes: ['beach', 'island', 'history'],
  rome: ['history', 'culture', 'food', 'city'],
  rottnest: ['island', 'wildlife', 'beach'],
  sanfrancisco: ['city', 'food'],
  santorini: ['island', 'romance'],
  sardinia: ['beach', 'island'],
  seville: ['culture', 'history', 'city'],
  singapore: ['city', 'food', 'family'],
  southafrica: ['wildlife', 'outdoors', 'food'],
  srilanka: ['culture', 'beach', 'wildlife'],
  stanton: ['ski', 'nightlife', 'mountains'],
  stives: ['beach', 'coast', 'culture'],
  stratford: ['history', 'culture'],
  tanzania: ['wildlife', 'adventure', 'outdoors'],
  tenerife: ['beach', 'island', 'outdoors', 'family'],
  maldives: ['beach', 'island', 'romance'],
  whitsundays: ['island', 'beach', 'outdoors'],
  turks: ['beach', 'island', 'romance'],
  tuscany: ['countryside', 'food', 'slow'],
  valdisere: ['ski', 'mountains', 'nightlife'],
  valthorens: ['ski', 'nightlife', 'mountains'],
  venice: ['romance', 'culture', 'city', 'history'],
  verbier: ['ski', 'mountains', 'adventure'],
  victoriafalls: ['outdoors', 'adventure', 'wildlife'],
  warwick: ['history', 'family'],
  york: ['history', 'city', 'culture'],
  zakynthos: ['beach', 'island', 'outdoors'],
  zanzibar: ['beach', 'island', 'culture'],
  zermatt: ['ski', 'mountains', 'hiking'],
  zurich: ['city', 'lakes'],
};

/** A destination's stamps, strongest first (none for a place without a page). */
export const stampsFor = (slug: string): StampTag[] => DESTINATION_TAGS[slug] ?? [];

/** How strongly each stamp counts in the matching engine: the first fully, then a little less each. */
export const STAMP_WEIGHTS = [1, 0.9, 0.8, 0.75];

/** Which of a place's stamps match someone's tastes (in the place's order). */
export function matchingStamps(slug: string, tastes: readonly string[]): StampTag[] {
  const mine = new Set(tastes);
  return stampsFor(slug).filter((t) => mine.has(t));
}
