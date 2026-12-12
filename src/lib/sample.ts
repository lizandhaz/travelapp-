import type { Companions } from './trips';
import type { PhotoName } from './photos';

/**
 * Sample content, taken from the design prototype (the "… without planning" artifact).
 * It fills Home, Explore, Saved and place pages until those parts
 * become real (see docs/plan.md, Steps C–H). Your own trips are real (lib/trips.ts).
 * Scores are out of 10 with one decimal place.
 */

export type SamplePlace = { slug: string; name: string; region: string; score: number | null; photo: PhotoName | null; photos: PhotoName[] };
export type RowItem = { slug: string; name: string; sub: string; photo: PhotoName | null; score?: number; rank?: string; /** Open the place page tailored to a search topic, e.g. golf. */ topic?: string };
export type TasteItem = { slug: string; kind: string; match: string; name: string; where: string; because: string; friends: string; photo: PhotoName | null };
export type BoardItem = { slug: string | null; kind: string; name: string; sub: string; photo: PhotoName | null; score?: number };
export type FeedItem = {
  who: string; face: PhotoName | null; place: string; region: string; month: string; photo: PhotoName | null;
  quote: string | null; score: number; stayType: string; stayName: string; stayScore: number | null; slug: string;
  /** Real trips (people you follow): the trip's id, private photo links and the country. */
  id?: string; photoUri?: string | null; faceUri?: string | null; country?: string;
  /** When they posted it ("2 hours ago"). */
  posted?: string;
  /** For the feed's details line ("6 nights · as a couple") and its strip of photos after the postcard (real trips). */
  nights?: number | null;
  companions?: Companions | null;
  morePhotos?: { photo?: PhotoName; uri?: string }[];
  /** For the back of the postcard (real trips; example posts take them from the friend's sample trip). */
  eats?: string[];
  tip?: string | null;
  /** A real person's id, so their name and face open their profile. */
  ownerId?: string;
};
export type Board = { name: string; meta: string; photos: PhotoName[] };
export type Collection = { name: string; photo: PhotoName | null; filter: string };

export const hero = {
  "slug": "como",
  "kicker": "Four friends saved it",
  "name": "Lake Como",
  "sub": "Italy · 4 friends",
  "score": 8.7,
  "photo": "como-1"
} as { slug: string; kicker: string; name: string; sub: string; score: number; photo: PhotoName };

export const rows = {
  "trending": [
    {
      "slug": "puglia",
      "rank": "#1",
      "name": "Polignano a Mare",
      "sub": "Puglia, Italy",
      "photo": "own-polignano-cove"
    },
    {
      "slug": "madeira",
      "rank": "#2",
      "name": "Madeira",
      "sub": "Portugal",
      "photo": "own-madeira-cliffs"
    },
    {
      "slug": "sicily",
      "rank": "#3",
      "name": "Palermo",
      "sub": "Sicily, Italy",
      "photo": "own-palermo-cathedral"
    },
    {
      "slug": "hydra",
      "rank": "#4",
      "name": "Hydra",
      "sub": "Greece",
      "photo": "own-hydra-harbour"
    }
  ],
  "islands": [
    {
      "slug": "maldives",
      "score": 9.4,
      "name": "The Maldives",
      "sub": "Indian Ocean",
      "photo": "own-maldives-kayak"
    },
    {
      "slug": "borabora",
      "score": 9.3,
      "name": "Bora Bora",
      "sub": "French Polynesia",
      "photo": "own-borabora-beach"
    },
    {
      "slug": "seychelles",
      "score": 9.2,
      "name": "La Digue",
      "sub": "Seychelles",
      "photo": "own-ladigue-rocks"
    },
    {
      "slug": "turks",
      "score": 9.0,
      "name": "Turks and Caicos",
      "sub": "Caribbean",
      "photo": "own-turks-beach"
    },
    {
      "slug": "zanzibar",
      "score": 8.9,
      "name": "Zanzibar",
      "sub": "Tanzania",
      "photo": "own-zanzibar-hammock"
    },
    {
      "slug": "mauritius",
      "score": 8.8,
      "name": "Mauritius",
      "sub": "Indian Ocean",
      "photo": "own-mauritius-aerial"
    }
  ],
  "weekends": [
    {
      "slug": "cotswolds",
      "score": 8.7,
      "name": "The Cotswolds",
      "sub": "1h 45m drive from London",
      "photo": "own-cotswolds-castle-combe"
    },
    {
      "slug": "stives",
      "score": 8.6,
      "name": "St Ives",
      "sub": "5h train from Paddington",
      "photo": "own-stives-harbour"
    },
    {
      "slug": "copenhagen",
      "score": 8.5,
      "name": "Copenhagen",
      "sub": "1h 50m flight",
      "photo": "own-copenhagen-nyhavn"
    },
    {
      "slug": "paris",
      "score": 8.4,
      "name": "Paris",
      "sub": "2h 16m by Eurostar",
      "photo": "own-paris-blossom"
    },
    {
      "slug": "heidelberg",
      "score": 8.4,
      "name": "Heidelberg",
      "sub": "1h 30m flight to Frankfurt",
      "photo": null
    },
    {
      "slug": "marrakech",
      "score": 8.2,
      "name": "Marrakech",
      "sub": "3h 30m flight",
      "photo": "own-marrakech-koutoubia"
    },
    {
      "slug": "lisbon",
      "score": 8.1,
      "name": "Lisbon",
      "sub": "2h 40m flight",
      "photo": "own-lisbon-sunset"
    }
  ],
  "overnight": [
    {
      "slug": "bath",
      "score": 9.1,
      "name": "Bath",
      "sub": "About 1h20 by train",
      "photo": "bath-1"
    },
    {
      "slug": "cambridge",
      "score": 8.9,
      "name": "Cambridge",
      "sub": "About 1h by train",
      "photo": "own-cambridge-kings"
    },
    {
      "slug": "york",
      "score": 8.9,
      "name": "York",
      "sub": "About 2h by train",
      "photo": "own-york-minster"
    },
    {
      "slug": "cheltenham",
      "score": 8.8,
      "name": "Cheltenham",
      "sub": "About 2h by train",
      "photo": "own-cheltenham-hills"
    },
    {
      "slug": "warwick",
      "score": 8.8,
      "name": "Warwick Castle",
      "sub": "About 1h30 by train",
      "photo": "own-warwick-autumn"
    },
    {
      "slug": "oxford",
      "score": 8.7,
      "name": "Oxford",
      "sub": "About 1h by train",
      "photo": "oxford-1"
    },
    {
      "slug": "longleat",
      "score": 8.7,
      "name": "Longleat",
      "sub": "About 2h by car",
      "photo": "own-longleat-house"
    },
    {
      "slug": "stratford",
      "score": 8.6,
      "name": "Stratford-upon-Avon",
      "sub": "About 2h by train",
      "photo": "own-stratford-aerial"
    },
    {
      "slug": "brighton",
      "score": 8.4,
      "name": "Brighton",
      "sub": "About 1h by train",
      "photo": "own-brighton-pier"
    }
  ],
  "taste": [
    {
      "slug": "crete",
      "kind": "Eat",
      "match": "95% match",
      "name": "Thalassino Ageri",
      "where": "For 2027 list",
      "because": "Because you gave Da Adolfo in Positano a 9.4",
      "friends": "1 friend has been too",
      "photo": null
    },
    {
      "slug": "kyoto",
      "kind": "Do",
      "match": "84% match",
      "name": "Tea ceremony",
      "where": "For One day",
      "because": "Because you gave the Orangerie a 9.2",
      "friends": "1 friend has been too",
      "photo": null
    },
    {
      "slug": "lisbon",
      "kind": "Café",
      "match": "96% match",
      "name": "Café Pátio Azul",
      "where": "Lisbon, Portugal",
      "because": "Because you loved the corner boulangerie in Paris",
      "friends": "New to your friends. Found by {app}",
      "photo": null
    },
    {
      "slug": "hydra",
      "kind": "Eat",
      "match": "95% match",
      "name": "Ostria",
      "where": "Hydra, Greece",
      "because": "Because you gave Da Adolfo in Positano a 9.4",
      "friends": "2 friends have been too",
      "photo": null
    },
    {
      "slug": "paris",
      "kind": "Café",
      "match": "95% match",
      "name": "Du Pain et des Idées",
      "where": "Paris, France",
      "because": "Because you loved the corner boulangerie in Paris",
      "friends": "1 friend has been too",
      "photo": null
    },
    {
      "slug": "lisbon",
      "kind": "Drink",
      "match": "93% match",
      "name": "Sunset at Senhora do Monte",
      "where": "Lisbon, Portugal",
      "because": "Because you loved sunset spritz in Positano",
      "friends": "1 friend has been too",
      "photo": "own-lisbon-sunset"
    },
    {
      "slug": "paris",
      "kind": "Do",
      "match": "93% match",
      "name": "Musée Rodin garden",
      "where": "Paris, France",
      "because": "Because you gave the Orangerie a 9.2",
      "friends": "New to your friends. Found by {app}",
      "photo": null
    },
    {
      "slug": "copenhagen",
      "kind": "Café",
      "match": "92% match",
      "name": "Kaffe Krogen",
      "where": "Copenhagen, Denmark",
      "because": "Because you loved Café des Épices in Marrakech",
      "friends": "New to your friends. Found by {app}",
      "photo": null
    },
    {
      "slug": "crete",
      "kind": "Drink",
      "match": "92% match",
      "name": "Sunset at Falassarna",
      "where": "Crete, Greece",
      "because": "Because you loved Pego beach at 8pm",
      "friends": "1 friend has been too",
      "photo": null
    },
    {
      "slug": "copenhagen",
      "kind": "Do",
      "match": "91% match",
      "name": "Louisiana museum",
      "where": "Copenhagen, Denmark",
      "because": "Because you gave the Orangerie a 9.2",
      "friends": "1 friend has been too",
      "photo": null
    },
    {
      "slug": "stives",
      "kind": "Eat",
      "match": "90% match",
      "name": "Porthminster Beach Café",
      "where": "St Ives, Cornwall, England",
      "because": "Because you gave Sal in Comporta a 9.0",
      "friends": "1 friend has been too",
      "photo": null
    },
    {
      "slug": "paris",
      "kind": "Drink",
      "match": "90% match",
      "name": "Le Perchoir Marais",
      "where": "Paris, France",
      "because": "Because you loved sunset spritz in Positano",
      "friends": "1 friend has been too",
      "photo": null
    },
    {
      "slug": "hydra",
      "kind": "Drink",
      "match": "89% match",
      "name": "Sunset Restaurant",
      "where": "Hydra, Greece",
      "because": "Because you loved Pego beach at 8pm",
      "friends": "2 friends have been too",
      "photo": null
    },
    {
      "slug": "sicily",
      "kind": "Café",
      "match": "89% match",
      "name": "Caffè Sicilia",
      "where": "Palermo, Sicily, Italy",
      "because": "Because you loved Café des Épices in Marrakech",
      "friends": "New to your friends. Found by {app}",
      "photo": null
    },
    {
      "slug": "heidelberg",
      "kind": "Drink",
      "match": "89% match",
      "name": "Philosophers' Walk at golden hour",
      "where": "Heidelberg, Germany",
      "because": "Because you loved Pego beach at 8pm",
      "friends": "1 friend has been too",
      "photo": null
    },
    {
      "slug": "stives",
      "kind": "Do",
      "match": "88% match",
      "name": "Tate St Ives",
      "where": "St Ives, Cornwall, England",
      "because": "Because you gave the Orangerie a 9.2",
      "friends": "New to your friends. Found by {app}",
      "photo": null
    },
    {
      "slug": "puglia",
      "kind": "Eat",
      "match": "88% match",
      "name": "Pescaria",
      "where": "Polignano a Mare, Puglia, Italy",
      "because": "Because you gave Ca's Patró March in Deià a 9.2",
      "friends": "1 friend has been too",
      "photo": null
    },
    {
      "slug": "crete",
      "kind": "Stay",
      "match": "87% match",
      "name": "Domes of Elounda",
      "where": "Crete, Greece",
      "because": "Because you gave Villa Limone a 9.0",
      "friends": "1 friend has been too",
      "photo": null
    },
    {
      "slug": "crete",
      "kind": "Do",
      "match": "86% match",
      "name": "Knossos at opening",
      "where": "Crete, Greece",
      "because": "Because you gave the Orangerie a 9.2",
      "friends": "New to your friends. Found by {app}",
      "photo": null
    },
    {
      "slug": "como",
      "kind": "Eat",
      "match": "85% match",
      "name": "Il Gatto Nero",
      "where": "Lake Como, Italy",
      "because": "Because you gave Sal in Comporta a 9.0",
      "friends": "1 friend has been too",
      "photo": null
    },
    {
      "slug": "heidelberg",
      "kind": "Do",
      "match": "85% match",
      "name": "Castle at opening",
      "where": "Heidelberg, Germany",
      "because": "Because you gave the Orangerie a 9.2",
      "friends": "1 friend has been too",
      "photo": null
    }
  ],
  "picked": [
    {
      "slug": "hydra",
      "score": 9.1,
      "name": "Hydra",
      "sub": "Greece",
      "photo": "own-hydra-harbour"
    },
    {
      "slug": "crete",
      "score": 8.9,
      "name": "Crete",
      "sub": "Greece",
      "photo": "crete-1"
    },
    {
      "slug": "kyoto",
      "score": 8.9,
      "name": "Kyoto",
      "sub": "Japan",
      "photo": "own-kyoto-blossom"
    },
    {
      "slug": "positano",
      "score": 8.6,
      "name": "Positano",
      "sub": "Italy",
      "photo": "own-positano-town"
    },
    {
      "slug": "deia",
      "score": 8.4,
      "name": "Deià",
      "sub": "Mallorca, Spain",
      "photo": null
    },
    {
      "slug": "orlando",
      "score": 8.0,
      "name": "Orlando",
      "sub": "Florida, USA",
      "photo": "orlando-1"
    }
  ]
} as {
  trending: RowItem[]; islands: RowItem[]; weekends: RowItem[]; overnight: RowItem[]; taste: TasteItem[]; picked: RowItem[];
};

