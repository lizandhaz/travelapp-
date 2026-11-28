/**
 * More places to stay on place pages (owner, Nov 2026: "Crete only shows 5 stays… major destinations should have dozens"):
 * real hotels, hand-picked, with a rough "from" price a night (a guide while COVA is in testing, not live prices), the
 * town or area they're in and their styles. Names must be real places to stay; never invent one.
 *
 * Each entry: [name, kind, rough price £ a night, area, styles ("|"-separated, from lib/hotels.ts), class 1–5 (optional)].
 * Kinds: Hotel, Villa, B&B, Airbnb, Other.
 */
export type CatalogRow = readonly [string, string, number, string, string, number?];

export const STAY_CATALOG: Record<string, readonly CatalogRow[]> = {
  crete: [
    // Ikos's first resort on Crete, opened 30 April 2026 on Kissamos Bay.
    ['Ikos Kissamos', 'Hotel', 550, 'Kissamos', 'allinclusive|resort|family', 4],
    // Elounda and Agios Nikolaos
    ['Elounda Beach Hotel & Villas', 'Hotel', 550, 'Elounda', 'resort|villas|family', 5],
    ['Elounda Peninsula All Suite Hotel', 'Hotel', 700, 'Elounda', 'villas|resort', 5],
    ['Elounda Mare Hotel', 'Hotel', 380, 'Elounda', 'villas|boutique', 4],
    ['Elounda Bay Palace', 'Hotel', 320, 'Elounda', 'resort|family', 4],
    ['Porto Elounda Golf & Spa Resort', 'Hotel', 300, 'Elounda', 'resort|family|wellness', 4],
    ['Elounda Gulf Villas', 'Villa', 450, 'Elounda', 'villas', 4],
    ['Royal Marmin Bay Boutique & Art Hotel', 'Hotel', 260, 'Elounda', 'boutique|design', 4],
    ['Cayo Exclusive Resort & Spa', 'Hotel', 280, 'Plaka, Elounda', 'resort|wellness', 4],
    ['St. Nicolas Bay Resort Hotel & Villas', 'Hotel', 400, 'Agios Nikolaos', 'resort|villas|family', 4],
    ['Minos Beach Art Hotel', 'Hotel', 330, 'Agios Nikolaos', 'design|resort', 4],
    ['Minos Palace Hotel & Suites', 'Hotel', 230, 'Agios Nikolaos', 'resort', 4],
    ['Istron Bay Hotel', 'Hotel', 220, 'Istron', 'resort|family', 4],
    ['Aspros Potamos Cottages', 'Other', 90, 'Makrygialos', 'boutique', 2],
    // Heraklion, Hersonissos and Malia
    ['Abaton Island Resort & Spa', 'Hotel', 320, 'Hersonissos', 'resort|villas', 4],
    ['Amirandes, Grecotel Boutique Resort', 'Hotel', 400, 'Gouves', 'resort|family', 4],
    ['Lyttos Beach', 'Hotel', 230, 'Hersonissos', 'allinclusive|resort|family', 3],
    ['Creta Maris Resort', 'Hotel', 220, 'Hersonissos', 'allinclusive|resort|family', 3],
    ['Aldemar Knossos Royal', 'Hotel', 230, 'Hersonissos', 'allinclusive|resort|family', 3],
    ['Mitsis Laguna Resort & Spa', 'Hotel', 230, 'Hersonissos', 'allinclusive|resort|family', 3],
    ['Nana Princess Suites Villas & Spa', 'Hotel', 300, 'Hersonissos', 'resort|villas', 4],
    ['Stella Island Luxury Resort & Spa', 'Hotel', 320, 'Analipsi', 'resort|villas', 4],
    ['Cretan Malia Park', 'Hotel', 250, 'Malia', 'resort|family', 4],
    ['Ikaros Beach Luxury Resort & Spa', 'Hotel', 250, 'Malia', 'resort|wellness', 4],
    ['Out of the Blue Resort & Spa', 'Hotel', 330, 'Agia Pelagia', 'resort|family', 4],
    ['Royal Blue Resort & Spa', 'Hotel', 300, 'Panormo', 'resort|wellness', 4],
    ['Grecotel Marine Palace & Aqua Park', 'Hotel', 220, 'Panormo', 'allinclusive|resort|family', 4],
    ['Iberostar Creta Marine', 'Hotel', 180, 'Panormo', 'allinclusive|resort|family', 3],
    ['Lato Boutique Hotel', 'Hotel', 130, 'Heraklion', 'boutique|city', 3],
    ['Olive Green Hotel', 'Hotel', 120, 'Heraklion', 'design|city', 3],
    ['GDM Megaron', 'Hotel', 150, 'Heraklion', 'city', 3],
    // Rethymno
    ['Grecotel Creta Palace', 'Hotel', 230, 'Rethymno', 'resort|family', 4],
    ['Avli Lounge Apartments', 'Hotel', 180, 'Rethymno old town', 'boutique|heritage', 3],
    ['Kapsaliana Village Hotel', 'Hotel', 200, 'Near Rethymno', 'boutique|heritage', 3],
    ['Vetera Suites', 'Hotel', 170, 'Rethymno old town', 'boutique', 3],
    // Chania and the west
    ['Domes Zeen Chania', 'Hotel', 330, 'Chania', 'design|resort', 4],
    ['Ammos Hotel', 'Hotel', 230, 'Chania', 'design|family', 3],
    ['Euphoria Resort', 'Hotel', 330, 'Kolymbari', 'resort|family|wellness', 4],
    ['Kiani Beach Resort', 'Hotel', 220, 'Kalyves', 'allinclusive|resort|family', 4],
    ['Minoa Palace Resort', 'Hotel', 200, 'Platanias', 'resort|family', 4],
    ['Pilot Beach Resort', 'Hotel', 190, 'Georgioupolis', 'resort|family', 4],
    ['Anemos Luxury Grand Resort', 'Hotel', 230, 'Georgioupolis', 'resort|family', 4],
    ['Ambassadors Residence Boutique Hotel', 'Hotel', 180, 'Chania old town', 'boutique|heritage', 3],
    ['Hotel Doma', 'Hotel', 120, 'Chania', 'heritage|boutique', 3],
    ['Splanzia Boutique Hotel', 'Hotel', 120, 'Chania old town', 'boutique', 3],
    ['Porto Veneziano Hotel', 'Hotel', 130, 'Chania harbour', 'city', 3],
    ['Milia Mountain Retreat', 'Other', 110, 'Vlatos, near Chania', 'boutique', 2],
  ],
};

/** Places whose name isn't the same as their area in the stay guide (lib/stayGuide.ts). */
export const GUIDE_AREAS: Record<string, string[]> = {
  maldives: ['Maldives'],
  algarve: ['Algarve'],
  croatia: ['Dubrovnik', 'Split', 'Hvar'],
  stanton: ['St Anton', 'St. Anton', 'St Anton am Arlberg'],
  verbier: ['Verbier', 'Swiss Alps'],
  valthorens: ['Val Thorens', 'Three Valleys', 'Les 3 Vallées'],
  costabrava: ['Costa Brava'],
  whitsundays: ['Whitsundays', 'Whitsunday Islands'],
  southafrica: ['Cape Town', 'Cape Winelands'],
};
