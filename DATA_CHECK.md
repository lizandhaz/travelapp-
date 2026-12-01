# Data check: hotels and restaurants

*Made 2026-12-01 for the owner's review. **The owner said "fix them all" (1 Dec 2026); what was done is below.** The tables further down are the original findings.*

## What was fixed (1 Dec 2026)

**Removed from destination pages (30):** descriptions posing as places, closed places and names no source could find: Number One Bath; Nyhavn Canal Flat (Copenhagen); Raki at the harbour (Crete); The Old Mill House and Casa Ammos (Hydra); Ryokan Hana and Machiya in Higashiyama (Kyoto); The Lord Thynne, The Bell at Kilmington and Center Parcs Forest Café (Longleat); Sandbank dinner (Maldives); Dar Lila (Marrakech); Lakeside Pool Villa, Palm Resort Orlando, Winter Park brunch, Kathmandu Kitchen and Lake Eola food trucks (Orlando); Masseria Ulivo and Trullo near Alberobello (Puglia); Palazzo Butera Rooms (Palermo); Ski-in Chalet Cîmes and Le Bouchon (Val Thorens); The Lord Leycester Hotel (closed 2016) and The castle feast (Warwick); Chalet Matterhorn View (Zermatt); A flat in Bo-Kaap (South Africa); A villa in Quinta do Lago (Algarve); Café Praxmair (Kitzbühel, closed 2023); A bush breakfast (Tanzania); Restaurant Prévôt (Provence, closed 2023). Their map pins went too, and Tanzania now has no "Where to eat".

**Swapped for the real place the check found:** Tailors (closed) → **Hem**, the same team's restaurant on the same site; "Takamaka beach shack" → **Takamaka Café**, Anse Sévère (not on the map until its position is looked up); "Les Lindarets" (a hamlet) → **La Crémaillère**, a restaurant there.

**Example friends' posts:** Maya's Hydra post now says she stayed at **Orloff Boutique Hotel**, and Tom's Kyoto post **Hoshinoya Kyoto** (example scores, as before).

**Corrected (52):** proper names (e.g. Minos Palace Resort, Mitsis Selection Laguna, The Royal Blue Resort, Hotel Es Molí, Ca Ses Sauerschell's (was Es Racó d'es Teix), Orloff Boutique Hotel, Ostria, Hub St Ives, Hemingway's on the Beach, Les Trois Vallées, Quattropassi al Pescatore, Bill & Coo Mykonos…), types (Maldives resorts and St. Regis Bora Bora are hotels, not villas; Albergo Milano and Es Molí are hotels, not B&Bs; Chalet Valluga is a catered chalet; Warwick's Knight's Village lodges and glamping), and price levels (La Saulire and Skina ££££, Sobrino de Botín £££, Ca Ses Sauerschell's £££). Names where ours was right but shorter (Hotel Leto, Santiago de Alfama, Lindos Blu…) were left as they are.

**Hotel guide:** the 357 hotels OpenStreetMap couldn't find were web-checked: 265 confirmed with a source, and these fixed: renamed (Aman Rosa Alpina, Beijing Yihe Hotel (was Aman Summer Palace), Awasi Mendoza (was Cavas Wine Lodge), Rosewood Matakauri, Rosewood Kauri Cliffs, Octant Furnas) and proper names (Bvlgari Resort Dubai, Les Barmes de l'Ours, Calcot Manor & Spa, Raes on Wategos, The Pavilions at MONA, Anantara Qasr Al Sarab, Lido Palace, The PuLi Shanghai, Hydrea, Mount Nelson, Cap Juluca, Hotel Cipriani, Palácio de Seteais, Casa Pestagua, The Cotton House…); Kasiiya Papagayo (closed) removed. **Still to check: 81 guide hotels** the search couldn't reach this time (none removed: not checked isn't the same as not real), and two single-source claims left unchanged until confirmed (Park Hyatt Mallorca → "Cap Vermell Grand Hotel"; Gran Hotel Atlantis Bahía Real → "Secrets Bahía Real").

## In short