export const places: SamplePlace[] = [
  {
    "slug": "bath",
    "name": "Bath",
    "region": "England",
    "score": 9.1,
    "photo": "bath-1",
    "photos": [
      "bath-1"
    ]
  },
  {
    "slug": "borabora",
    "name": "Bora Bora",
    "region": "French Polynesia",
    "score": 9.3,
    "photo": "own-borabora-beach",
    "photos": [
      "own-borabora-beach",
      "own-borabora-pool",
      "own-borabora-fish",
      "own-water-villas"
    ]
  },
  {
    "slug": "brighton",
    "name": "Brighton",
    "region": "England",
    "score": 8.4,
    "photo": "own-brighton-pier",
    "photos": [
      "own-brighton-pier",
      "own-brighton-beach"
    ]
  },
  {
    "slug": "cambridge",
    "name": "Cambridge",
    "region": "England",
    "score": 8.9,
    "photo": "own-cambridge-kings",
    "photos": [
      "own-cambridge-kings",
      "own-cambridge-sunrise",
      "own-cambridge-chapel"
    ]
  },
  {
    "slug": "cheltenham",
    "name": "Cheltenham",
    "region": "England",
    "score": 8.8,
    "photo": "own-cheltenham-hills",
    "photos": [
      "own-cheltenham-hills"
    ]
  },
  {
    "slug": "como",
    "name": "Lake Como",
    "region": "Italy",
    "score": 8.7,
    "photo": "como-1",
    "photos": [
      "como-1"
    ]
  },
  {
    "slug": "copenhagen",
    "name": "Copenhagen",
    "region": "Denmark",
    "score": 8.5,
    "photo": "own-copenhagen-nyhavn",
    "photos": [
      "own-copenhagen-nyhavn"
    ]
  },
  {
    "slug": "cotswolds",
    "name": "The Cotswolds",
    "region": "England",
    "score": 8.7,
    "photo": "own-cotswolds-castle-combe",
    "photos": [
      "own-cotswolds-castle-combe"
    ]
  },
  {
    "slug": "crete",
    "name": "Crete",
    "region": "Greece",
    "score": 8.9,
    "photo": "crete-1",
    "photos": [
      "crete-1"
    ]
  },
  {
    "slug": "deia",
    "name": "Deià",
    "region": "Mallorca, Spain",
    "score": 8.4,
    "photo": "own-deia-village",
    "photos": [
      "own-deia-village",
      "own-deia-cove",
      "own-deia-bay"
    ]
  },
  {
    "slug": "heidelberg",
    "name": "Heidelberg",
    "region": "Germany",
    "score": 8.4,
    "photo": "own-heidelberg-castle",
    "photos": [
      "own-heidelberg-castle",
      "own-heidelberg-oldtown",
      "own-heidelberg-villa"
    ]
  },
  {
    "slug": "hydra",
    "name": "Hydra",
    "region": "Greece",
    "score": 9.1,
    "photo": "own-hydra-harbour",
    "photos": [
      "own-hydra-harbour"
    ]
  },
  {
    "slug": "kyoto",
    "name": "Kyoto",
    "region": "Japan",
    "score": 8.9,
    "photo": "own-kyoto-blossom",
    "photos": [
      "own-kyoto-blossom",
      "own-kyoto-pagoda",
      "own-kyoto-river"
    ]
  },
  {
    "slug": "lisbon",
    "name": "Lisbon",
    "region": "Portugal",
    "score": 8.1,
    "photo": "own-lisbon-sunset",
    "photos": [
      "own-lisbon-sunset"
    ]
  },
  {
    "slug": "longleat",
    "name": "Longleat",
    "region": "England",
    "score": 8.7,
    "photo": "own-longleat-house",
    "photos": ["own-longleat-house"]
  },
  {
    "slug": "madeira",
    "name": "Madeira",
    "region": "Portugal",
    "score": 8.3,
    "photo": "own-madeira-cliffs",
    "photos": [
      "own-madeira-cliffs"
    ]
  },
  {
    "slug": "maldives",
    "name": "The Maldives",
    "region": "Indian Ocean",
    "score": 9.4,
    "photo": "own-maldives-kayak",
    "photos": [
      "own-maldives-kayak",
      "maldives-1",
      "own-maldives-sunset",
      "own-maldives-hammock",
      "own-maldives-turtle",
      "own-diving",
      "own-maldives-villas",
      "own-maldives-swings",
      "own-maldives-palms",
      "own-maldives-sunset-pool",
      "own-maldives-sunset-boat",
      "maldives-2",
      "own-maldives-boardwalk"
    ]
  },
  {
    "slug": "marrakech",
    "name": "Marrakech",
    "region": "Morocco",
    "score": 8.2,
    "photo": "own-marrakech-koutoubia",
    "photos": [
      "own-marrakech-koutoubia",
      "own-marrakech-rooftops"
    ]
  },
  {
    "slug": "mauritius",
    "name": "Mauritius",
    "region": "Indian Ocean",
    "score": 8.8,
    "photo": "own-mauritius-aerial",
    "photos": [
      "own-mauritius-aerial",
      "own-mauritius-palms"
    ]
  },
  {
    "slug": "orlando",
    "name": "Orlando",
    "region": "Florida, USA",
    "score": 8.0,
    "photo": "orlando-1",
    "photos": [
      "orlando-1"
    ]
  },
  {
    "slug": "oxford",
    "name": "Oxford",
    "region": "England",
    "score": 8.7,
    "photo": "oxford-1",
    "photos": [
      "oxford-1"
    ]
  },
  {
    "slug": "paris",
    "name": "Paris",
    "region": "France",
    "score": 8.4,
    "photo": "own-paris-blossom",
    "photos": [
      "own-paris-blossom",
      "paris-1",
      "own-paris-louvre",
      "own-paris-hotel-de-ville"
    ]
  },
  {
    "slug": "positano",
    "name": "Positano",
    "region": "Italy",
    "score": 8.6,
    "photo": "own-positano-town",
    "photos": [
      "own-positano-town",
      "own-capri-faraglioni"
    ]
  },
  {
    "slug": "puglia",
    "name": "Polignano a Mare",
    "region": "Puglia, Italy",
    "score": 8.8,
    "photo": "own-polignano-cove",
    "photos": [
      "own-polignano-cove"
    ]
  },
  {
    "slug": "seychelles",
    "name": "La Digue",
    "region": "Seychelles",
    "score": 9.2,
    "photo": "own-ladigue-rocks",
    "photos": [
      "own-ladigue-rocks"
    ]
  },
  {
    "slug": "sicily",
    "name": "Palermo",
    "region": "Sicily, Italy",
    "score": 8.5,
    "photo": "own-palermo-cathedral",
    "photos": [
      "own-palermo-cathedral"
    ]
  },
  {
    "slug": "stanton",
    "name": "St Anton",
    "region": "Austria",
    "score": 9.0,
    "photo": "own-stanton-peaks",
    "photos": [
      "own-stanton-peaks",
      "own-stanton-piste",
      "own-stanton-chairlift"
    ]
  },
  {
    "slug": "stives",
    "name": "St Ives",
    "region": "Cornwall, England",
    "score": 8.6,
    "photo": "own-stives-harbour",
    "photos": [
      "own-stives-harbour",
      "own-stives-street",
      "own-stives-godrevy"
    ]
  },
  {
    "slug": "stratford",
    "name": "Stratford-upon-Avon",
    "region": "England",
    "score": 8.6,
    "photo": "own-stratford-aerial",
    "photos": [
      "own-stratford-aerial",
      "own-stratford-trinity",
      "own-stratford-guild"
    ]
  },
  {
    "slug": "turks",
    "name": "Turks and Caicos",
    "region": "Caribbean",
    "score": 9.0,
    "photo": "own-turks-beach",
    "photos": [
      "own-turks-beach"
    ]
  },
  {
    "slug": "verbier",
    "name": "Verbier",
    "region": "Switzerland",
    "score": 8.9,
    "photo": "own-verbier-village",
    "photos": [
      "own-verbier-village"
    ]
  },
  {
    "slug": "warwick",
    "name": "Warwick Castle",
    "region": "England",
    "score": 8.8,
    "photo": "own-warwick-autumn",
    "photos": [
      "own-warwick-autumn",
      "own-warwick-river"
    ]
  },
  {
    "slug": "york",
    "name": "York",
    "region": "England",
    "score": 8.9,
    "photo": "own-york-minster",
    "photos": [
      "own-york-minster",
      "own-york-street"
    ]
  },
  {
    "slug": "zanzibar",
    "name": "Zanzibar",
    "region": "Tanzania",
    "score": 8.9,
    "photo": "own-zanzibar-hammock",
    "photos": [
      "own-zanzibar-hammock",
      "own-zanzibar-huts",
      "own-zanzibar-coast"
    ]
  },
  {
    "slug": "zermatt",
    "name": "Zermatt",
    "region": "Switzerland",
    "score": 8.8,
    "photo": "own-zermatt-matterhorn",
    "photos": [
      "own-zermatt-matterhorn"
    ]
  },
  {
    "slug": "comporta",
    "name": "Comporta",
    "region": "Portugal",
    "score": 9.0,
    "photo": "own-comporta-boardwalk",
    "photos": [
      "own-comporta-boardwalk"
    ]
  },
  {
    "slug": "chamonix",
    "name": "Chamonix",
    "region": "French Alps",
    "score": 8.6,
    "photo": "own-chamonix-valley",
    "photos": [
      "own-chamonix-valley",
      "own-chamonix-glacier",
      "own-chamonix-slopes"
    ]
  },
  {
    "slug": "courchevel",
    "name": "Courchevel",
    "region": "French Alps",
    "score": 8.7,
    "photo": "own-courchevel-chalet",
    "photos": [
      "own-courchevel-chalet"
    ]
  },
  {
    "slug": "valthorens",
    "name": "Val Thorens",
    "region": "French Alps",
    "score": 8.4,
    "photo": "own-valthorens-village",
    "photos": [
      "own-valthorens-village",
      "own-valthorens-chairlift",
      "own-valthorens-cablecar"
    ]
  },
  {
    "slug": "southafrica",
    "name": "South Africa",
    "region": "Cape Town & Kruger, South Africa",
    "score": 9.1,
    "photo": "own-safari-drive",
    "photos": [
      "own-safari-drive",
      "own-safari-giraffes",
      "own-safari-cheetahs",
      "own-safari-balloons"
    ]
  },
  {
    "slug": "corfu",
    "name": "Corfu",
    "region": "Greece",
    "score": 8.9,
    "photo": "own-corfu",
    "photos": [
      "own-corfu",
      "own-corfu-villa",
      "own-corfu-table"
    ]
  },
  {
    "slug": "cyprus",
    "name": "Cyprus",
    "region": "Ayia Napa & Paphos, Cyprus",
    "score": 8.5,
    "photo": "own-cyprus-bridge",
    "photos": [
      "own-cyprus-bridge",
      "own-cyprus-beach",
      "own-cyprus-beach-bar"
    ]
  },
  {
    "slug": "mallorca",
    "name": "Mallorca",
    "region": "Spain",
    "score": 8.8,
    "photo": "own-mallorca-soller",
    "photos": [
      "own-mallorca-soller",
      "own-mallorca",
      "own-mallorca-villa",
      "own-mallorca-pergola"
    ]
  },
  {
    "slug": "tenerife",
    "name": "Tenerife",
    "region": "Canary Islands, Spain",
    "score": 8.4,
    "photo": "own-tenerife-anaga",
    "photos": [
      "own-tenerife-anaga",
      "own-tenerife",
      "own-tenerife-beach"
    ]
  },
  {
    "slug": "costabrava",
    "name": "Costa Brava",
    "region": "Catalonia, Spain",
    "score": 8.5,
    "photo": "own-costa-brava",
    "photos": [
      "own-costa-brava"
    ]
  },
  {
    "slug": "algarve",
    "name": "The Algarve",
    "region": "Portugal",
    "score": 8.7,
    "photo": "own-algarve",
    "photos": [
      "own-algarve",
      "own-algarve-pool",
      "own-algarve-path"
    ]
  },
  {
    "slug": "venice",
    "name": "Venice",
    "region": "Italy",
    "score": 8.9,
    "photo": "own-venice-salute",
    "photos": [
      "own-venice-salute",
      "own-venice-palazzo",
      "own-venice-dinner"
    ]
  },
  {
    "slug": "tuscany",
    "name": "Tuscany",
    "region": "Italy",
    "score": 9.0,
    "photo": "own-tuscany",
    "photos": [
      "own-tuscany"
    ]
  },
  {
    "slug": "capri",
    "name": "Capri",
    "region": "Italy",
    "score": 8.8,
    "photo": "own-capri-faraglioni",
    "photos": [
      "own-capri-faraglioni"
    ]
  },
  {
    "slug": "milan",
    "name": "Milan",
    "region": "Italy",
    "score": 8.3,
    "photo": "own-milan",
    "photos": [
      "own-milan",
      "own-milan-galleria"
    ]
  },
  {
    "slug": "zurich",
    "name": "Zurich",
    "region": "Switzerland",
    "score": 8.1,
    "photo": "own-zurich",
    "photos": [
      "own-zurich"
    ]
  },
  {
    "slug": "valdisere",
    "name": "Val d'Isère",
    "region": "French Alps",
    "score": 8.9,
    "photo": "own-val-disere",
    "photos": [
      "own-val-disere"
    ]
  },
  {
    "slug": "avoriaz",
    "name": "Avoriaz",
    "region": "French Alps",
    "score": 8.4,
    "photo": "own-skiing",
    "photos": [
      "own-skiing"
    ]
  },
  {
    "slug": "kitzbuhel",
    "name": "Kitzbühel",
    "region": "Austria",
    "score": 8.6,
    "photo": "own-kitzbuehel",
    "photos": [
      "own-kitzbuehel"
    ]
  },
  {
    "slug": "dubai",
    "name": "Dubai",
    "region": "United Arab Emirates",
    "score": 8.2,
    "photo": "own-dubai",
    "photos": [
      "own-dubai"
    ]
  },
  {
    "slug": "victoriafalls",
    "name": "Victoria Falls",
    "region": "Zimbabwe",
    "score": 9.1,
    "photo": "own-victoria-falls",
    "photos": [
      "own-victoria-falls",
      "own-victoria-falls-sunset"
    ]
  },
  {
    "slug": "tanzania",
    "name": "Tanzania",
    "region": "Serengeti & Kilimanjaro, Tanzania",
    "score": 9.3,
    "photo": "own-kilimanjaro-giraffe",
    "photos": [
      "own-kilimanjaro-giraffe"
    ]
  },
  {
    "slug": "singapore",
    "name": "Singapore",
    "region": "Singapore",
    "score": 8.6,
    "photo": "own-singapore",
    "photos": [
      "own-singapore",
      "own-singapore-flyer",
      "own-singapore-jewel",
      "own-singapore-temple"
    ]
  },
  {
    "slug": "srilanka",
    "name": "Sri Lanka",
    "region": "Sri Lanka",
    "score": 9.0,
    "photo": "own-srilanka-bay",
    "photos": [
      "own-srilanka-bay",
      "own-srilanka-sigiriya"
    ]
  },
  {
    "slug": "newyork",
    "name": "New York",
    "region": "USA",
    "score": 8.7,
    "photo": "own-new-york",
    "photos": [
      "own-new-york",
      "own-new-york-sunset",
      "own-new-york-central-park",
      "own-new-york-rooftop",
      "own-new-york-pier",
      "own-new-york-liberty"
    ]
  },
  {
    "slug": "lasvegas",
    "name": "Las Vegas",
    "region": "USA",
    "score": 7.9,
    "photo": "own-las-vegas",
    "photos": [
      "own-las-vegas",
      "own-las-vegas-strip"
    ]
  },
  {
    "slug": "sanfrancisco",
    "name": "San Francisco",
    "region": "California, USA",
    "score": 8.4,
    "photo": "own-san-francisco",
    "photos": [
      "own-san-francisco"
    ]
  },
  {
    "slug": "lakelouise",
    "name": "Lake Louise",
    "region": "Banff, Canada",
    "score": 9.0,
    "photo": "own-canada",
    "photos": [
      "own-canada"
    ]
  },
  {
    "slug": "whitsundays",
    "name": "The Whitsundays",
    "region": "Queensland, Australia",
    "score": 9.2,
    "photo": "own-whitsundays",
    "photos": [
      "own-whitsundays"
    ]
  },
  {
    "slug": "hamiltonisland",
    "name": "Hamilton Island",
    "region": "Queensland, Australia",
    "score": 8.7,
    "photo": "own-hamilton-island",
    "photos": [
      "own-hamilton-island"
    ]
  },
  {
    "slug": "rottnest",
    "name": "Rottnest Island",
    "region": "Perth, Australia",
    "score": 8.6,
    "photo": "own-rottnest",
    "photos": [
      "own-rottnest"
    ]
  },
  {
    "slug": "santorini",
    "name": "Santorini",
    "region": "Greece",
    "score": 8.8,
    "photo": "own-santorini-oia",
    "photos": [
      "own-santorini-oia"
    ]
  },
  {
    "slug": "mykonos",
    "name": "Mykonos",
    "region": "Greece",
    "score": 8.5,
    "photo": "own-mykonos-beach",
    "photos": [
      "own-mykonos-beach"
    ]
  },
  {
    "slug": "rhodes",
    "name": "Rhodes",
    "region": "Greece",
    "score": 8.6,
    "photo": "own-rhodes-lindos",
    "photos": [
      "own-rhodes-lindos"
    ]
  },
  {
    "slug": "zakynthos",
    "name": "Zakynthos",
    "region": "Greece",
    "score": 8.6,
    "photo": "own-zakynthos-cliffs",
    "photos": [
      "own-zakynthos-cliffs"
    ]
  },
  {
    "slug": "athens",
    "name": "Athens",
    "region": "Greece",
    "score": 8.4,
    "photo": "own-athens-acropolis",
    "photos": [
      "own-athens-acropolis"
    ]
  },
  {
    "slug": "barcelona",
    "name": "Barcelona",
    "region": "Catalonia, Spain",
    "score": 8.6,
    "photo": "own-barcelona-sagrada",
    "photos": [
      "own-barcelona-sagrada"
    ]
  },
  {
    "slug": "seville",
    "name": "Seville",
    "region": "Andalusia, Spain",
    "score": 8.7,
    "photo": "own-seville-plaza",
    "photos": [
      "own-seville-plaza"
    ]
  },
  {
    "slug": "marbella",
    "name": "Marbella",
    "region": "Costa del Sol, Spain",
    "score": 8.3,
    "photo": "own-marbella-marina",
    "photos": [
      "own-marbella-marina"
    ]
  },
  {
    "slug": "menorca",
    "name": "Menorca",
    "region": "Balearic Islands, Spain",
    "score": 8.6,
    "photo": "own-menorca-cala",
    "photos": [
      "own-menorca-cala"
    ]
  },
  {
    "slug": "porto",
    "name": "Porto",
    "region": "Portugal",
    "score": 8.6,
    "photo": "own-porto-ribeira",
    "photos": [
      "own-porto-ribeira"
    ]
  },
  {
    "slug": "lanzarote",
    "name": "Lanzarote",
    "region": "Canary Islands, Spain",
    "score": 8.4,
    "photo": "own-lanzarote-beach",
    "photos": [
      "own-lanzarote-beach"
    ]
  },
  {
    "slug": "madrid",
    "name": "Madrid",
    "region": "Spain",
    "score": 8.5,
    "photo": "own-madrid-cibeles",
    "photos": [
      "own-madrid-cibeles"
    ]
  },
  {
    "slug": "rome",
    "name": "Rome",
    "region": "Lazio, Italy",
    "score": 8.8,
    "photo": "own-rome-stpeters",
    "photos": [
      "own-rome-stpeters"
    ]
  },
  {
    "slug": "grancanaria",
    "name": "Gran Canaria",
    "region": "Canary Islands, Spain",
    "score": 8.2,
    "photo": "own-grancanaria-pines",
    "photos": [
      "own-grancanaria-pines"
    ]
  },
  {
    "slug": "ibiza",
    "name": "Ibiza",
    "region": "Balearic Islands, Spain",
    "score": 8.5,
    "photo": "own-ibiza-esvedra",
    "photos": [
      "own-ibiza-esvedra"
    ]
  },
  {
    "slug": "sardinia",
    "name": "Sardinia",
    "region": "Italy",
    "score": 8.7,
    "photo": "own-sardinia-cove",
    "photos": [
      "own-sardinia-cove"
    ]
  },
  {
    "slug": "garda",
    "name": "Lake Garda",
    "region": "Italy",
    "score": 8.6,
    "photo": "own-garda-sirmione",
    "photos": [
      "own-garda-sirmione"
    ]
  },
  {
    "slug": "cinqueterre",
    "name": "Cinque Terre",
    "region": "Liguria, Italy",
    "score": 8.7,
    "photo": "own-cinqueterre-vernazza",
    "photos": [
      "own-cinqueterre-vernazza"
    ]
  },
  {
    "slug": "florence",
    "name": "Florence",
    "region": "Tuscany, Italy",
    "score": 8.8,
    "photo": "own-florence-duomo",
    "photos": [
      "own-florence-duomo"
    ]
  },
  {
    "slug": "nice",
    "name": "Nice",
    "region": "Côte d'Azur, France",
    "score": 8.4,
    "photo": "own-nice-promenade",
    "photos": [
      "own-nice-promenade"
    ]
  },
  {
    "slug": "provence",
    "name": "Provence",
    "region": "France",
    "score": 8.7,
    "photo": "own-provence-lavender",
    "photos": [
      "own-provence-lavender"
    ]
  },
  {
    "slug": "monaco",
    "name": "Monaco",
    "region": "Côte d'Azur, Monaco",
    "score": 8.3,
    "photo": "own-monaco-harbour",
    "photos": [
      "own-monaco-harbour"
    ]
  },
  {
    "slug": "bordeaux",
    "name": "Bordeaux",
    "region": "France",
    "score": 8.4,
    "photo": "own-bordeaux-miroir",
    "photos": [
      "own-bordeaux-miroir"
    ]
  },
  {
    "slug": "malta",
    "name": "Malta",
    "region": "Mediterranean, Malta",
    "score": 8.4,
    "photo": "own-malta-lagoon",
    "photos": [
      "own-malta-lagoon"
    ]
  },
  {
    "slug": "croatia",
    "name": "Croatia",
    "region": "Dalmatian coast, Croatia",
    "score": 8.6,
    "photo": "own-croatia-coast",
    "photos": [
      "own-croatia-coast"
    ]
  }
] as SamplePlace[];

