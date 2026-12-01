import { View } from 'react-native';

import { FeedPost } from '@/components/FeedPost';
import { Text } from '@/components/Text';
import { BackButton, Screen } from '@/components/ui';
import { colors, GUTTER } from '@/constants/theme';
import type { FeedItem } from '@/lib/sample';

/**
 * TEMPORARY (owner, 1 Dec 2026: "a preview screen with sample posts in each state"): the feed's postcard with a little,
 * some and a lot on it, so every case can be checked in one place. From Settings → Try out. Remove once signed off.
 */
const base: Pick<FeedItem, 'face' | 'region' | 'stayType' | 'stayScore' | 'posted' | 'eats' | 'tip' | 'morePhotos'> = { face: null, region: '', stayType: 'Hotel', stayScore: null, posted: '2 hours ago', eats: [], tip: null, morePhotos: [] };
const POSTS: { state: string; note: string; item: FeedItem }[] = [
  {
    state: 'Minimal',
    note: 'Just a place, date and score: the place’s photo on the front, and it doesn’t turn over.',
    item: { ...base, id: 'preview-1', who: 'Maya', place: 'Paris', country: 'France', month: 'APR 2026', photo: null, quote: null, score: 8.4, stayName: '', slug: 'paris', nights: null, companions: null },
  },
  {
    state: 'Message only',
    note: 'Their words sit in the middle of the back.',
    item: { ...base, id: 'preview-2', who: 'Tom', place: 'Lisbon', country: 'Portugal', month: 'MAY 2026', photo: 'own-lisbon-sunset', quote: '“Custard tarts still warm at Manteigaria, then sunset from the miradouro.”', score: 8.9, stayName: '', slug: 'lisbon', nights: 4, companions: 'partner' },
  },
  {
    state: 'Hotel only',
    note: 'Just where they stayed: it’s in the grey line under the name, so the card doesn’t turn over.',
    item: { ...base, id: 'preview-3', who: 'Priya', place: 'Crete', country: 'Greece', month: 'JUN 2026', photo: null, quote: null, score: 9.1, stayName: 'Domes of Elounda', slug: 'crete', nights: 7, companions: 'family' },
  },
  {
    state: 'Medium',
    note: 'A message and a hotel: the hotel in the grey line, the message on the back.',
    item: { ...base, id: 'preview-4', who: 'Maya', place: 'Hydra', country: 'Greece', month: 'SEP 2026', photo: 'own-hydra-harbour', quote: '“No cars, just donkeys and boats. Swam off the rocks every morning.”', score: 9.4, stayName: 'Hotel Leto', slug: 'hydra', nights: 5, companions: 'friends' },
  },
  {
    state: 'Full, long text',
    note: 'A long message stops with “…”, two restaurants at most, the whole tip (20 words at most).',
    item: {
      ...base,
      id: 'preview-5',
      who: 'Jonah',
      place: 'Positano',
      country: 'Italy',
      month: 'JUL 2026',
      photo: 'own-positano-town',
      quote:
        '“We spent a whole week here and still didn’t want to leave. Mornings on the beach at Fornillo, long lunches up the hill, the boat to Capri on the calmest day of the summer, and every evening a different terrace with a spritz watching the lights come on across the bay. Go in June if you can, it gets so busy in August.”',
      score: 9.6,
      stayName: 'Le Sirenuse, with the famous lemon-tree terrace',
      slug: 'positano',
      nights: 7,
      companions: 'partner',
      eats: ['Da Adolfo', 'La Sponda', 'Il Ritrovo', 'Chez Black'],
      tip: 'Take the early ferry from Positano to Capri before the day-trippers arrive, and walk down to Marina Piccola.',
      morePhotos: [{ photo: 'own-capri-faraglioni' }],
    },
  },
  {
    state: 'Country only',
    note: 'Only a country: it’s the title, with no label under it.',
    item: { ...base, id: 'preview-6', who: 'Sophie', place: 'Japan', country: 'Japan', month: 'MAR 2026', photo: 'own-kyoto-blossom', quote: '“Cherry blossom everywhere. Trains on time to the second.”', score: 9.2, stayName: '', slug: '', nights: 12, companions: 'friends' },
  },
  {
    state: 'Long place name',
    note: 'Wraps onto two lines and shrinks; no photo, so the map front.',
    item: { ...base, id: 'preview-7', who: 'Tom', place: 'Santa Margherita Ligure', country: 'Italy', month: 'AUG 2026', photo: null, quote: '“Focaccia for breakfast, Portofino on foot.”', score: 8.7, stayName: 'Grand Hotel Miramare', slug: '', nights: 3, companions: 'partner', eats: ['Trattoria dei Pescatori'] },
  },
];

export default function PostcardPreview() {
  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 6 }}>
        <BackButton />
        <Text variant="label" style={{ marginTop: 14 }}>
          Temporary
        </Text>
        <Text variant="title">Postcard preview</Text>
        <Text variant="small">Tap a postcard to turn it over. Example posts only.</Text>
      </View>
      {POSTS.map(({ state, note, item }, i) => (
        <View key={state} style={{ borderTopWidth: 1, borderTopColor: colors.line, marginTop: 18 }}>
          <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 2 }}>
            <Text variant="label">
              {i + 1}. {state}
            </Text>
            <Text variant="tiny">{note}</Text>
          </View>
          <FeedPost item={item} hint />
        </View>
      ))}
      <View style={{ height: 60 }} />
    </Screen>
  );
}