| | Checked | Verified | Needs correcting | Looks fake, closed or couldn't verify |
|---|---|---|---|---|
| Hotels on destination pages (incl. Crete's extra list) | 363 | 300 | 45 | 18 |
| Restaurants on destination pages | 270 | 233 | 22 | 15 |
| Hotel guide (suggestions in Add a trip, and stays on place pages) | 1147 | 790 | (not web-checked) | 357 not found in OpenStreetMap |

**What "verified" means here:** the name was found in OpenStreetMap, as a hotel or restaurant, in that destination (or found by a web search with a reliable source). It does **not** prove it's open today: OpenStreetMap is updated by volunteers and rarely marks closures. Places found only on the web were checked against booking sites, Michelin, official sites and the like; each has its source linked.

**What is made up and can't be verified (all destinations):**
- **Scores** (places, hotels, restaurants) and **friends' quotes and picks** are sample content from the design prototype.
- **Hotel prices** ("from about £350 a night") are rough sample figures, not live prices.
- **Restaurant price levels** (£–££££) were set by hand. Where a web search found a real price level it's shown below; the rest are unchecked.
- **Hotel types** (Hotel, Villa, Airbnb) were set by hand; a few "Airbnb" stays are descriptions rather than real listings (flagged below).

## How it was checked
1. **OpenStreetMap** (free map data, ODbL): every name was looked up near its destination by a GitHub job (`scripts/check-places.mjs`, results in `scripts/out/place-check.json`). This gives the name as mapped, the type, the position and often the website.
2. **Web search** (results in `scripts/out/data-check-web.json`) for the 174 hotels and restaurants on destination pages that OpenStreetMap couldn't confirm: is it real, open, in the right place, and what's its website and price level. Each has a source link.
3. The **hotel guide** (1147 names) was checked against OpenStreetMap only; the 357 it didn't find are listed at the end without a web check (too many to search by hand). OpenStreetMap's own hotel list (`osmHotels.ts`) comes straight from OpenStreetMap, so it wasn't re-checked.

## By destination
Each destination lists what needs correcting and what looks fake, closed or unverifiable first, then what's verified.

### Athens
5 verified · 2 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Hotel Grande Bretagne | correct name: **Hotel Grande Bretagne, a Luxury Collection Hotel, Athens** · in Syntagma Square, Athens · hotel · [website](https://www.marriott.com/en-us/hotels/athlc/overview/) · [source](https://guide.michelin.com/en/hotels-stays/athens/hotel-grande-bretagne-7272) · Historic 5-star on Syntagma Square (1874); Two Michelin Keys. |
| Stay | Four Seasons Astir Palace | correct name: **Four Seasons Astir Palace Hotel Athens** · in Vouliagmeni, Athens Riviera · hotel · [website](https://www.fourseasons.com/athens/) · [source](https://guide.michelin.com/en/hotels-stays/athens/four-seasons-astir-palace-12274) · 30-hectare peninsula estate with private beaches; Four Seasons since 2019. |

**Verified:** The Zillers Athens · Electra Metropolis · Diporto · Kuzina · Ta Karamanlidika tou Fani

### Avoriaz
1 verified · 2 to correct · 1 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Hôtel des Dromonts | correct name: **Hôtel des Dromonts by Sowell Collection** · in Avoriaz · hotel · [source](https://guide.michelin.com/en/hotels-stays/avoriaz/hotel-des-dromonts-8163) · The resort's original 1960s hotel, 35 rooms; now under Sowell Collection. |
| Stay | Amara | correct name: **Résidence Pierre & Vacances Premium L'Amara** · in Avoriaz · apartment residence · [source](https://booking.com/hotel/fr/ra-c-sidence-pierre.html) · 204-apartment ski-in/out residence with pool and spa. |

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Les Lindarets | **A description, not a business.** A hamlet with many restaurants (La Crémaillère, Le Chaudron, La Ferme des Lindarets…), not one restaurant. |

**Verified:** MiL8

### Barcelona
6 verified · 0 to correct · 0 to look at

**Verified:** Hotel Arts Barcelona ([website](https://hotelartsbarcelona.com)) · Casa Bonay · Yurbban Passage · Cal Pep ([website](https://www.calpep.com/)) · El Xampanyet ([website](https://www.elxampanyet.com/)) · Bar Cañete ([website](https://www.barcanete.com/))

### Bath
6 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Number One Bath | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. No hotel or B&B called Number One Bath found; closest is No. 1 Royal Crescent (a museum) or No.15 by GuestHouse. |

**Verified:** The Bath Priory ([website](https://www.thebathpriory.co.uk/)) · No.15 Great Pulteney ([website](https://www.guesthousehotels.co.uk/)) · The Royal Crescent Hotel ([website](https://www.royalcrescent.co.uk/)) · Sally Lunn's ([website](https://www.sallylunns.co.uk/)) · Colonna & Small's ([website](http://www.colonnaandsmalls.co.uk/)) · Corkage ([website](https://corkagebath.com/chapel-row/))

### Bora Bora
6 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | The St. Regis Bora Bora | correct name: **The St. Regis Bora Bora Resort** · in Bora Bora (Motu Ome'e) · hotel · [website](https://www.marriott.com/en-us/hotels/bobxr-the-st-regis-bora-bora-resort/overview/) · [source](https://www.marriott.com/en-us/hotels/bobxr-the-st-regis-bora-bora-resort/overview/) (we say Villa) · Five-star resort with overwater bungalows and land villas. |

**Verified:** Four Seasons Bora Bora ([website](http://www.fourseasons.com/borabora/)) · Conrad Bora Bora Nui ([website](https://conradhotels3.hilton.com/en/hotels/french-polynesia/conrad-bora-bora-nui-PPTBNCI/index.html?WT.mc_id=zLMEC0PF1CH2NaturalSearch3Google_LGHotelListing4DGGeneric_Nov5LocalSearch6PPTBNCI7EN8i1)) · Le Bora Bora by Pearl Resorts · Bloody Mary's · La Villa Mahana · Snack Matira

### Bordeaux
6 verified · 0 to correct · 0 to look at

**Verified:** Les Sources de Caudalie · InterContinental Bordeaux – Le Grand Hôtel ([website](https://bordeaux.intercontinental.com/)) · Mama Shelter Bordeaux · Le Chapon Fin ([website](https://www.chapon-fin.com/fr/node/278)) · Le Petit Commerce ([website](https://www.facebook.com/pg/LE-PETIT-COMMERCE-151929008218963)) · Marché des Capucins ([website](http://marchedescapucins.com/))

### Brighton
5 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | Riddle & Finns on the Beach | correct name: **Riddle & Finns The Beach** · in Brighton (65 Kings Road) · restaurant · [source](https://hardens.com/az/restaurants/brighton/bn1/riddle-and-finns-on-the-beach.htm) · Seafood and champagne restaurant, moved in 2021 to the Rotunda on Kings Road; Harden's average about £76 a head. |

**Verified:** Drakes · Artist Residence Brighton ([website](http://arthotelbrighton.co.uk/)) · The Grand Brighton · Small Batch Coffee · Burnt Orange

### Cambridge
6 verified · 0 to correct · 0 to look at

**Verified:** Gonville Hotel · University Arms ([website](https://universityarms.com/)) · Graduate Cambridge ([website](https://www.hilton.com/en/hotels/stngagu-graduate-cambridge/)) · Midsummer House · Fitzbillies ([website](https://www.fitzbillies.com/pages/trumpington-street)) · Aromi ([website](https://www.aromi.co.uk/))

### Capri
6 verified · 0 to correct · 0 to look at

**Verified:** J.K. Place Capri · Hotel Caesar Augustus ([website](https://www.caesar-augustus.com/)) · Hotel La Minerva · Da Paolino · La Fontelina ([website](https://www.fontelina-capri.com/en/restaurant)) · Pulalli

### Chamonix
6 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Hameau Albert 1er | correct name: **Le Hameau Albert 1er** · in Chamonix · hotel · [website](https://www.relaischateaux.com/fr/hotel/hameau-albert-1er/) · [source](https://guide.michelin.com/en/hotels-stays/chamonix/le-hameau-albert-1er-8336) · Relais & Chateaux, family-run since 1903; Michelin-starred Albert 1er restaurant. |

**Verified:** Les Grands Montets Hotel ([website](https://www.hotel-grands-montets.com/)) · Chalet Les Praz ([website](https://www.facebook.com/61589866975555/)) · Hôtel Mont-Blanc Chamonix · La Crèmerie du Glacier ([website](http://www.lacremerieduglacier.fr/)) · Refuge du Lac Blanc ([website](https://refuge-lac-blanc.fr/)) · Le Cap Horn

### Cheltenham
7 verified · 0 to correct · 0 to look at

**Verified:** No.38 The Park ([website](https://www.no38thepark.com/)) · No. 131 ([website](https://theluckyonion.com/property/no-131/)) · Ellenborough Park · The Queens Hotel · Le Champignon Sauvage ([website](https://www.lechampignonsauvage.co.uk/)) · Coffee Dispensary ([website](https://www.dispensaryshop.co.uk/)) · The Ivy Montpellier Brasserie

### Cinque Terre
5 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | La Torretta Lodge | in Manarola, Cinque Terre · guesthouse (boutique) · [source](https://www.booking.com/hotel/it/la-torretta-manarola.html) (we say Hotel) · Small sea-view lodge at Vico Volto 20 with terraces; reviews mostly good. |

**Verified:** Hotel Porto Roca ([website](https://www.portoroca.it/)) · La Mala · Belforte ([website](https://www.ristorantebelforte.it/)) · Trattoria dal Billy · Nessun Dorma

### Comporta
4 verified · 2 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Sublime Comporta | in Comporta · hotel · [source](https://guide.michelin.com/pl/en/hotels-stays/comporta/sublime-comporta-7703) (we say Villa) · Boutique country retreat & spa in the pines; cabanas and villas. Our type 'Villa' is really a hotel. |
| Stay | Casa Arrozal | correct name: **Casa do Arrozal Comporta** · in Comporta · villa rental · [source](https://ae.trip.com/hotels/comporta-hotel-detail-132190347/casa-do-arrozal-comporta) · 3-bedroom holiday home near Comporta; listed as 'Casa do Arrozal', not 'Casa Arrozal'. Listing says no pool. |

**Verified:** Casas na Areia · Sal · Museu do Arroz · Comporta Café

### Copenhagen
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Nyhavn Canal Flat | **A description, not a business.** A description of a flat, not a named business. |

**Verified:** Hotel Sanders ([website](https://hotelsanders.com/)) · Nobis Hotel ([website](https://nobishotel.dk/)) · Juno the Bakery ([website](https://www.junothebakery.com/)) · Barr ([website](https://restaurantbarr.com/)) · Torvehallerne ([website](https://torvehallernekbh.dk/))

### Corfu
6 verified · 0 to correct · 0 to look at

**Verified:** Domes Miramare ([website](https://domesresorts.com/domesmiramare/)) · Ikos Dassia ([website](https://ikosresorts.com/resorts/ikos-dassia/)) · Grecotel Corfu Imperial · The Venetian Well · Taverna Agni · Rex ([website](https://rexrestaurant.gr/))

### Costa Brava
6 verified · 0 to correct · 0 to look at

**Verified:** Mas de Torrent ([website](https://www.hotelmastorrent.com/es/gastronomia/)) · Hotel Aigua Blava ([website](https://www.hotelaiguablava.com/)) · Hotel Llevant · El Celler de Can Roca ([website](https://cellercanroca.com/index.htm)) · Toc al Mar · Compartir ([website](http://www.compartircadaques.com))

### Courchevel
4 verified · 3 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Hotel Le Lana | correct name: **Hôtel Le Lana** · in Courchevel 1850 · hotel · [source](https://auvergnerhonealpes-tourisme.com/en/fiches/le-lana) · Ski-in/out 5-star, seasonal (winter only). |
| Stay | Hôtel des Trois Vallées | Renamed. correct name: **Les Trois Vallées, a Beaumier hotel** · in Courchevel 1850 · hotel · [source](https://guide.michelin.com/en/hotels-stays/courchevel/hotel-des-trois-vallees-7723) · Formerly Hôtel des Trois Vallées; now in the Beaumier group, 31 rooms. |
| Eat | La Saulire | in Courchevel 1850 · restaurant · price ££££ · [source](https://guide.michelin.com/en/auvergne-rhone-alpes/courchevel/restaurant/la-saulire) (we say ££) · Michelin-listed, €€€€, traditional Savoyard with truffles; 16 place du Rocher. |

**Verified:** Le K2 Altitude · Les Grandes Alpes · Le Bel Air · Le Chalet de Pierres

### Crete
49 verified · 6 to correct · 1 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | Taverna Tamam | correct name: **Tamam** · in Chania old town · restaurant · [source](https://www.fodors.com/world/europe/greece/crete/places/chania/restaurants) · Taverna in a former Turkish bath at 49 Zampeliou. |
| Stay | Minos Palace Hotel & Suites | Renamed. correct name: **Minos Palace Resort** · in Agios Nikolaos · hotel · [source](https://guide.michelin.com/en/hotels-stays/crete/minos-palace-resort-11884) · Michelin and Hotels.com now call it Minos Palace Resort (adults only); some sites still use the old name. |
| Stay | Aspros Potamos Cottages | correct name: **Aspros Potamos** · in Makrygialos · guesthouse · [source](https://m.booking.com/hotel/gr/aspros-potamos.en-gb.html) · Restored stone cottages in the valley (Michelin lists them as White River Cottages). |
| Stay | Mitsis Laguna Resort & Spa | Renamed. correct name: **Mitsis Selection Laguna** · in Anissaras, Hersonissos · hotel · [source](https://booking.com/hotel/gr/mitsis-laguna-resort-and-spa.en-gb.html) · Formerly Mitsis Laguna Resort & Spa; all-inclusive. |
| Stay | Nana Princess Suites Villas & Spa | correct name: **Nana Princess Suites, Villas & Spa** · in Hersonissos · hotel · [source](https://www.easyjet.com/en/holidays/greece/crete/hersonissos/nana-princess-suites-villas-spa) · Five-star suites and villas, most with private pools. |
| Stay | Royal Blue Resort & Spa | Renamed. correct name: **The Royal Blue Resort** · in Panormos · hotel · [source](https://guide.michelin.com/en/hotels-stays/crete/the-royal-blue-resort-14488) · Now listed as The Royal Blue / The Royal Blue Resort (Booking.com: 'The Royal Blue a Luxury Beach Resort'). |

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Raki at the harbour | **A description, not a business.** A description, not a business. |

**Verified:** Blue Palace Elounda · Domes of Elounda ([website](https://domesresorts.com/domesofelounda/)) · Daios Cove ([website](https://www.daioscovecrete.com/)) · Domes Noruz Chania ([website](https://domesresorts.com/domesnoruzchania/)) · Casa Delfino · To Maridaki ([website](https://www.tomaridaki.gr/en/)) · Bougatsa Iordanis · Ikos Kissamos ([website](https://ikosresorts.com/)) · Elounda Beach Hotel & Villas · Elounda Peninsula All Suite Hotel · Elounda Mare Hotel · Elounda Bay Palace ([website](https://www.eloundabay.gr/)) · Porto Elounda Golf & Spa Resort · Elounda Gulf Villas · Royal Marmin Bay Boutique & Art Hotel · Cayo Exclusive Resort & Spa · St. Nicolas Bay Resort Hotel & Villas · Minos Beach Art Hotel ([website](http://www.minosbeach.com/)) · Istron Bay Hotel · Abaton Island Resort & Spa · Amirandes, Grecotel Boutique Resort ([website](https://www.nrgincharge.gr/)) · Lyttos Beach ([website](https://www.lyttosbeach.gr/)) · Creta Maris Resort ([website](http://www.maris.gr/creta.aspx)) · Aldemar Knossos Royal · Stella Island Luxury Resort & Spa · Cretan Malia Park · Ikaros Beach Luxury Resort & Spa ([website](http://www.ikarosvillage.gr)) · Out of the Blue Resort & Spa · Grecotel Marine Palace & Aqua Park · Iberostar Creta Marine ([website](https://www.iberostar.com/en/hotels/creta/iberostar-selection-creta-marine/)) · Lato Boutique Hotel · Olive Green Hotel · GDM Megaron · Grecotel Creta Palace ([website](http://www.grecotel.com/crete/creta-palace/welcome_91.htm)) · Avli Lounge Apartments · Kapsaliana Village Hotel · Vetera Suites · Domes Zeen Chania ([website](https://domesresorts.com/domeszeenchania/)) · Ammos Hotel ([website](https://www.ammoshotel.com)) · Euphoria Resort ([website](https://www.euphoriaresort.gr/)) · Kiani Beach Resort ([website](https://www.kianibeach.com)) · Minoa Palace Resort · Pilot Beach Resort ([website](https://www.pilot-beach.gr)) · Anemos Luxury Grand Resort · Ambassadors Residence Boutique Hotel · Hotel Doma · Splanzia Boutique Hotel · Porto Veneziano Hotel · Milia Mountain Retreat

### Croatia
7 verified · 0 to correct · 0 to look at

**Verified:** Villa Dubrovnik · Maslina Resort, Hvar ([website](https://www.maslinaresort.com)) · Hotel Excelsior Dubrovnik · Cornaro Hotel, Split ([website](https://cornarohotel.com/)) · Proto, Dubrovnik ([website](https://esculaprestaurants.com/?proto)) · Konoba Fetivi, Split · Zori, Palmižana ([website](https://zori.hr/))

### Cyprus
6 verified · 0 to correct · 0 to look at

**Verified:** Anassa ([website](https://www.anassa.com/)) · Nissi Beach Resort ([website](https://nissi-beach.com/)) · Almyra ([website](https://www.almyra.com)) · Seven St Georges Tavern ([website](http://7stgeorges.com/)) · Militzis ([website](https://militzis.com/)) · Bunch of Grapes

### Deià
4 verified · 2 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Es Molí House | correct name: **Hotel Es Molí** · in Deià · hotel · [source](https://www.tripadvisor.com/Hotel_Review-d190688) (we say B&B) · 4-star hotel in a 17th-century manor house, not a B&B; closed in winter (Nov–Feb). |
| Eat | Es Racó d'es Teix | Renamed. correct name: **Ca Ses Sauerschell's** · in Deià · restaurant · price £££ · [source](https://guide.michelin.com/en/islas-baleares/dei/restaurant/ca-ses-sauerschell-s) · Same premises as Es Racó d'es Teix, now run by the founders' daughters; Michelin €€€. |

**Verified:** Belmond La Residencia · Hotel Es Petit ([website](https://espetithotel-valldemossa.com/es/)) · Ca's Patró March · Sa Fonda

### Dubai
6 verified · 0 to correct · 0 to look at

**Verified:** One&Only The Palm ([website](https://thepalm.oneandonlyresorts.com/)) · Jumeirah Al Qasr · Rove Downtown · Al Ustad Special Kebab · Pierchic ([website](https://www.jumeirah.com/en/dine/dubai/al-qasr-pierchic)) · Arabian Tea House

### Florence
7 verified · 0 to correct · 0 to look at

**Verified:** Four Seasons Hotel Firenze ([website](https://www.fourseasons.com/florence)) · Hotel Lungarno · Hotel Brunelleschi · Hotel Davanzati ([website](https://www.hoteldavanzati.it)) · Trattoria Mario ([website](http://trattoriamario.com/)) · Buca Mario · All'Antico Vinaio ([website](https://www.allanticovinaio.com/firenze-stazione/))

### Gran Canaria
6 verified · 0 to correct · 0 to look at

**Verified:** Seaside Grand Hotel Residencia · Lopesan Costa Meloneras ([website](https://www.lopesan.com/es/hoteles/espana/gran-canaria/meloneras/costa-meloneras/)) · Hotel Rural Las Calas ([website](https://www.hotelrurallascalas.com/)) · Poemas by Hermanos Padrón · Mercado del Puerto ([website](https://mercadodelpuerto.net/)) · Bodegón Vandama

### Hamilton Island
5 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | Manta Ray Café | correct name: **Manta Ray** · in Marina Village (Front Street), Hamilton Island · restaurant · [website](https://www.hamiltonisland.com.au/restaurants/manta-ray) · [source](https://www.hamiltonisland.com.au/restaurants/manta-ray) · Officially just 'Manta Ray' (casual marina cafe/bar, coastal Mediterranean); had a temporary closure listed, check status. |

**Verified:** qualia ([website](https://www.qualia.com.au)) · Beach Club · Reef View Hotel · Bommie · Romano's

### Heidelberg
5 verified · 2 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Hotel Die Hirschgasse | correct name: **Die Hirschgasse Heidelberg** · in Heidelberg (Neuenheim) · hotel · [source](https://www.heidelberg-marketing.de/heidelberg/ukv/house/FIT00020070290197658?lang=en) · Historic hotel at Hirschgasse 3, first recorded in 1472. |
| Stay | Der Europäische Hof | correct name: **Hotel Europäischer Hof Heidelberg** · in Heidelberg · hotel · [source](https://guide.michelin.com/en/hotels-stays/heidelberg/der-europaische-hof-heidelberg-9816) · Family-run five-star hotel, opened in 1865. |

**Verified:** Arthotel Heidelberg ([website](https://www.arthotel.de/)) · Hotel Zum Ritter St. Georg ([website](http://www.regensburghotel.de)) · Zum Roten Ochsen ([website](https://www.roterochsen.de/)) · Café Knösel ([website](http://www.cafeknösel-heidelberg.de)) · Schnitzelbank ([website](https://www.schnitzelbank-heidelberg.de))

### Hydra
2 verified · 4 to correct · 2 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Orloff Resort | correct name: **Orloff Boutique Hotel** · in Hydra town · hotel · [source](https://www.fodors.com/world/europe/greece/the-saronic-gulf-islands/hotels/reviews/orloff-boutique-hotel-469270) · Boutique hotel in an 18th-century mansion; called Orloff Boutique Hotel, not 'Resort'; open March–October. |
| Stay | Hotel Leto | correct name: **Hotel Leto Hydra** · in Hydra town · hotel · [source](https://sp.booking.com/hotel/gr/leto.html) · Hotel near the harbour; opened 1965, renovated 2021. |
| Eat | Taverna Ostria | correct name: **Ostria** · in Hydra town · restaurant · [source](https://www.thisisathens.org/excursions-day-trips/ostria-hydra) · Seafood taverna; its current opening wasn't checked separately. |
| Eat | Sunset Bar | correct name: **Sunset Restaurant** · in Hydra town · restaurant · [source](https://greeka.com/saronic/hydra/eat-drink/restaurants/town/sunset-restaurant) · Restaurant on the ramparts west of the harbour; it's a restaurant, not a bar. |

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | The Old Mill House | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. No rental called Old Mill House found on Hydra; the closest is the 'Hydra Windmill' on HydraDirect. |
| Stay | Casa Ammos | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. No hotel called Casa Ammos found on Hydra. |

**Verified:** Techne · Isalos

### Ibiza
5 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Hotel Mirador de Dalt Vila | correct name: **Hotel Mirador de Dalt Vila (Relais & Châteaux)** · in Dalt Vila, Ibiza Town · hotel · [source](https://guide.michelin.com/en/hotels-stays/ibiza/hotel-mirador-de-dalt-vila-6378) · Small Relais & Châteaux hotel inside the old walled town, Plaza de España 4. |

**Verified:** Six Senses Ibiza ([website](https://www.sixsenses.com/en/resorts/ibiza)) · Hacienda Na Xamena ([website](https://www.haciendanaxamena-ibiza.com/)) · Es Boldado · La Paloma ([website](https://www.palomaibiza.com/)) · Es Torrent

### Kitzbühel
4 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Café Praxmair | **Closed.** in Kitzbühel · café · [source](https://www.kitzbuehel.com/en/press/press-releases/prax-off-with-top-class-programme) · Closed mid-September 2023; Hermès boutique now in the former café. |

**Verified:** Schloss Lebenberg · A-ROSA Kitzbühel · Hotel Tennerhof ([website](https://www.tennerhof.com/)) · Rosi's Sonnbergstuben

### Kyoto
5 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Ryokan Hana | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. No ryokan called simply 'Ryokan Hana'; only similar names (Kyomachiya Hana no Yado Hanayo, Hana Kanzashi, Ryokan Hanaikada, Ryokan Hanaya). |
| Stay | Machiya in Higashiyama | **A description, not a business.** A description (a townhouse rental in Higashiyama), not a named business. |

**Verified:** Hoshinoya Kyoto ([website](https://hoshinoresorts.com/ja/brands/hoshinoya)) · Four Seasons Hotel Kyoto · Gion Okumura · Weekenders Coffee ([website](https://www.weekenderscoffee.com/)) · Nishiki Market ([website](https://www.kyoto-nishiki.or.jp/index.html))

### La Digue
6 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Takamaka beach shack | **A description, not a business.** Description; La Digue has no Takamaka beach. The real shack is Takamaka Café at Anse Sévère. |

**Verified:** Château St Cloud · Six Senses Zil Pasyon · Le Domaine de L'Orangeraie · Le Repaire · Chez Jules · Fish Trap

### Lake Como
5 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Albergo Milano, Varenna | correct name: **Albergo Milano Hotel & Apartments** · in Varenna · hotel · [source](https://www.hotels.com/ho862267744/albergo-milano-hotel-apartments-varenna-italy/) (we say B&B) · 3-star lakefront hotel at Via XX Settembre 35; closed Nov–Feb; a hotel, not a B&B. |

**Verified:** Il Sereno ([website](https://www.serenohotels.com/)) · Villa Cipressi ([website](https://www.hotelvillacipressi.it/)) · Il Gatto Nero ([website](https://www.ristorantegattonero.it)) · Locanda La Tirlindana · Bar Il Molo

### Lake Garda
6 verified · 0 to correct · 0 to look at

**Verified:** Villa Feltrinelli ([website](http://www.villafeltrinelli.com)) · Lefay Resort & Spa Lago di Garda · Hotel Sirmione ([website](https://www.termedisirmione.com)) · La Rucola 2.0 ([website](https://www.ristorantelarucola.it/)) · Ai Beati · Agli Angeli

### Lake Louise
4 verified · 2 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | Fairview | correct name: **Fairview Bar & Restaurant** · in Lake Louise (Fairmont Chateau Lake Louise) · restaurant · [website](https://www.fairmont.com/en/hotels/lake-louise/fairmont-chateau-lake-louise/dining/fairview-bar-and-restaurant.restaurant.html) · [source](https://www.fairmont.com/en/hotels/lake-louise/fairmont-chateau-lake-louise/dining/fairview-bar-and-restaurant.restaurant.html) · Fine dining with Victoria Glacier views; dinner only. |
| Eat | Laggan's Mountain Bakery | correct name: **Laggan's Mountain Bakery & Delicatessen** · in Lake Louise (Samson Mall) · café · [source](https://www.banfflakelouise.com/business/laggans-mountain-bakery-and-deli) · Bakery-deli since 1987, 101 Village Road. |

**Verified:** Fairmont Chateau Lake Louise ([website](https://www.fairmont.com/lake-louise/)) · Moraine Lake Lodge · Post Hotel ([website](https://posthotel.com/)) · Lake Agnes Tea House

### Lanzarote
6 verified · 0 to correct · 0 to look at

**Verified:** Princesa Yaiza Suite Hotel Resort · Finca de Arrieta · Hotel Volcán Lanzarote · El Risco · La Tegala · Bodega La Geria

### Las Vegas
6 verified · 0 to correct · 0 to look at

**Verified:** Bellagio ([website](https://www.bellagio.com)) · The Cosmopolitan · Wynn Las Vegas ([website](https://www.wynnlasvegas.com/)) · Bacchanal Buffet ([website](https://www.caesars.com/caesars-palace/restaurants/bacchanal-buffet)) · Lotus of Siam ([website](https://www.lotusofsiamlv.com/)) · Hash House A Go Go

### Lisbon
7 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Santiago de Alfama | correct name: **Santiago de Alfama - Boutique Hotel** · in Lisbon (Alfama) · hotel · [source](https://guide.michelin.com/en/hotels-stays/lisbon/santiago-de-alfama-boutique-hotel-8830) · 19-room boutique hotel in a 15th-century palace on Rua de Santiago; Michelin Key. |

**Verified:** Memmo Alfama · Casa Alfama · The Lumiares · Four Seasons Hotel Ritz Lisbon · Cervejaria Ramiro ([website](https://www.cervejariaramiro.pt/)) · Taberna da Rua das Flores · Manteigaria

### Longleat
4 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | The Lord Thynne | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. No hotel called The Lord Thynne found; the inn on the Longleat estate is the Bath Arms, Horningsham. |
| Eat | The Bell at Kilmington | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. No Bell pub in Kilmington found; nearby are the Bell & Crown (Zeals) and the Spread Eagle (Stourton); Kilmington's Red Lion is listed closed by CAMRA. |
| Eat | Center Parcs Forest Café | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. Center Parcs Longleat Forest is real but no 'Forest Café' found; its listed eateries include Café Rouge, Bella Italia, Las Iguanas, Huck's, Grand Café, Sports Café. |

**Verified:** The Bath Arms ([website](https://www.jdwetherspoon.com/pubs/all-pubs/england/wiltshire/the-bath-arms-warminster)) · Woolley Grange · Center Parcs Longleat Forest ([website](https://www.centerparcs.co.uk/discover-center-parcs/holiday-locations/longleat-forest.html)) · The Bath Arms ([website](https://www.jdwetherspoon.com/pubs/all-pubs/england/wiltshire/the-bath-arms-warminster))

### Madeira
7 verified · 0 to correct · 0 to look at

**Verified:** Quinta Jardins do Lago ([website](https://www.jardinsdolago.com)) · Reid's Palace · Quinta da Serra · Quinta do Furão ([website](https://www.quintadofurao.com/)) · Kampo · Mercado dos Lavradores ([website](https://mercados.cm-funchal.pt/)) · Taberna da Poncha

### Madrid
5 verified · 2 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Only YOU Boutique Hotel | correct name: **Only YOU Boutique Hotel Madrid** · in Chueca/Salesas, Madrid · hotel · [source](https://guide.michelin.com/en/hotels-stays/madrid/only-you-boutique-hotel-madrid-8366) · Boutique hotel in a 19th-century palace on Calle Barquillo; One Michelin Key. |
| Eat | Sobrino de Botín | in Madrid (centre, near Plaza Mayor) · restaurant · price £££ · [website](https://botin.es) · [source](https://timeout.com/madrid/restaurants-and-cafes/el-sobrino-de-botin) (we say ££) · Founded 1725, Guinness 'oldest restaurant'; Time Out price 3 of 4 (we have 2). |

**Verified:** Mandarin Oriental Ritz, Madrid ([website](https://www.mandarinoriental.com/madrid/hotel-ritz/luxury-hotel)) · Room Mate Óscar ([website](https://room-matehotels.com/en/oscar/)) · Four Seasons Hotel Madrid ([website](https://www.fourseasons.com/es-es/madrid/)) · Casa Lucio ([website](http://casalucio.es/)) · Mercado de San Miguel

### Mallorca
7 verified · 0 to correct · 0 to look at

**Verified:** Cap Rocat ([website](https://caprocat.com)) · Can Ferrereta · Son Brull ([website](https://sonbrull.com)) · Ikos Porto Petro · Ca'n Joan de s'Aigo · Marc Fosh ([website](https://www.marcfosh.com/es)) · Sa Foradada

### Malta
7 verified · 0 to correct · 0 to look at

**Verified:** The Phoenicia Malta ([website](https://www.phoeniciamalta.com/)) · Rosselli – AX Privilege ([website](https://rossellimalta.com)) · Palazzo Consiglia ([website](http://palazzoconsiglia.com/)) · Hotel Juliani ([website](https://www.hoteljuliani.com)) · Noni · Ta' Rikardu · Is-Suq tal-Belt

### Marbella
6 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | Skina | in Marbella Old Town · restaurant · price ££££ · [source](https://guide.michelin.com/es/es/andalucia/marbella/restaurante/skina) (we say £££) · Two Michelin stars, €€€€; tiny (four tables) in the old town. |

**Verified:** Marbella Club Hotel · Puente Romano Beach Resort · Hotel Claude Marbella · Ikos Andalusia · La Niña del Pisto · Nikki Beach ([website](https://www.nikkibeach.com/marbella))

### Marrakech
7 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Dar Lila | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. Ambiguous: similarly named Riad Lila (Derb Dabachi), Riad Dar Lilas (Derb Chourafa) and a 'Riad dar Lila' (Derb el Karma, one aggregator only); none clearly 'Dar Lila'. |

**Verified:** El Fenn · Riad Zitoun · Riad Yasmine · Nomad ([website](https://nomadmarrakech.com)) · Café des Épices ([website](https://cafedesepices.ma/)) · Dar Yacout ([website](https://daryacout.com/)) · Le Jardin

### Mauritius
7 verified · 0 to correct · 0 to look at

**Verified:** One&Only Le Saint Géran · LUX* Le Morne · Lakaz Chamarel ([website](http://www.lakazchamarel.com/)) · Four Seasons Resort Mauritius at Anahita · Le Château de Bel Ombre · Chez Tante Athalie · Port Louis street food

### Menorca
5 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Faustino Gran Relais & Château | correct name: **Faustino Gran Relais & Châteaux** · in Ciutadella, Menorca · hotel · [source](https://www.relaischateaux.com/gb/details/faustino-gran/) · Relais & Châteaux (note: Châteaux, not Château) in four palaces in old Ciutadella, 24 rooms. |

**Verified:** Torralbenc · Menorca Experimental ([website](https://menorcaexperimental.com/)) · Es Cranc · Smoix · Sa Foganya

### Milan
6 verified · 0 to correct · 0 to look at

**Verified:** Portrait Milano · Room Mate Giulia ([website](https://room-matehotels.com/en/giulia/)) · Palazzo Parigi ([website](https://www.palazzoparigi.com/)) · Trattoria Milanese · Pasticceria Marchesi ([website](https://www.pasticceriamarchesi.it/)) · Ratanà ([website](https://www.ratana.it/))

### Monaco
7 verified · 0 to correct · 0 to look at

**Verified:** Hôtel de Paris Monte-Carlo · Hôtel Hermitage Monte-Carlo · Monte-Carlo Bay Hotel & Resort ([website](https://www.montecarlobay.com/)) · Novotel Monte-Carlo · Le Louis XV – Alain Ducasse ([website](https://www.montecarlosbm.com/en/restaurant-monaco/le-louis-xv-alain-ducasse-hotel-de-paris)) · Marché de la Condamine · Café de Paris Monte-Carlo

### Mykonos
4 verified · 2 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Cavo Tagoo | correct name: **Cavo Tagoo Mykonos** · in Mykonos Town (outskirts, Tagoo) · hotel · [source](https://www.booking.com/hotel/gr/cavo-tagoo-mykonos1.html) · Five-star adults-only hotel with infinity pool over the sea. |
| Stay | Bill & Coo Suites | correct name: **Bill&Coo Mykonos (formerly Bill & Coo Suites and Lounge)** · in Megali Ammos, Mykonos · hotel · [source](https://www.hotels.com/ho253932/bill-coo-suites-and-lounge-mykonos-greece/) · 5-star, Leading Hotels of the World; booking sites now list it as Bill&Coo Mykonos. |

**Verified:** Semeli Hotel · Kiki's Tavern · Nammos · Niko's Taverna

### New York
6 verified · 0 to correct · 0 to look at

**Verified:** The Greenwich Hotel · The Whitby · Ace Hotel Brooklyn ([website](https://acehotel.com/brooklyn/)) · Katz's Delicatessen ([website](https://www.katzsdelicatessen.com)) · Via Carota ([website](https://www.viacarota.com)) · Joe's Pizza ([website](https://www.joespizzanyc.com/))

### Nice
8 verified · 0 to correct · 0 to look at

**Verified:** Hotel Negresco ([website](https://www.lenegresco.com)) · Hôtel La Pérouse ([website](https://www.hotel-la-perouse.com/en/)) · Hôtel Le Grimaldi · Hôtel Windsor ([website](https://www.hotelwindsornice.com/)) · Grand-Hôtel du Cap-Ferrat, A Four Seasons Hotel ([website](https://www.fourseasons.com/capferrat/)) · La Merenda ([website](https://lamerenda.net/)) · Chez Pipo · Le Plongeoir ([website](https://www.leplongeoir.com/))

### Orlando
4 verified · 0 to correct · 5 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Lakeside Pool Villa | **A description, not a business.** A description, not a named business. |
| Stay | Palm Resort Orlando | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. No 'Palm Resort Orlando'; closest names are Gaylord Palms Resort (Kissimmee), Orlando Palms, Marriott's Royal Palms. |
| Eat | Winter Park brunch | **A description, not a business.** A description (brunch in Winter Park), not a named restaurant. |
| Eat | Kathmandu Kitchen | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. Kathmandu Kitchens exist in other US cities and Dublin, but none found in Orlando. |
| Eat | Lake Eola food trucks | **A description, not a business.** Not a business: food trucks gather at Lake Eola Park for city events such as Finally Food Truck Friday. |

**Verified:** Four Seasons Orlando · Disney's Animal Kingdom Lodge · Grand Floridian ([website](https://disneyworld.disney.go.com/resorts/grand-floridian-resort-and-spa/)) · The Ravenous Pig

### Oxford
6 verified · 0 to correct · 0 to look at

**Verified:** The Randolph ([website](https://www.hilton.com/en/hotels/lonrdgu-graduate-oxford-uk/)) · The Store · Old Bank Hotel · Gee's ([website](https://www.geesrestaurant.co.uk/)) · The Turf Tavern · Vaults & Garden

### Palermo
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Palazzo Butera Rooms | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. Palazzo Butera is an art museum with no rooms found; nearby on Via Butera are Maison Butera and Butera Apartments Luxury. |

**Verified:** Villa Igiea ([website](https://www.roccofortehotels.com/hotels-and-resorts/villa-igiea/?utm_source=google&utm_medium=local&utm_campaign=villa-igiea)) · BB22 Palace · Ballarò Market · Bisso Bistrot ([website](https://m.facebook.com/Bisso-Bistrot-993350527361506/)) · Antica Focacceria ([website](https://anticafocacceria.it))

### Paris
7 verified · 0 to correct · 0 to look at

**Verified:** Hôtel Particulier Montmartre ([website](https://www.hotelparticulier.com)) · Hôtel des Grands Boulevards ([website](https://www.grandsboulevardshotel.com/)) · Le Pigalle · Hôtel du Marais ([website](https://www.hotelhautmarais.com/)) · Clamato ([website](https://clamato-charonne.fr/)) · Le Bistrot d'à Côté · Bouillon Pigalle ([website](https://www.bouillonlesite.com))

### Polignano a Mare
4 verified · 1 to correct · 2 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | Il Super Mago del Gelo | correct name: **Il Super Mago del Gelo (Mario Campanella)** · in Polignano a Mare · gelateria / bar · [source](https://wanderlog.com/place/details/508686/the-super-mago-del-gelo-mario-campanella) · Historic gelateria on Piazza Garibaldi, famous for its Caffè Speciale. |

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Masseria Ulivo | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. No 'Masseria Ulivo' near Polignano; real nearby masserie include Masseria AuraTerrae, Masseria del Crocifisso, Masseria Saccente. |
| Stay | Trullo near Alberobello | **A description, not a business.** A description (a trullo rental), not a named business. |

**Verified:** Borgo Egnazia · Grotta Palazzese ([website](https://www.grottapalazzese.it/)) · Pescaria ([website](https://www.pescaria.it/)) · Antiche Mura

### Porto
6 verified · 0 to correct · 0 to look at

**Verified:** The Yeatman ([website](https://www.the-yeatman-hotel.com/)) · Torel Avantgarde · Pestana Vintage Porto · Cantinho do Avillez ([website](http://cantinhodoavillez.pt/cantinho-porto/)) · Café Santiago · Taberna dos Mercadores

### Positano
8 verified · 0 to correct · 0 to look at

**Verified:** Le Sirenuse ([website](https://sirenuse.it/)) · Casa Buonocore · Villa Limone · Hotel Scalinatella · Da Adolfo · La Tagliata ([website](https://www.latagliata.com/)) · Da Vincenzo ([website](https://www.davincenzo.it/)) · Chez Black

### Provence
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Restaurant Prévôt | **Closed.** correct name: **Maison Prévôt** · in Cavaillon, Provence · restaurant · [source](https://www.echodumardi.com/actualite/clap-de-fin-pour-la-maison-prevot/?print=pdf) · Melon-themed restaurant lost its star in 2021 and closed in January 2023. |

**Verified:** La Bastide de Gordes ([website](https://airelles.com/fr/destination/gordes-hotel)) · Coquillade Provence ([website](https://www.coquillade.fr/)) · Hôtel Les Ateliers de l'Image ([website](https://www.ateliers-image.fr/)) · La Bastide de Moustiers · Le Bistrot du Paradou

### Rhodes
4 verified · 2 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Lindos Blu | correct name: **Lindos Blu Luxury Hotel & Suites - Adults Only** · in Vlicha bay, near Lindos, Rhodes · hotel · [source](https://www.slh.com/hotels/lindos-blu) · Adults-only (17+), seasonal April to October, hillside over the sea just outside Lindos. |
| Eat | Marco Polo Café | correct name: **Marco Polo Cafe** · in Rhodes Old Town · restaurant · [source](https://www.greeka.com/dodecanese/rhodes/eat-drink/restaurants/old-town/marco-polo/) · Dinner-only garden restaurant at Marco Polo Mansion; seasonal (roughly April to October). |

**Verified:** Melenos Lindos ([website](https://www.melenoslindos.com/)) · Lindos Imperial · Mavrikos · Kalypso

### Rome
6 verified · 0 to correct · 0 to look at

**Verified:** Hotel de Russie · Hotel Vilòn · The Hoxton, Rome · Roscioli Salumeria con Cucina ([website](https://www.salumeriaroscioli.com/)) · Da Enzo al 29 · Pizzarium Bonci ([website](https://www.bonci.it/))

### Rottnest Island
4 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Discovery Rottnest Island | correct name: **Discovery Resorts - Rottnest Island** · in Rottnest Island (Pinky Beach) · glamping eco-tent resort · [website](https://www.discoveryholidayparks.com.au/resorts/rottnest-island/about-the-property) · [source](https://www.rottnestisland.com/stay/accommodation/discovery-rottnest-island) · 83 eco-tents behind Pinky Beach, opened 2019; now branded Discovery Resorts. |

**Verified:** Hotel Rottnest ([website](https://www.hotelrottnest.com.au/)) · Samphire Rottnest ([website](https://samphirerottnest.com.au/)) · Hotel Rottnest ([website](https://www.hotelrottnest.com.au/)) · Rottnest Bakery

### San Francisco
6 verified · 0 to correct · 0 to look at

**Verified:** Fairmont San Francisco ([website](https://www.fairmont.com/san-francisco/)) · Hotel Vitale · The Ritz-Carlton, San Francisco ([website](http://www.ritzcarlton.com/en/Properties/SanFrancisco/)) · Tartine Bakery ([website](https://tartinebakery.com/san-francisco/bakery)) · Zuni Café ([website](https://zunicafe.com/)) · Swan Oyster Depot ([website](https://swanoysterdepot.net/))

### Santorini
5 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Grace Hotel Santorini | correct name: **Grace Hotel Santorini, Auberge Resorts Collection** · in Imerovigli, Santorini · hotel · [source](https://guide.michelin.com/en/hotels-stays/santorini/grace-hotel-santorini-5978) · Clifftop adults-leaning (14+) boutique hotel, seasonal April to October; now part of Auberge Collection. |

**Verified:** Canaves Oia · Astra Suites · Metaxi Mas ([website](https://www.santorini-metaximas.gr/)) · Ammoudi Fish Tavern ([website](https://ammoudisantorini.com)) · Lucky's Souvlakis

### Sardinia
5 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | Il Pescatore, Porto Cervo | Renamed. correct name: **Quattropassi al Pescatore** · in Vecchio Molo, Porto Cervo · restaurant · [source](https://www.italia.it/en/sardegna/arzachena/where-to-eat/quattropassi-al-pescatore) · Formerly Il Pescatore; renovated with a menu by Antonio Mellino (Quattro Passi). |

**Verified:** Hotel Cala di Volpe ([website](http://www.caladivolpe.com/)) · Petra Segreta Resort & Spa · Hotel Capo d'Orso Thalasso & Spa ([website](https://www.hotelcapodorso.com/)) · La Gritta · Su Gologone

### Seville
6 verified · 0 to correct · 0 to look at

**Verified:** Hotel Alfonso XIII ([website](https://www.marriott.com/es/hotels/svqlc-hotel-alfonso-xiii-a-luxury-collection-hotel-seville/overview/)) · Corral del Rey · Hotel Casa 1800 · Eslava ([website](https://espacioeslava.com/)) · El Rinconcillo ([website](https://www.elrinconcillo.es)) · Bodega Santa Cruz

### Singapore
6 verified · 0 to correct · 0 to look at

**Verified:** Raffles Hotel ([website](https://raffles.com/singapore)) · The Warehouse Hotel · Marina Bay Sands ([website](https://www.marinabaysands.com/)) · Maxwell Food Centre · Lau Pa Sat · Burnt Ends ([website](https://burntends.com.sg/))

### South Africa
6 verified · 1 to correct · 1 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | Babel at Babylonstoren | correct name: **Babel** · in Babylonstoren, Simondium (Franschhoek valley) · restaurant · [source](https://www.eatout.co.za/venue/babel-at-babylonstoren/) · Farm-to-table restaurant in a converted cowshed; book well ahead. |

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | A flat in Bo-Kaap | **A description, not a business.** A description, not a named business. |

**Verified:** The Silo Hotel · Babylonstoren ([website](https://www.babylonstoren.com/)) · Sabi Sabi Bush Lodge · La Colombe ([website](https://www.lacolombe.co.za)) · Kloof Street House · Mzoli's

### Sri Lanka
6 verified · 0 to correct · 0 to look at

**Verified:** Cape Weligama ([website](http://www.capeweligama.com/)) · Amangalla ([website](https://www.aman.com/resorts/amangalla/)) · 98 Acres Resort · Ministry of Crab · Rice and curry · Pedlar's Inn Café

### St Anton
5 verified · 2 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Chalet Valluga | correct name: **Chalet Valluga (Mountain Lodge)** · in St Anton am Arlberg (Gastig) · catered ski chalet · [source](https://www.skisolutions.com/accommodations/chalet-valluga) · Catered chalet sold by UK ski operators, not an Airbnb. |
| Stay | Arlberg1800 Resort | correct name: **arlberg1800 RESORT (Arlberg Hospiz Hotel)** · in St. Christoph am Arlberg · hotel · [source](https://tyrol.com/book-your-holiday/hotels/a-arlberg-hospiz-hotel-1) · Five-star resort in St. Christoph, the next village up from St Anton, same ski area. |

**Verified:** Hotel Anton ([website](https://hotelanton.at/)) · Hotel Schwarzer Adler ([website](https://www.schwarzeradler.com/)) · Hospiz Alm ([website](https://www.hospiz.com)) · MooserWirt ([website](https://www.mooserwirt.at/)) · Krazy Kanguruh ([website](https://www.krazykanguruh.com/))

### St Ives
5 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | The Hub | correct name: **Hub St Ives** · in St Ives (The Wharf) · restaurant / bar (burgers) · [source](https://visitstives.com/food_drink/the-hub-st-ives/) · Harbourfront burger place, the original Hub Box. |

**Verified:** Boskerris Hotel · Harbour Loft ([website](https://stmichaelsmount.co.uk/shopping-eating/afternoon-tea/)) · Tregenna Castle · Porthminster Beach Café · Porthmeor Beach Café ([website](https://porthmeor-beach.co.uk))

### Stratford-upon-Avon
6 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Ettington Park | correct name: **Ettington Park Hotel** · in Alderminster, near Stratford-upon-Avon · hotel · [website](https://www.handpickedhotels.co.uk/ettingtonpark) · [source](https://www.handpickedhotels.co.uk/ettingtonpark) · Country-house hotel about 6 miles from Stratford (Hand Picked Hotels). |

**Verified:** Hotel Indigo Stratford ([website](https://www.ihg.com/hotelindigo/hotels/gb/en/stratford-upon-avon/cvtsa/hoteldetail)) · The Arden Hotel ([website](http://www.theardenhotelstratford.com/)) · Hotel du Vin Stratford ([website](https://www.hotelduvin.com/locations/stratford-upon-avon/)) · The Rooftop Restaurant ([website](https://www.rsc.org.uk/rooftop)) · The Dirty Duck ([website](https://www.greeneking.co.uk/pubs/warwickshire/dirty-duck)) · Lambs ([website](https://www.lambsrestaurant.co.uk/))

### Tanzania
2 verified · 1 to correct · 1 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Four Seasons Safari Lodge | correct name: **Four Seasons Safari Lodge Serengeti** · in Central Serengeti · safari lodge · [website](https://www.fourseasons.com/serengeti/) · [source](https://press.fourseasons.com/serengeti/hotel-facts/) · 77 rooms/suites/villas; pool overlooks a watering hole. |

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | A bush breakfast | **A description, not a business.** An activity, not a restaurant. |

**Verified:** Sayari Camp · Serengeti Serena Safari Lodge

### Tenerife
6 verified · 0 to correct · 0 to look at

**Verified:** The Ritz-Carlton, Abama ([website](https://www.ritzcarlton.com/en/hotels/spain/abama)) · Bahía del Duque · Hotel Botánico · El Rincón de Juan Carlos · A guachinche · San Sebastián 57

### The Algarve
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | A villa in Quinta do Lago | **A description, not a business.** A description, not a named business. |

**Verified:** Vila Vita Parc ([website](https://www.vilavitaparc.com/)) · Pine Cliffs · Vila Joya · O Leão de Porches · Vai e Volta

### The Cotswolds
5 verified · 2 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | The Wild Rabbit Cottage | correct name: **The Wild Rabbit (Kingham village cottages)** · in Kingham · inn with self-catering cottages · [website](https://thewildrabbit.co.uk) · [source](https://thewildrabbit.co.uk/the-cottages/kingham-village-cottages/) · The Wild Rabbit pub rents cottages (Little Owl, Bunny Cottage…); none is called 'The Wild Rabbit Cottage'. |
| Eat | Daylesford Farm Café | correct name: **The Trough (café at Daylesford Organic Farm)** · in Daylesford, near Kingham · café · [source](https://guide.michelin.com/hu/en/gloucestershire/daylesford/restaurant/cafe-at-daylesford-organic) · Farm café with a Michelin Green Star; SquareMeal says £30–49 average. |

**Verified:** The Fish Hotel · Thyme · The Lygon Arms ([website](https://www.lygonarmshotel.co.uk/)) · The Swan · The Wild Rabbit

### The Maldives
4 verified · 4 to correct · 1 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Gili Lankanfushi | in Lankanfushi, North Malé Atoll · resort · [website](https://gili-lankanfushi.com/) · [source](https://gili-lankanfushi.com/) (we say Villa) · 45 overwater villas; no-shoes policy is well documented. |
| Stay | Joali | correct name: **JOALI Maldives** · in Muravandhoo Island, Raa Atoll · resort · [source](https://guide.michelin.com/ch/it/hotels-stays/muravandhoo-island/joali-maldives-14133) (we say Villa) · Art-focused luxury resort, 73 beach and overwater villas, opened 2018. |
| Stay | Six Senses Laamu | in Olhuveli Island, Laamu Atoll · resort · [website](https://www.sixsenses.com/en/resorts/laamu) · [source](https://guide.michelin.com/en/hotels-stays/olhuveli/six-senses-laamu-6352) (we say Villa) · Beach and overwater villas; Michelin Key. |
| Stay | Four Seasons Resort Maldives at Landaa Giraavaru | in Landaa Giraavaru, Baa Atoll · resort · [website](https://www.fourseasons.com/maldiveslg/) · [source](https://www.fourseasons.com/maldiveslg/) (we say Villa) · In Baa Atoll UNESCO Biosphere Reserve; manta programme confirmed. |

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Sandbank dinner | **A description, not a business.** A description of an experience many resorts sell, not a named restaurant. |

**Verified:** Soneva Jani ([website](https://soneva.com/resorts/soneva-jani/)) · Kuramathi Island ([website](https://www.kuramathi.com)) · Ithaa Undersea · Fish market, Malé

### The Whitsundays
3 verified · 0 to correct · 0 to look at

**Verified:** InterContinental Hayman Island ([website](https://www.ihg.com/intercontinental/hotels/us/en/hayman-island/hisha/hoteldetail)) · Coral Sea Marina Resort · Fish D'vine

### Turks and Caicos
5 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | Hemingway's | correct name: **Hemingway's on the Beach** · in Grace Bay, Providenciales · restaurant · [source](https://www.frommers.com/destinations/turks-and-caicos/restaurants/hemingways) · Beachfront restaurant at The Sands at Grace Bay. |

**Verified:** COMO Parrot Cay · Grace Bay Club · The Palms · Coco Bistro · Da Conch Shack

### Tuscany
5 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Castello di Casole | correct name: **Castello di Casole, A Belmond Hotel, Tuscany** · in Casole d'Elsa · hotel · [website](https://www.belmond.com/en/hotels/europe/italy/castello-di-casole-tuscany) · [source](https://guide.michelin.com/en/hotels-stays/casole-d-Elsa/castello-di-casole-a-belmond-hotel-tuscany-6433) · Belmond estate hotel near Siena; seasonal (closes late Nov-Mar). |

**Verified:** Borgo Pignano · Castiglion del Bosco ([website](https://wine.castigliondelbosco.com/)) · Osteria Le Logge ([website](http://www.osterialelogge.it/)) · Antica Macelleria Cecchini ([website](https://www.dariocecchini.com/)) · Trattoria Sostanza

### Val d'Isère
6 verified · 0 to correct · 0 to look at

**Verified:** Le Blizzard · Hotel Avancher ([website](https://www.hotel-avancher-valdisere.com/)) · Le Yule · La Folie Douce · L'Edelweiss · La Fruitière

### Val Thorens
4 verified · 1 to correct · 2 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | La Folie Douce | correct name: **La Folie Douce Val Thorens** · in Val Thorens · bar · [source](https://www.valthorens.com/en/equipement/la-folie-douce-val-thorens/) · Après-ski venue on the slopes with La Fruitière restaurant inside. |

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Ski-in Chalet Cîmes | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. No 'Chalet Cîmes' found; closest is Résidence Les Cîmes de Caron (apartments), not a hotel. |
| Eat | Le Bouchon | **Couldn't find it anywhere** (OpenStreetMap or the web): may be invented. No restaurant called Le Bouchon found in Val Thorens. |

**Verified:** Altapura ([website](https://www.altapura.fr/)) · Fitz Roy ([website](https://www.beaumier.com/fr/proprietes/hotel-le-fitz-roy/)) · Koh-I Nor · Les Chalets du Thorens

### Venice
6 verified · 0 to correct · 0 to look at

**Verified:** Aman Venice · Ca' Maria Adele · Hotel Danieli ([website](https://www.fourseasons.com/venice/)) · Cantina Do Spade ([website](https://cantinadospade.com/)) · Harry's Bar ([website](http://www.harrysbarvenezia.com/)) · Trattoria Al Gatto Nero ([website](https://www.gattonero.com/))

### Verbier
7 verified · 0 to correct · 0 to look at

**Verified:** Cordée des Alpes ([website](https://www.kvhotels.com/fr/hotels-verbier/hotel-cordee-des-alpes.html)) · Chalet d'Adrien ([website](https://chalet-adrien.com/)) · W Verbier ([website](https://www.wverbier.com)) · Hotel Farinet · Cabane Mont Fort ([website](https://cabanemontfort.com)) · La Marlenaz ([website](https://www.marlenaz.ch/)) · Le Rouge

### Victoria Falls
5 verified · 0 to correct · 0 to look at

**Verified:** The Victoria Falls Hotel · Matetsi Victoria Falls ([website](https://matetsivictoriafalls.com/)) · Tongabezi · The Lookout Café · Stanley's Terrace

### Warwick Castle
2 verified · 2 to correct · 3 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Warwick Castle Knight's Village | correct name: **Warwick Castle Knight's Village (Woodland Lodges)** · in Warwick · lodges · [website](https://www.warwick-castle.com/short-breaks/knight-s-village/) · [source](https://www.warwick-castle.com/short-breaks/knight-s-village/) · Woodland and Knight's lodges in the castle grounds; not a hotel. |
| Stay | Warwick Castle Glamping | correct name: **Warwick Castle Medieval Glamping (Knight's Village)** · in Warwick · glamping · [website](https://www.warwick-castle.com/short-breaks/accommodation/knights-village-glamping/) · [source](https://www.warwick-castle.com/short-breaks/accommodation/knights-village-glamping/) (we say Hotel) · Medieval-themed tents in the Knight's Village; seasonal. |

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | The Lord Leycester Hotel | **Closed.** correct name: **Lord Leycester Hotel** · in Warwick (Jury Street) · hotel · [source](https://en.wikipedia.org/wiki/Lord_Leycester_Hotel) · Closed as a hotel in summer 2016 and converted to flats (completed 2018); CAMRA lists it closed. |
| Eat | Tailors | **Closed.** in Warwick (Market Place) · restaurant · [source](https://www.thestaffcanteen.com/News/tailors-restaurant-announces-closure-after-16-years-of-service) · Closed June 2023; the site is now Hem (opened Feb 2024, chef Dan Cavell of Tailors). |
| Eat | The castle feast | **A description, not a business.** Description; the castle runs ticketed events (Medieval/Kingmaker's Banquet, Tournament Feast) in the Great Hall. |

**Verified:** The Tudor House Inn ([website](http://www.thetudorhousewarwick.co.uk/)) · Thomas Oken Tea Rooms ([website](https://thomasokentearooms.co.uk/))

### York
6 verified · 1 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | Bettys | correct name: **Bettys Café Tea Rooms, York** · in York (St Helen's Square) · café / tea room · [website](https://www.bettys.co.uk/bettys-york) · [source](https://www.bettys.co.uk/bettys-york) · Famous tea rooms at 6-8 St Helen's Square. |

**Verified:** The Grays Court ([website](https://www.grayscourtyork.com/)) · The Grand, York ([website](https://www.thegrandyork.co.uk/)) · Middlethorpe Hall · No.1 York · Brew & Brownie ([website](https://brewandbrownie.uk/cafe)) · The Star Inn the City ([website](https://www.starinnthecity.co.uk/))

### Zakynthos
3 verified · 2 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Porto Zante Villas | correct name: **Porto Zante Villas & Spa** · in Tragaki, Zakynthos · villa resort · [source](https://guide.michelin.com/is/en/hotels-stays/zakynthos/porto-zante-villas-spa-8780) · Beachfront villas with private pools, SLH member, seasonal April to October. |
| Stay | Lesante Blu | correct name: **Lesante Blu Exclusive Beach Resort** · in Tragaki, Zakynthos · hotel · [source](https://guide.michelin.com/en/hotels-stays/zakynthos/lesante-blu-exclusive-beach-resort-9365) · Adults-only, Leading Hotels of the World, 92 rooms. |

**Verified:** Olea All Suite Hotel · Taverna Porto Limnionas · Prosilio ([website](https://www.prosiliozakynthos.gr/))

### Zanzibar
6 verified · 2 to correct · 0 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | Emerson Spice Rooftop | correct name: **Emerson Spice (rooftop Tea House restaurant)** · in Stone Town · rooftop restaurant (in a hotel) · [source](https://guide.michelin.com/en/hotels-stays/zanzibar/emerson-spice-9252) · Hotel's rooftop restaurant, set menu with sundown cocktail; sister Emerson on Hurumzi has a similar Rooftop Tea House. |
| Eat | Forodhani Gardens | correct name: **Forodhani Gardens night market** · in Stone Town · night food market · [source](https://en.wikipedia.org/wiki/Forodhani_Gardens) · Public seafront park with a nightly street-food market, not a restaurant. |

**Verified:** Matemwe Lodge · Zuri Zanzibar · Kholle House ([website](https://khollehouse.com/)) · Emerson Spice ([website](https://www.emersonspice.com/)) · Lukmaan · The Rock ([website](https://therockrestaurantzanzibar.com))

### Zermatt
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Chalet Matterhorn View | **A description, not a business.** No property with this exact name; reads as a description (many Zermatt rentals have Matterhorn-view chalet titles). |

**Verified:** The Omnia ([website](https://www.the-omnia.com)) · Cervo Mountain Resort · Chez Vrony · Findlerhof · Café du Pont

### Zurich
6 verified · 0 to correct · 0 to look at

**Verified:** Baur au Lac ([website](https://www.bauraulac.ch/)) · Widder Hotel · 25hours Hotel Langstrasse ([website](https://www.25hours-hotels.com/hotels/zuerich/langstrasse)) · Kronenhalle ([website](https://www.kronenhalle.com)) · Zeughauskeller ([website](https://www.zeughauskeller.ch/)) · Sprüngli ([website](https://www.spruengli.ch/de/standorte/paradeplatz-hauptsitz.html))

## Hotel guide: not found in OpenStreetMap
These 357 of the guide's 1147 hotels weren't found by OpenStreetMap in their area. Many will be real (OpenStreetMap is incomplete, especially for small hotels and villas); they haven't been web-checked.

- **Abu Dhabi:** Emirates Palace Mandarin Oriental · Qasr Al Sarab Desert Resort · Jumeirah at Saadiyat Island Resort
- **Algarve:** Bela Vista Hotel & Spa · Casa Mãe
- **Amalfi Coast:** Hotel Il San Pietro di Positano · Hotel Santa Caterina · Monastero Santa Rosa · Borgo Santandrea · Casa Angelina · Hotel Poseidon
- **Anguilla:** Belmond Cap Juluca
- **Antigua:** Carlisle Bay · Hermitage Bay · Cocobay Resort
- **Argentine Patagonia:** EOLO Patagonia's Spirit
- **Athens:** The Dolli at Acropolis
- **Azores:** White Exclusive Suites & Villas · Furnas Boutique Hotel
- **Bahamas:** The Ocean Club, A Four Seasons Resort · Rosewood Baha Mar · Kamalame Cay
- **Bali:** Four Seasons Resort Bali at Sayan · Hanging Gardens of Bali · Kayon Jungle Resort
- **Banff:** Rimrock Resort Hotel · Mount Engadine Lodge
- **Bangkok:** Ariyasom Villa
- **Barbados:** Sandy Lane · The Crane Resort
- **Barcelona:** Kabul Party Hostel
- **Bath:** The Royal Crescent Hotel & Spa
- **Beijing:** Aman Summer Palace
- **Belize:** Cayo Espanto · Matachica Resort · Victoria House Resort & Spa
- **Biarritz:** Regina Experimental
- **Bodrum:** Amanruya · Six Senses Kaplankaya
- **Botswana:** Sandibe Okavango Safari Lodge
- **Brazilian coast:** Fasano Trancoso · NANNAI Noronha
- **British Virgin Islands:** Rosewood Little Dix Bay · Necker Island · Guana Island
- **Bruges:** St Christopher's Inn Bauhaus
- **Budapest:** Maverick City Lodge
- **Buenos Aires:** Faena Hotel Buenos Aires
- **Byron Bay:** Raes on Watego's · Crystalbrook Byron
- **Cairo:** Marriott Mena House
- **Cannes:** Five Seas Hotel
- **Cape Town:** Belmond Mount Nelson Hotel · Ellerman House · The Marly · Once in Cape Town
- **Cape Winelands:** La Residence
- **Cappadocia:** Museum Hotel
- **Capri:** Capri Palace Jumeirah · JK Place Capri · Capri Tiberio Palace
- **Cartagena:** Hotel Casa Pestagua
- **Chamonix:** Le Hameau Albert 1er
- **Chiang Mai:** Anantara Chiang Mai Resort · Anantara Golden Triangle Elephant Camp
- **Colombia:** The Charlee Hotel
- **Corfu:** Rou Estate
- **Cornwall:** The Headland
- **Costa Rica:** Nayara Springs · Nayara Tented Camp · Four Seasons Resort Costa Rica at Peninsula Papagayo · Kasiiya Papagayo · Nantipa – A Tico Beach Experience
- **Cotswolds:** Soho Farmhouse · Estelle Manor · Lords of the Manor · Cowley Manor Experimental · Barnsley House · Calcot & Spa
- **Courchevel:** Le K2 Palace
- **Curaçao & Aruba:** Baoase Luxury Resort · Avila Beach Hotel · Bucuti & Tara Beach Resort
- **Cusco & Sacred Valley:** Sol y Luna
- **Cyprus:** Parklane, a Luxury Collection Resort
- **Delhi & Agra:** The Imperial New Delhi
- **Devon:** The Pig at Combe
- **Dolomites:** Rosa Alpina · Forestis · Cristallo, a Luxury Collection Resort · Adler Spa Resort Dolomiti
- **Dominican Republic:** Casa de Campo · Eden Roc Cap Cana · Amanera
- **Dubai:** Bulgari Resort Dubai · Al Maha, a Luxury Collection Desert Resort
- **Dubrovnik:** Rixos Premium Dubrovnik
- **Easter Island:** Nayara Hangaroa
- **Essaouira:** Heure Bleue Palais · Le Jardin des Douars
- **Fiji:** Turtle Island · Laucala Island · Vomo Island
- **Florence:** SoprArno Suites
- **Florida Keys:** Little Palm Island · Casa Marina Key West · Ocean Key Resort
- **French Polynesia:** St. Regis Bora Bora Resort · InterContinental Bora Bora Resort & Thalasso Spa · Le Taha'a Island Resort & Spa
- **Fuerteventura:** Gran Hotel Atlantis Bahía Real · Sheraton Fuerteventura Beach
- **Galápagos:** Pikaia Lodge · Galapagos Safari Camp
- **Garden Route:** Tsala Treetop Lodge · Kurland Hotel
- **Goa:** Ahilya by the Sea · Taj Exotica Resort & Spa, Goa
- **Gran Canaria:** Santa Catalina, a Royal Hideaway Hotel · Salobre Hotel
- **Granada:** Palacio de Santa Paula · Carmen de la Alcubilla del Caracol
- **Great Barrier Reef:** Lizard Island Resort · Silky Oaks Lodge · Daintree Ecolodge
- **Guatemala:** La Lancha
- **Hakone:** Hakone Ginyu · Hyatt Regency Hakone
- **Halkidiki:** Sani Resort · Danai Beach Resort & Villas
- **Hallstatt:** Seehotel Grüner Baum
- **Hawaii:** Four Seasons Resort Maui at Wailea · Montage Kapalua Bay · 1 Hotel Hanalei Bay
- **Hoi An:** Four Seasons Resort The Nam Hai · Anantara Hoi An Resort · La Siesta Hoi An · Hotel Royal Hoi An
- **Hong Kong:** YHA Mei Ho House
- **Hvar:** Palace Elisabeth · Little Green Bay
- **Hydra:** Hotel Hydrea · Cotommatae · Hydroussa
- **Ibiza:** Ushuaïa Ibiza Beach Hotel · Hard Rock Hotel Ibiza · Hostal La Torre
- **Iguazú:** Belmond Hotel das Cataratas
- **Interlaken:** Victoria-Jungfrau Grand Hotel · Hotel Bellevue des Alpes · Balmers Hostel
- **Istanbul:** Four Seasons Hotel Istanbul at Sultanahmet · Six Senses Kocataş Mansions
- **Jamaica:** Round Hill Hotel and Villas · Half Moon
- **Jordan:** Feynan Ecolodge
- **José Ignacio:** Bahia Vik · Estancia Vik
- **Kangaroo Island:** Southern Ocean Lodge
- **Kenya:** Angama Mara · Mahali Mzuri · Governors' Camp
- **Kerala:** Niraamaya Retreats Surya Samudra
- **Koh Phangan:** Santhiya Koh Phangan
- **Koh Samui:** Four Seasons Resort Koh Samui · Kamalaya · Santiburi Koh Samui
- **Krabi:** Phulay Bay, a Ritz-Carlton Reserve · Pimalai Resort & Spa · Six Senses Yao Noi
- **Kruger:** Singita Lebombo · Sabi Sabi Earth Lodge · Lion Sands · Londolozi · Royal Malewane · Jock Safari Lodge · Ulusaba Private Game Reserve
- **Kyoto:** Hiiragiya
- **Lake Como:** Villa d'Este · Passalacqua · Il Sereno Lago di Como · Mandarin Oriental, Lago di Como · Hotel Royal Victoria
- **Lake District:** Gilpin Hotel & Lake House · Another Place, The Lake · The Forest Side · Langdale Chase
- **Lake Garda:** Hotel Lido Palace · Eala My Lakeside Dream
- **Lanzarote:** Hotel Seaside Los Jameos
- **Las Vegas:** The Venetian Resort
- **London:** Shangri-La The Shard · Chiltern Firehouse
- **Los Cabos:** Chileno Bay Resort
- **Luang Prabang:** Rosewood Luang Prabang
- **Lucerne:** Hotel Schweizerhof Luzern · Bürgenstock Resort
- **Luxor:** Al Moudira
- **Madrid:** Only YOU Boutique Hotel Madrid
- **Malaysia:** The RuMa Hotel and Residences · Shangri-La Rasa Ria
- **Maldives:** Soneva Fushi · One&Only Reethi Rah · Cheval Blanc Randheli · Baros Maldives · Conrad Maldives Rangali Island · Velaa Private Island
- **Mallorca:** Castell Son Claret · Jumeirah Mallorca · Can Bordoy Grand House · Park Hyatt Mallorca · St. Regis Mardavall · Sant Francesc Hotel Singular
- **Malta:** Corinthia Hotel St George's Bay
- **Marrakech:** Four Seasons Resort Marrakech
- **Matera:** Palazzo Margherita
- **Mauritius:** Royal Palm Beachcomber Luxury · Shangri-La Le Touessrok · The Oberoi Beach Resort, Mauritius
- **Mendoza:** The Vines Resort & Spa · Cavas Wine Lodge
- **Menorca:** Villa Le Blanc Gran Meliá
- **Méribel:** Le Kaïla
- **Mexico City:** Hotel Carlota · Ignacia Guest House
- **Miami:** Faena Hotel Miami Beach · Fontainebleau Miami Beach
- **Milan:** Park Hyatt Milano
- **Milos:** Milos Cove
- **Montenegro:** Regent Porto Montenegro · One&Only Portonovi
- **Montreal & Quebec:** Le Mount Stephen
- **Mumbai:** The Taj Mahal Palace
- **Mustique:** Cotton House
- **Mykonos:** Kenshō Boutique Hotel · Santa Marina · San Giorgio Mykonos
- **Namibia:** Hoanib Skeleton Coast Camp
- **Nepal:** Tiger Mountain Pokhara Lodge
- **New York:** Aman New York · The Standard, High Line · Freehand New York · HI NYC Hostel
- **Niseko:** Park Hyatt Niseko Hanazono
- **North Island:** Hotel Britomart · The Lodge at Kauri Cliffs · Eagles Nest · Treetops Lodge & Estate
- **Norwegian fjords:** Hotel Union Øye · Juvet Landscape Hotel
- **Okinawa:** Halekulani Okinawa
- **Oman:** Anantara Al Jabal Al Akhdar
- **Orlando:** Disney's Polynesian Village Resort · Universal's Loews Portofino Bay Hotel · Hard Rock Hotel at Universal Orlando
- **Osaka:** The St. Regis Osaka
- **Paris:** Le Pavillon de la Reine
- **Paros:** Parilio
- **Patagonia:** Explora Patagonia · EcoCamp Patagonia
- **Peloponnese:** Amanzoe · Euphoria Retreat
- **Philippines:** El Nido Resorts Lagen Island · Cauayan Island Resort · Nay Palad Hideaway
- **Phu Quoc:** JW Marriott Phu Quoc Emerald Bay · Regent Phu Quoc
- **Phuket:** Amanpuri · Kata Rocks
- **Portofino:** Splendido Mare · Imperiale Palace Hotel
- **Prague:** Four Seasons Hotel Prague · Augustine, a Luxury Collection Hotel · Mandarin Oriental, Prague · Czech Inn
- **Provence:** Airelles Gordes, La Bastide
- **Puerto Rico:** Dorado Beach, a Ritz-Carlton Reserve · Condado Vanderbilt Hotel
- **Puerto Vallarta:** Hotel Mousai
- **Puglia:** Masseria Torre Maizza · Masseria Moroseta · Masseria San Domenico · Castello di Ugento
- **Queenstown:** Matakauri Lodge · Whare Kea Lodge
- **Red Sea:** Four Seasons Resort Sharm El Sheikh · Kempinski Hotel Soma Bay
- **Rio de Janeiro:** Fasano Rio de Janeiro · Hotel Santa Teresa Rio MGallery
- **Riviera Maya:** Hotel Esencia · Nizuc Resort & Spa · Chablé Maroma
- **Rome:** G-Rough
- **Rwanda:** Bisate Lodge · One&Only Gorilla's Nest · Singita Kwitonda Lodge
- **Saint-Tropez:** Hôtel Lou Pinet · White 1921
- **San Miguel de Allende:** Rosewood San Miguel de Allende · Casa Sierra Nevada
- **Santiago:** Hotel Magnolia
- **Santorini:** Katikies · Mystique
- **Sardinia:** Forte Village · Petra Segreta
- **Scottish Highlands:** Gleneagles · Killiehuntly Farmhouse
- **Seoul:** Four Seasons Hotel Seoul · Rakkojae Seoul
- **Seville:** EME Catedral Hotel · Hacienda de San Rafael
- **Seychelles:** North Island · Fregate Island Private
- **Shanghai:** Amanyangyun · The PuLi Hotel and Spa
- **Sicily:** Belmond Grand Hotel Timeo · Belmond Villa Sant'Andrea · Verdura Resort · Monaci delle Terre Nere
- **Siem Reap:** Shinta Mani Angkor
- **Sintra:** Tivoli Palácio de Seteais
- **Sorrento:** Bellevue Syrene · Maison La Minervetta
- **Sri Lanka:** Amanwella
- **St Barts:** Cheval Blanc St-Barth Isle de France
- **St Lucia:** Anse Chastanet · BodyHoliday
- **St. Moritz:** Kulm Hotel St. Moritz
- **Tanzania:** Singita Sasakwa Lodge · The Highlands
- **Tasmania:** MONA Pavilions
- **Tenerife:** Royal Hideaway Corales Beach · Baobab Suites
- **Tromsø:** Scandic Ishavshotel
- **Tulum:** Habitas Tulum · Casa Malca
- **Turks and Caicos:** Amanyara · The Shore Club Turks & Caicos
- **Turquoise Coast:** Villa Mahal
- **Tuscany:** Borgo San Felice · Il Borro · COMO Castello Del Nero
- **Uluru:** Longitude 131° · Sails in the Desert
- **Val d'Isère:** Hôtel Barmes de l'Ours
- **Vancouver & Whistler:** Wedgewood Hotel
- **Venice:** Belmond Hotel Cipriani
- **Victoria Falls:** Royal Livingstone Hotel by Anantara · Tongabezi Lodge
- **West of Ireland:** Cliff House Hotel
- **Western Australia:** Smiths Beach Resort
- **Yosemite & Yellowstone:** The Ahwahnee · Rush Creek Lodge · Old Faithful Inn
- **Yucatán:** Casa Las Tortugas
- **Zanzibar:** &Beyond Mnemba Island
- **Zermatt:** Riffelalp Resort 2222 m

## Recommendations

**Filling gaps with real places**
1. **Remove or replace** everything under "Looks fake…" above: descriptions posing as places ("Lakeside Pool Villa", "Nyhavn Canal Flat"), and names no source can find. Where a destination is left short, add real, well-reviewed places from a reliable list (see the next point) rather than writing new ones by hand.
2. **Use a places API as the source of truth** for hotels and restaurants: Google Places (best coverage, includes price level, opening status "permanently closed", website and photos; paid per request after a free monthly credit) or Foursquare Places (generous free tier). Store each place's API id with it, so its details can be refreshed. OpenStreetMap (free, already used for the map and the hotel list) is a good free fallback but has no price levels or reliable closure data.
3. **Keep made-up numbers out of real places:** show scores only from real people's ratings once there are enough, and "Price to check" or a live price instead of sample prices.

**Keeping it accurate**
4. **Refresh on a schedule:** a monthly GitHub job (like the ones already used for map pins and the hotel list) re-checks every place against the API and flags anything closed, renamed or moved, for review before anything changes.
5. **Check before adding:** new places go in only with an API id (or an OpenStreetMap id) and a source, never typed by hand.
6. **Let people report problems:** a small "Something wrong with this place?" link on hotel and restaurant pages, feeding the same review list the owner already uses for reports.
7. **Label sample content** clearly until it's replaced (it already says "Example page" on place pages).

*Sources: OpenStreetMap contributors (ODbL), plus the web pages linked for each place.*