export const board: BoardItem[] = [
  {
    "photo": "own-maldives-kayak",
    "kind": "place",
    "score": 9.4,
    "name": "The Maldives, Indian Ocean",
    "sub": "Island · Beach · 3 friends",
    "slug": "maldives"
  },
  {
    "photo": "crete-1",
    "kind": "place",
    "score": 8.9,
    "name": "Crete, Greece",
    "sub": "Islands · Beach · Food · 5 friends",
    "slug": "crete"
  },
  {
    "photo": "orlando-1",
    "kind": "place",
    "score": 8.0,
    "name": "Orlando, Florida, USA",
    "sub": "Theme parks · Family · 6 friends",
    "slug": "orlando"
  },
  {
    "photo": "own-polignano-cove",
    "kind": "place",
    "score": 8.8,
    "name": "Polignano a Mare, Puglia, Italy",
    "sub": "Coast · Food · 3 friends",
    "slug": "puglia"
  },
  {
    "photo": null,
    "kind": "Collection",
    "name": "Weekends away",
    "sub": "Easy from London",
    "slug": null
  },
  {
    "photo": null,
    "kind": "Riad",
    "name": "Riad Zitoun",
    "sub": "Marrakech · from £120 a night · 9.1",
    "slug": null
  },
  {
    "photo": "own-paris-blossom",
    "kind": "place",
    "score": 8.4,
    "name": "Paris, France",
    "sub": "Weekend · 2h 16m by Eurostar",
    "slug": "paris"
  },
  {
    "photo": null,
    "kind": "Eat",
    "name": "Mozzarella grilled on lemon leaves",
    "sub": "Da Adolfo, Positano · ££",
    "slug": "positano"
  },
  {
    "photo": "pool-1",
    "kind": "Collection",
    "name": "Infinity pools",
    "sub": "Villas friends rated 9+",
    "slug": null
  },
  {
    "photo": null,
    "kind": "Hidden gem",
    "name": "Carrasqueira pier",
    "sub": "Hidden gem in Comporta · found by Priya",
    "slug": "comporta"
  },
  {
    "photo": "own-stives-harbour",
    "kind": "place",
    "score": 8.6,
    "name": "St Ives, Cornwall, England",
    "sub": "Weekend · 5h train from Paddington",
    "slug": "stives"
  },
  {
    "photo": "own-hydra-harbour",
    "kind": "place",
    "score": 9.1,
    "name": "Hydra, Greece",
    "sub": "Islands · Slow · 4 friends",
    "slug": "hydra"
  },
  {
    "photo": "own-borabora-beach",
    "kind": "place",
    "score": 9.3,
    "name": "Bora Bora, French Polynesia",
    "sub": "Island · Beach · 2 friends",
    "slug": "borabora"
  },
  {
    "photo": null,
    "kind": "Culture · Festival",
    "name": "Gion Matsuri",
    "sub": "All of July · Kyoto, Japan",
    "slug": "kyoto"
  },
  {
    "photo": "bath-1",
    "kind": "One night away",
    "name": "One night in Bath",
    "sub": "95% match · About 1h20 by train",
    "slug": "bath"
  },
  {
    "photo": null,
    "kind": "Collection",
    "name": "Picnic season",
    "sub": "Where to spread a blanket",
    "slug": null
  },
  {
    "photo": null,
    "kind": "Do",
    "name": "Levada walk",
    "sub": "Hike · Madeira",
    "slug": "madeira"
  },
  {
    "photo": null,
    "kind": "Villa",
    "name": "Villa Cipressi",
    "sub": "Lake Como · from £240 a night · 9.1",
    "slug": null
  },
  {
    "photo": "own-cotswolds-castle-combe",
    "kind": "place",
    "score": 8.7,
    "name": "The Cotswolds, England",
    "sub": "Weekend · 1h 45m drive from London",
    "slug": "cotswolds"
  },
  {
    "photo": "umbrellas-1",
    "kind": "Collection",
    "name": "Beach clubs worth the sunbed",
    "sub": "6 friends' picks",
    "slug": null
  },
  {
    "photo": null,
    "kind": "Eat",
    "name": "Kaiseki dinner",
    "sub": "Gion Okumura, Kyoto · £££",
    "slug": "kyoto"
  },
  {
    "photo": null,
    "kind": "Collection",
    "name": "Cabins by the water",
    "sub": "Switch off for a weekend",
    "slug": null
  },
  {
    "photo": "own-copenhagen-nyhavn",
    "kind": "place",
    "score": 8.5,
    "name": "Copenhagen, Denmark",
    "sub": "Weekend · 1h 50m flight",
    "slug": "copenhagen"
  },
  {
    "photo": null,
    "kind": "Culture · Music",
    "name": "Jemaa el-Fnaa at dusk",
    "sub": "Marrakech, Morocco",
    "slug": "marrakech"
  },
  {
    "photo": null,
    "kind": "One night away",
    "name": "One night in Warwick Castle",
    "sub": "78% match · About 1h30 by train",
    "slug": "warwick"
  },
  {
    "photo": null,
    "kind": "Hidden gem",
    "name": "Fornillo beach",
    "sub": "Hidden gem in Positano · found by Priya",
    "slug": "positano"
  },
  {
    "photo": "own-lisbon-sunset",
    "kind": "place",
    "score": 8.1,
    "name": "Lisbon, Portugal",
    "sub": "Weekend · 2h 40m flight",
    "slug": "lisbon"
  },
  {
    "photo": null,
    "kind": "place",
    "score": 8.4,
    "name": "Heidelberg, Germany",
    "sub": "Weekend · 1h 30m flight to Frankfurt",
    "slug": "heidelberg"
  },
  {
    "photo": "own-ladigue-rocks",
    "kind": "place",
    "score": 9.2,
    "name": "La Digue, Seychelles",
    "sub": "Island · Beach · 2 friends",
    "slug": "seychelles"
  },
  {
    "photo": "own-zanzibar-hammock",
    "kind": "place",
    "score": 8.9,
    "name": "Zanzibar, Tanzania",
    "sub": "Island · Beach · 4 friends",
    "slug": "zanzibar"
  },
  {
    "photo": null,
    "kind": "Culture · Art",
    "name": "Puppet theatre",
    "sub": "Palermo, Sicily, Italy",
    "slug": "sicily"
  },
  {
    "photo": null,
    "kind": "Culture · Art",
    "name": "Barbara Hepworth's garden",
    "sub": "St Ives, Cornwall, England",
    "slug": "stives"
  },
  {
    "photo": null,
    "kind": "One night away",
    "name": "One night in York",
    "sub": "89% match · About 2h by train",
    "slug": "york"
  },
  {
    "photo": "own-cheltenham-hills",
    "kind": "One night away",
    "name": "One night in Cheltenham",
    "sub": "87% match · About 2h by train",
    "slug": "cheltenham"
  },
  {
    "photo": "oxford-1",
    "kind": "One night away",
    "name": "One night in Oxford",
    "sub": "88% match · About 1h by train",
    "slug": "oxford"
  },
  {
    "photo": "own-brighton-pier",
    "kind": "One night away",
    "name": "One night in Brighton",
    "sub": "93% match · About 1h by train",
    "slug": "brighton"
  },
  {
    "photo": null,
    "kind": "Eat",
    "name": "Steak frites and a carafe of red",
    "sub": "Le Bistrot d'à Côté, Paris · ££",
    "slug": "paris"
  },
  {
    "photo": "own-positano-town",
    "kind": "Collection",
    "name": "Lemon season",
    "sub": "Amalfi, Sorrento, Sicily",
    "slug": null
  },
  {
    "photo": null,
    "kind": "Villa",
    "name": "Villa Limone",
    "sub": "Positano · from £520 a night · 9.0",
    "slug": null
  },
  {
    "photo": null,
    "kind": "Do",
    "name": "Sea cave boat trip",
    "sub": "Boat · Polignano a Mare",
    "slug": "puglia"
  },
  {
    "photo": "como-1",
    "kind": "place",
    "score": 8.7,
    "name": "Lake Como, Italy",
    "sub": "Lakes · Slow · 4 friends",
    "slug": "como"
  },
  {
    "photo": null,
    "kind": "Eat",
    "name": "Mint tea above the spice square",
    "sub": "Café des Épices, Marrakech · £",
    "slug": "marrakech"
  },
  {
    "photo": null,
    "kind": "Collection",
    "name": "Rooms with a sea view",
    "sub": "Friends rated 8+",
    "slug": null
  },
  {
    "photo": null,
    "kind": "Hidden gem",
    "name": "Porthgwidden",
    "sub": "Hidden gem in St Ives · found by Maya",
    "slug": "stives"
  },
  {
    "photo": "own-palermo-cathedral",
    "kind": "place",
    "score": 8.5,
    "name": "Palermo, Sicily, Italy",
    "sub": "City · Beach · 2 friends",
    "slug": "sicily"
  },
  {
    "photo": "own-mauritius-aerial",
    "kind": "place",
    "score": 8.8,
    "name": "Mauritius, Indian Ocean",
    "sub": "Island · Beach · 3 friends",
    "slug": "mauritius"
  },
  {
    "photo": "own-turks-beach",
    "kind": "place",
    "score": 9.0,
    "name": "Turks and Caicos, Caribbean",
    "sub": "Island · Beach · 2 friends",
    "slug": "turks"
  },
  {
    "photo": null,
    "kind": "Collection",
    "name": "Whitewashed islands",
    "sub": "Greece in June",
    "slug": null
  },
  {
    "photo": null,
    "kind": "Collection",
    "name": "Long lunches",
    "sub": "Tables friends never wanted to leave",
    "slug": null
  },
  {
    "photo": "own-madeira-cliffs",
    "kind": "place",
    "score": 8.3,
    "name": "Madeira, Portugal",
    "sub": "Hiking · Coast · 2 friends",
    "slug": "madeira"
  },
  {
    "photo": null,
    "kind": "Do",
    "name": "Harbour swim",
    "sub": "Outdoors · Copenhagen",
    "slug": "copenhagen"
  },
  {
    "photo": null,
    "kind": "Eat",
    "name": "Grilled octopus and fava",
    "sub": "Ostria, Hydra · ££",
    "slug": "hydra"
  },
  {
    "photo": "own-marrakech-koutoubia",
    "kind": "place",
    "score": 8.2,
    "name": "Marrakech, Morocco",
    "sub": "Weekend · 3h 30m flight",
    "slug": "marrakech"
  },
  {
    "photo": "food-wine",
    "kind": "Collection",
    "name": "Aperitivo hour",
    "sub": "Where friends watched the sunset",
    "slug": null
  },
  {
    "photo": null,
    "kind": "Villa",
    "name": "Casa do Arrozal",
    "sub": "Comporta · from £280 a night · 8.9",
    "slug": null
  },
  {
    "photo": null,
    "kind": "Hidden gem",
    "name": "Loutro",
    "sub": "Hidden gem in Crete · found by Maya",
    "slug": "crete"
  },
  {
    "photo": null,
    "kind": "Do",
    "name": "Theme park days",
    "sub": "Family · Orlando",
    "slug": "orlando"
  },
  {
    "photo": null,
    "kind": "Do",
    "name": "Palace of Knossos",
    "sub": "Culture · Crete",
    "slug": "crete"
  },
  {
    "photo": "own-zermatt-matterhorn",
    "kind": "place",
    "score": 8.8,
    "name": "Zermatt, Switzerland",
    "sub": "Ski · Mountains · 3 friends",
    "slug": "zermatt"
  },
  {
    "photo": "own-verbier-village",
    "kind": "place",
    "score": 8.9,
    "name": "Verbier, Switzerland",
    "sub": "Ski · Mountains · 3 friends",
    "slug": "verbier"
  },
  {
    "photo": "own-stanton-peaks",
    "kind": "place",
    "score": 9.0,
    "name": "St Anton, Austria",
    "sub": "Ski · Après · 4 friends",
    "slug": "stanton"
  },
  {
    "photo": null,
    "kind": "Collection",
    "name": "Ski chalets",
    "sub": "Snow, fires and fondue",
    "slug": null
  }
] as BoardItem[];

export const friendsFeed: FeedItem[] = [
  {
    "who": "Maya",
    "face": null,
    "place": "Hydra",
    "region": "Greece",
    "month": "Jun 2026",
    "photo": null,
    "quote": "“No cars, just donkeys and swimming off the rocks.”",
    "score": 9.4,
    "stayType": "Hotel",
    "stayName": "Orloff Boutique Hotel",
    "stayScore": 8.8,
    "slug": "hydra",
    "posted": "2 hours ago"
  },
  {
    "who": "Priya",
    "face": null,
    "place": "Positano",
    "region": "Italy",
    "month": "May 2026",
    "photo": null,
    "quote": "“Expensive but I'd go back tomorrow.”",
    "score": 9.2,
    "stayType": "Villa",
    "stayName": "Villa Limone",
    "stayScore": 9.0,
    "slug": "positano",
    "posted": "Yesterday"
  },
  {
    "who": "Tom",
    "face": null,
    "place": "Kyoto",
    "region": "Japan",
    "month": "Apr 2026",
    "photo": "own-kyoto-river",
    "quote": null,
    "score": 9.5,
    "stayType": "Ryokan",
    "stayName": "Hoshinoya Kyoto",
    "stayScore": 9.3,
    "slug": "kyoto",
    "posted": "3 days ago"
  },
  {
    "who": "Sophie",
    "face": null,
    "place": "Cape Town",
    "region": "South Africa",
    "month": "Mar 2026",
    "photo": "own-safari-drive",
    "quote": "“Table Mountain in the morning, a wine farm for lunch, penguins by teatime.”",
    "score": 9.3,
    "stayType": "Hotel",
    "stayName": "Babylonstoren",
    "stayScore": 9.4,
    "slug": "southafrica",
    "posted": "Last week"
  },
  {
    "who": "Maya",
    "face": null,
    "place": "Marrakech",
    "region": "Morocco",
    "month": "Mar 2026",
    "photo": "own-marrakech-rooftops",
    "quote": null,
    "score": 9.0,
    "stayType": "Riad",
    "stayName": "Riad Zitoun",
    "stayScore": 9.1,
    "slug": "marrakech",
    "posted": "2 weeks ago"
  },
  {
    "who": "Jonah",
    "face": null,
    "place": "Zanzibar",
    "region": "Tanzania",
    "month": "Aug 2025",
    "photo": "own-zanzibar-coast",
    "quote": "“Stone Town at dusk, then a week on the beach. Perfect mix.”",
    "score": 8.9,
    "stayType": "Hotel",
    "stayName": "Zuri Zanzibar",
    "stayScore": 9.0,
    "slug": "zanzibar",
    "posted": "Last month"
  }
] as FeedItem[];

export const boards: Board[] = [
  {
    "name": "Places to eat",
    "meta": "6 saves",
    "photos": [
      "food-pasta",
    ]
  },
  {
    "name": "Summer 2027",
    "meta": "5 saves · shared with 2",
    "photos": [
      "pool-1"
    ]
  },
  {
    "name": "2027 list",
    "meta": "3 saves",
    "photos": [
      "crete-1",
      "maldives-1"
    ]
  },
  {
    "name": "One day",
    "meta": "3 saves",
    "photos": [
    ]
  }
] as Board[];

export const collections: Collection[] = [
  {
    "name": "Island escapes",
    "photo": "maldives-2",
    "filter": "islands"
  },
  {
    "name": "Weekends away",
    "photo": null,
    "filter": "weekends"
  },
  {
    "name": "One night away",
    "photo": null,
    "filter": "overnight"
  },
  {
    "name": "Hidden gems",
    "photo": null,
    "filter": "gems"
  },
  {
    "name": "Culture",
    "photo": null,
    "filter": "culture"
  },
  {
    "name": "Places to stay",
    "photo": "pool-1",
    "filter": "stays"
  },
  {
    "name": "Eat & drink",
    "photo": null,
    "filter": "food"
  },
  {
    "name": "Things to do",
    "photo": null,
    "filter": "todo"
  },
  {
    "name": "Destinations",
    "photo": null,
    "filter": "destinations"
  }
] as Collection[];

/** "Made for your taste" filter chips → which items they show. */
export const TASTES: { label: string; match: (t: TasteItem) => boolean }[] = [
  { label: 'All', match: () => true },
  { label: 'Cute cafés', match: (t) => t.kind === 'Café' },
  { label: 'Seafood by the water', match: (t) => t.kind === 'Eat' },
  { label: 'Small stays with a pool or garden', match: (t) => t.kind === 'Stay' },
  { label: 'Sunset drinks', match: (t) => t.kind === 'Drink' },
  { label: 'Art first thing', match: (t) => t.kind === 'Do' },
];


export function getPlace(slug: string): SamplePlace | undefined {
  return places.find((p) => p.slug === slug);
}

/**
 * The owner's own holiday photos for places that have no sample place page (yet), so a trip or a
 * board place there gets a real photo instead of a blank (owner, Nov 2026). Keys are plain lower case.
 */
const OWN_PLACE_PHOTOS: Record<string, PhotoName | PhotoName[]> = {
  corfu: 'own-corfu', kerkyra: 'own-corfu', kassiopi: 'own-corfu', paleokastritsa: 'own-corfu',
  dubai: 'own-dubai', 'united arab emirates': 'own-dubai',
  tenerife: ['own-tenerife-anaga', 'own-tenerife', 'own-tenerife-beach'], 'santa cruz de tenerife': ['own-tenerife-anaga', 'own-tenerife', 'own-tenerife-beach'], 'puerto de la cruz': ['own-tenerife-anaga', 'own-tenerife', 'own-tenerife-beach'], adeje: ['own-tenerife-anaga', 'own-tenerife', 'own-tenerife-beach'], 'costa adeje': ['own-tenerife-anaga', 'own-tenerife', 'own-tenerife-beach'], 'playa de las americas': ['own-tenerife-anaga', 'own-tenerife', 'own-tenerife-beach'], 'los cristianos': ['own-tenerife-anaga', 'own-tenerife', 'own-tenerife-beach'],
  venice: ['own-venice-salute', 'lemon-1'], venezia: ['own-venice-salute', 'lemon-1'], // lemon-1 is the owner's Venice palazzo photo
  singapore: ['own-singapore', 'own-singapore-flyer', 'own-singapore-jewel', 'own-singapore-temple'],
  'new york': ['own-new-york', 'own-new-york-sunset', 'own-new-york-central-park', 'own-new-york-rooftop', 'own-new-york-pier', 'own-new-york-liberty'], 'new york city': ['own-new-york', 'own-new-york-sunset', 'own-new-york-central-park', 'own-new-york-rooftop', 'own-new-york-pier', 'own-new-york-liberty'], nyc: ['own-new-york', 'own-new-york-sunset', 'own-new-york-central-park', 'own-new-york-rooftop', 'own-new-york-pier', 'own-new-york-liberty'], manhattan: ['own-new-york', 'own-new-york-sunset', 'own-new-york-central-park', 'own-new-york-rooftop', 'own-new-york-pier', 'own-new-york-liberty'],
  milan: ['own-milan', 'own-milan-galleria'], milano: ['own-milan', 'own-milan-galleria'],
  zurich: 'own-zurich', 'lake zurich': 'own-zurich',
  tuscany: 'own-tuscany', chianti: 'own-tuscany', 'val d orcia': 'own-tuscany', siena: 'own-tuscany',
  mallorca: ['own-mallorca-soller', 'own-mallorca', 'own-mallorca-villa', 'own-mallorca-pergola'], majorca: ['own-mallorca-soller', 'own-mallorca', 'own-mallorca-villa', 'own-mallorca-pergola'], palma: ['own-mallorca-soller', 'own-mallorca', 'own-mallorca-villa', 'own-mallorca-pergola'], 'palma de mallorca': ['own-mallorca-soller', 'own-mallorca', 'own-mallorca-villa', 'own-mallorca-pergola'],
  algarve: ['own-algarve', 'own-algarve-pool', 'own-algarve-path'], faro: ['own-algarve', 'own-algarve-pool', 'own-algarve-path'], 'vale do lobo': ['own-algarve', 'own-algarve-pool', 'own-algarve-path'], 'quinta do lago': ['own-algarve', 'own-algarve-pool', 'own-algarve-path'],
  cyprus: 'own-cyprus-bridge', 'ayia napa': 'own-cyprus-bridge', protaras: 'own-cyprus-bridge', paphos: 'own-cyprus-bridge', limassol: 'own-cyprus-bridge',
  'costa brava': 'own-costa-brava', begur: 'own-costa-brava', 'tossa de mar': 'own-costa-brava',
  kitzbuhel: 'own-kitzbuehel', kitzbuehel: 'own-kitzbuehel',
  'val d isere': 'own-val-disere',
  'lake louise': 'own-canada', banff: 'own-canada', 'banff national park': 'own-canada',
  'las vegas': 'own-las-vegas', vegas: 'own-las-vegas',
  'san francisco': 'own-san-francisco',
  whitsundays: 'own-whitsundays', 'whitsunday islands': 'own-whitsundays', 'whitehaven beach': 'own-whitsundays', 'airlie beach': 'own-whitsundays', 'hamilton island': 'own-hamilton-island',
  'walt disney world': 'orlando-1', 'disney world': 'orlando-1', 'magic kingdom': 'orlando-1', kissimmee: 'orlando-1', // orlando-1 is the owner's Disney photo
  avoriaz: 'own-skiing',
  'las vegas strip': 'own-las-vegas-strip', 'the strip': 'own-las-vegas-strip', bellagio: 'own-las-vegas-strip',
  'victoria falls': ['own-victoria-falls', 'own-victoria-falls-sunset'], livingstone: ['own-victoria-falls', 'own-victoria-falls-sunset'], 'mosi oa tunya': ['own-victoria-falls', 'own-victoria-falls-sunset'], zimbabwe: ['own-victoria-falls', 'own-victoria-falls-sunset'], zambia: ['own-victoria-falls', 'own-victoria-falls-sunset'], hwange: 'own-victoria-falls-sunset', 'hwange national park': 'own-victoria-falls-sunset',
  rottnest: 'own-rottnest', 'rottnest island': 'own-rottnest',
  'statue of liberty': 'own-new-york-liberty', 'central park': 'own-new-york-central-park', 'marina bay': 'own-singapore-flyer', 'jewel changi': 'own-singapore-jewel',
  zanzibar: ['own-zanzibar-hammock', 'own-zanzibar-huts', 'own-zanzibar-coast'], 'stone town': 'own-zanzibar-coast', nungwi: 'own-zanzibar-huts', paje: 'own-zanzibar-hammock',
  tanzania: 'own-kilimanjaro-giraffe', kilimanjaro: 'own-kilimanjaro-giraffe', 'mount kilimanjaro': 'own-kilimanjaro-giraffe', arusha: 'own-kilimanjaro-giraffe', serengeti: 'own-kilimanjaro-giraffe', 'ngorongoro crater': 'own-kilimanjaro-giraffe', amboseli: 'own-kilimanjaro-giraffe',
  'bora bora': ['own-borabora-beach', 'own-borabora-pool', 'own-borabora-fish', 'own-water-villas'], 'french polynesia': ['own-borabora-beach', 'own-borabora-pool'],
  kyoto: ['own-kyoto-blossom', 'own-kyoto-pagoda', 'own-kyoto-river'], arashiyama: 'own-kyoto-river', 'mount fuji': 'own-kyoto-pagoda', japan: ['own-kyoto-blossom', 'own-kyoto-pagoda'],
  marrakech: ['own-marrakech-koutoubia', 'own-marrakech-rooftops'], morocco: ['own-marrakech-koutoubia', 'own-marrakech-rooftops'],
  'sri lanka': ['own-srilanka-bay', 'own-srilanka-sigiriya'], sigiriya: 'own-srilanka-sigiriya', hiriketiya: 'own-srilanka-bay', galle: ['own-srilanka-bay', 'own-srilanka-sigiriya'], mirissa: 'own-srilanka-bay', weligama: 'own-srilanka-bay', tangalle: 'own-srilanka-bay', unawatuna: 'own-srilanka-bay', bentota: 'own-srilanka-bay', kandy: 'own-srilanka-sigiriya', ella: 'own-srilanka-sigiriya', dambulla: 'own-srilanka-sigiriya',
  mauritius: ['own-mauritius-aerial', 'own-mauritius-palms'], 'le morne': 'own-mauritius-aerial', 'grand baie': 'own-mauritius-palms', 'belle mare': 'own-mauritius-palms', flic: 'own-mauritius-aerial',
  'la digue': 'own-ladigue-rocks', seychelles: 'own-ladigue-rocks', 'anse source d argent': 'own-ladigue-rocks', praslin: 'own-ladigue-rocks', mahe: 'own-ladigue-rocks',
  palermo: 'own-palermo-cathedral', sicily: 'own-palermo-cathedral',
  capri: 'own-capri-faraglioni', anacapri: 'own-capri-faraglioni', 'amalfi coast': ['own-positano-town', 'own-capri-faraglioni'], amalfi: 'own-positano-town', ravello: 'own-positano-town', sorrento: 'own-capri-faraglioni', positano: 'own-positano-town', 'polignano a mare': 'own-polignano-cove', polignano: 'own-polignano-cove', puglia: 'own-polignano-cove', bari: 'own-polignano-cove', monopoli: 'own-polignano-cove',
  comporta: 'own-comporta-boardwalk', carvalhal: 'own-comporta-boardwalk', melides: 'own-comporta-boardwalk', alentejo: 'own-comporta-boardwalk',
  madeira: 'own-madeira-cliffs', funchal: 'own-madeira-cliffs', 'ponta de sao lourenco': 'own-madeira-cliffs', zermatt: 'own-zermatt-matterhorn', verbier: 'own-verbier-village', malta: 'own-malta-lagoon', valletta: 'own-malta-lagoon', gozo: 'own-malta-lagoon', comino: 'own-malta-lagoon', sliema: 'own-malta-lagoon', 'st julians': 'own-malta-lagoon', croatia: 'own-croatia-coast', split: 'own-croatia-coast', hvar: 'own-croatia-coast', brac: 'own-croatia-coast', korcula: 'own-croatia-coast', makarska: 'own-croatia-coast', dubrovnik: 'own-croatia-coast', monaco: 'own-monaco-harbour', 'monte carlo': 'own-monaco-harbour', 'monte-carlo': 'own-monaco-harbour', bordeaux: 'own-bordeaux-miroir', florence: 'own-florence-duomo', firenze: 'own-florence-duomo', nice: 'own-nice-promenade', eze: 'own-nice-promenade', 'villefranche-sur-mer': 'own-nice-promenade', provence: 'own-provence-lavender', gordes: 'own-provence-lavender', valensole: 'own-provence-lavender', luberon: 'own-provence-lavender', roussillon: 'own-provence-lavender', 'saint-remy-de-provence': 'own-provence-lavender', 'l isle-sur-la-sorgue': 'own-provence-lavender', sardinia: 'own-sardinia-cove', sardegna: 'own-sardinia-cove', 'costa smeralda': 'own-sardinia-cove', 'porto cervo': 'own-sardinia-cove', 'la maddalena': 'own-sardinia-cove', olbia: 'own-sardinia-cove', 'lake garda': 'own-garda-sirmione', garda: 'own-garda-sirmione', 'lago di garda': 'own-garda-sirmione', sirmione: 'own-garda-sirmione', malcesine: 'own-garda-sirmione', 'riva del garda': 'own-garda-sirmione', 'limone sul garda': 'own-garda-sirmione', desenzano: 'own-garda-sirmione', 'desenzano del garda': 'own-garda-sirmione', 'cinque terre': 'own-cinqueterre-vernazza', vernazza: 'own-cinqueterre-vernazza', manarola: 'own-cinqueterre-vernazza', monterosso: 'own-cinqueterre-vernazza', 'monterosso al mare': 'own-cinqueterre-vernazza', riomaggiore: 'own-cinqueterre-vernazza', corniglia: 'own-cinqueterre-vernazza', ibiza: 'own-ibiza-esvedra', eivissa: 'own-ibiza-esvedra', 'ibiza town': 'own-ibiza-esvedra', 'san antonio': 'own-ibiza-esvedra', 'sant antoni': 'own-ibiza-esvedra', 'santa eulalia': 'own-ibiza-esvedra', cheltenham: 'own-cheltenham-hills', madrid: 'own-madrid-cibeles', rome: 'own-rome-stpeters', roma: 'own-rome-stpeters', vatican: 'own-rome-stpeters', 'vatican city': 'own-rome-stpeters', 'gran canaria': 'own-grancanaria-pines', maspalomas: 'own-grancanaria-pines', 'playa del ingles': 'own-grancanaria-pines', 'las palmas': 'own-grancanaria-pines', 'las palmas de gran canaria': 'own-grancanaria-pines', 'puerto de mogan': 'own-grancanaria-pines', meloneras: 'own-grancanaria-pines', lanzarote: 'own-lanzarote-beach', 'playa blanca': 'own-lanzarote-beach', 'puerto del carmen': 'own-lanzarote-beach', 'costa teguise': 'own-lanzarote-beach', arrecife: 'own-lanzarote-beach', orzola: 'own-lanzarote-beach', famara: 'own-lanzarote-beach', soller: 'own-mallorca-soller', 'port de soller': 'own-mallorca-soller', taganana: 'own-tenerife-anaga', anaga: 'own-tenerife-anaga', porto: 'own-porto-ribeira', oporto: 'own-porto-ribeira', 'vila nova de gaia': 'own-porto-ribeira', seville: 'own-seville-plaza', sevilla: 'own-seville-plaza', marbella: 'own-marbella-marina', 'puerto banus': 'own-marbella-marina', menorca: 'own-menorca-cala', minorca: 'own-menorca-cala', ciutadella: 'own-menorca-cala', mahon: 'own-menorca-cala', 'four valleys': 'own-verbier-village', matterhorn: 'own-zermatt-matterhorn', lisbon: 'own-lisbon-sunset', lisboa: 'own-lisbon-sunset', cotswolds: 'own-cotswolds-castle-combe', 'the cotswolds': 'own-cotswolds-castle-combe', 'castle combe': 'own-cotswolds-castle-combe', bibury: 'own-cotswolds-castle-combe', santorini: 'own-santorini-oia', oia: 'own-santorini-oia', fira: 'own-santorini-oia', imerovigli: 'own-santorini-oia', thira: 'own-santorini-oia',
  fuerteventura: ['own-fuerteventura-sotavento', 'own-fuerteventura-cofete'], corralejo: ['own-fuerteventura-sotavento', 'own-fuerteventura-cofete'], 'costa calma': ['own-fuerteventura-sotavento', 'own-fuerteventura-cofete'], 'morro jable': ['own-fuerteventura-sotavento', 'own-fuerteventura-cofete'], jandia: ['own-fuerteventura-sotavento', 'own-fuerteventura-cofete'], 'caleta de fuste': ['own-fuerteventura-sotavento', 'own-fuerteventura-cofete'], 'el cotillo': ['own-fuerteventura-sotavento', 'own-fuerteventura-cofete'], sotavento: 'own-fuerteventura-sotavento', 'playa de sotavento': 'own-fuerteventura-sotavento', cofete: 'own-fuerteventura-cofete', 'playa de cofete': 'own-fuerteventura-cofete',
  granada: ['own-granada-alhambra', 'own-granada-albaicin'], alhambra: 'own-granada-alhambra', 'the alhambra': 'own-granada-alhambra', albaicin: 'own-granada-albaicin', albayzin: 'own-granada-albaicin',
  halkidiki: ['own-halkidiki-town', 'own-halkidiki-coast'], chalkidiki: ['own-halkidiki-town', 'own-halkidiki-coast'], khalkidiki: ['own-halkidiki-town', 'own-halkidiki-coast'],
  kefalonia: ['own-kefalonia-village', 'own-kefalonia-harbour', 'own-kefalonia-assos'], cephalonia: ['own-kefalonia-village', 'own-kefalonia-harbour', 'own-kefalonia-assos'], kefallonia: ['own-kefalonia-village', 'own-kefalonia-harbour', 'own-kefalonia-assos'], argostoli: ['own-kefalonia-village', 'own-kefalonia-harbour', 'own-kefalonia-assos'], fiskardo: ['own-kefalonia-village', 'own-kefalonia-harbour', 'own-kefalonia-assos'], lassi: ['own-kefalonia-village', 'own-kefalonia-harbour', 'own-kefalonia-assos'], skala: ['own-kefalonia-village', 'own-kefalonia-harbour', 'own-kefalonia-assos'], sami: ['own-kefalonia-village', 'own-kefalonia-harbour', 'own-kefalonia-assos'], assos: 'own-kefalonia-assos',
  kos: ['own-kos-harbour', 'own-kos-sunset', 'own-kos-kastri'], 'kos town': ['own-kos-harbour', 'own-kos-sunset'], tigaki: ['own-kos-harbour', 'own-kos-sunset', 'own-kos-kastri'], mastichari: ['own-kos-harbour', 'own-kos-sunset', 'own-kos-kastri'], kardamena: ['own-kos-harbour', 'own-kos-sunset', 'own-kos-kastri'], psalidi: ['own-kos-harbour', 'own-kos-sunset', 'own-kos-kastri'], lambi: ['own-kos-harbour', 'own-kos-sunset', 'own-kos-kastri'], kefalos: 'own-kos-kastri',
  malaga: ['own-malaga-aerial', 'own-malaga-streets'], 'malaga city': ['own-malaga-aerial', 'own-malaga-streets'], malagueta: 'own-malaga-aerial', 'la malagueta': 'own-malaga-aerial',
  milos: ['own-milos-kayaks', 'own-milos-firopotamos'], adamas: ['own-milos-kayaks', 'own-milos-firopotamos'], adamantas: ['own-milos-kayaks', 'own-milos-firopotamos'], pollonia: ['own-milos-kayaks', 'own-milos-firopotamos'], firopotamos: 'own-milos-firopotamos',
  naxos: ['own-naxos-portara', 'own-naxos-village', 'own-naxos-courtyard'], 'naxos town': ['own-naxos-portara', 'own-naxos-courtyard'], 'agios prokopios': ['own-naxos-portara', 'own-naxos-village', 'own-naxos-courtyard'], portara: 'own-naxos-portara', 'the portara': 'own-naxos-portara',
  paros: ['own-paros-naoussa', 'own-paros-alley'], parikia: ['own-paros-naoussa', 'own-paros-alley'], 'piso livadi': ['own-paros-naoussa', 'own-paros-alley'],
  'san sebastian': ['own-sansebastian-bay', 'own-sansebastian-oldtown'], donostia: ['own-sansebastian-bay', 'own-sansebastian-oldtown'], 'donostia san sebastian': ['own-sansebastian-bay', 'own-sansebastian-oldtown'],
  sintra: ['own-sintra-pena', 'own-sintra-pena-view'], 'pena palace': 'own-sintra-pena', 'palacio da pena': 'own-sintra-pena',
  'st anton': ['own-stanton-peaks', 'own-stanton-piste', 'own-stanton-chairlift'], 'st anton am arlberg': ['own-stanton-peaks', 'own-stanton-piste', 'own-stanton-chairlift'], 'sankt anton': ['own-stanton-peaks', 'own-stanton-piste', 'own-stanton-chairlift'], 'sankt anton am arlberg': ['own-stanton-peaks', 'own-stanton-piste', 'own-stanton-chairlift'], 'saint anton': ['own-stanton-peaks', 'own-stanton-piste', 'own-stanton-chairlift'],
  'st ives': ['own-stives-harbour', 'own-stives-street', 'own-stives-godrevy'], 'saint ives': ['own-stives-harbour', 'own-stives-street', 'own-stives-godrevy'], 'st ives cornwall': ['own-stives-harbour', 'own-stives-street', 'own-stives-godrevy'], godrevy: 'own-stives-godrevy', 'godrevy lighthouse': 'own-stives-godrevy',
  'stratford upon avon': ['own-stratford-aerial', 'own-stratford-trinity', 'own-stratford-guild'], 'stratford on avon': ['own-stratford-aerial', 'own-stratford-trinity', 'own-stratford-guild'],
  taormina: ['own-taormina-theatre', 'own-taormina-etna'], 'giardini naxos': 'own-taormina-etna', etna: 'own-taormina-etna', 'mount etna': 'own-taormina-etna',
  azores: ['own-azores-setecidades', 'own-azores-fogo'], acores: ['own-azores-setecidades', 'own-azores-fogo'], 'sao miguel': ['own-azores-setecidades', 'own-azores-fogo'], 'ponta delgada': ['own-azores-setecidades', 'own-azores-fogo'], furnas: ['own-azores-setecidades', 'own-azores-fogo'], 'sete cidades': 'own-azores-setecidades', 'lagoa do fogo': 'own-azores-fogo',
  dolomites: ['own-dolomites-trecime', 'own-dolomites-carezza'], dolomiti: ['own-dolomites-trecime', 'own-dolomites-carezza'], 'tre cime': 'own-dolomites-trecime', 'tre cime di lavaredo': 'own-dolomites-trecime', cortina: 'own-dolomites-trecime', 'cortina d ampezzo': 'own-dolomites-trecime', carezza: 'own-dolomites-carezza', 'lago di carezza': 'own-dolomites-carezza',
  'val thorens': ['own-valthorens-village', 'own-valthorens-chairlift', 'own-valthorens-cablecar'],
  valencia: 'own-valencia-cathedral', peniscola: 'own-peniscola-bay',
  warwick: ['own-warwick-autumn', 'own-warwick-river'], 'warwick castle': ['own-warwick-autumn', 'own-warwick-river'],
  york: ['own-york-minster', 'own-york-street'], 'york minster': ['own-york-minster', 'own-york-street'],
  'south africa': 'own-safari-drive', kruger: 'own-safari-drive', 'kruger national park': 'own-safari-drive', 'sabi sands': 'own-safari-drive',
};

const plainName = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * A sample photo for a place name you typed (e.g. your trip to "Lisbon"), if we have one. Where the
 * owner has several photos of a place, `seed` (a trip's or board item's id) picks one, so two trips
 * to New York don't look the same.
 */
export function photoForPlaceName(name: string, seed = ''): PhotoName | null {
  const n = name.trim().toLowerCase();
  const p = places.find((x) => x.name.toLowerCase() === n || x.slug === n || x.name.toLowerCase().replace(/^the /, '') === n);
  if (p) return p.photo;
  const key = plainName(name).replace(/^the /, '');
  const own = OWN_PLACE_PHOTOS[key];
  if (!own) return null;
  if (!Array.isArray(own)) return own;
  const pick = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0);
  return own[pick % own.length];
}

/** A photo for a thing to do, from what it is (owner, Nov 2026): turtles get the turtle photo, Krka its waterfalls. */
export function photoForActivity(d: { name: string; what?: string | null }): PhotoName | null {
  const words = `${d.name} ${d.what ?? ''}`;
  // Only where the photo was taken (owner, Nov 2026: photos must show what they're on), not every turtle trip.
  if (/hiriketiya/i.test(words)) return 'own-srilanka-turtles';
  if (/\bkrka\b/i.test(words)) return 'own-krka-falls';
  if (/evensong at king/i.test(words)) return 'own-cambridge-chapel';
  if (/^heidelberg castle$/i.test(d.name.trim())) return 'own-heidelberg-castle';
  if (/^longleat house\b/i.test(d.name.trim())) return 'own-longleat-house';
  if (/^york minster$/i.test(d.name.trim())) return 'own-york-minster';
  if (/^holy trinity church$/i.test(d.name.trim()) && /shakespeare/i.test(d.what ?? '')) return 'own-stratford-trinity';
  return null;
}

/** Everything in the sample content about one place (for its page). */
export function aboutPlace(slug: string) {
  return {
    said: friendsFeed.filter((f) => f.slug === slug),
    ideas: [...rows.taste.filter((t) => t.slug === slug).map((t) => ({ kind: t.kind, name: t.name, sub: t.because, photo: t.photo })),
      ...board.filter((b) => b.slug === slug && b.kind !== 'place').map((b) => ({ kind: b.kind, name: b.name, sub: b.sub, photo: b.photo }))],
  };
}
