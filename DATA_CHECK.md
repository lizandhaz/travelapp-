# Data check: hotels and restaurants

*Made 2026-12-01 for the owner's review (1 Dec 2026). Nothing has been changed or removed yet.*

## In short

| | Checked | Verified | Needs correcting | Looks fake, closed or couldn't verify |
|---|---|---|---|---|
| Hotels on destination pages (incl. Crete's extra list) | 363 | 249 | 1 | 113 |
| Restaurants on destination pages | 270 | 214 | 3 | 53 |
| Hotel guide (suggestions in Add a trip, and stays on place pages) | 1147 | 790 | (not web-checked) | 357 not found in OpenStreetMap |

**What "verified" means here:** the name was found in OpenStreetMap, as a hotel or restaurant, in that destination (or found by a web search with a reliable source). It does **not** prove it's open today: OpenStreetMap is updated by volunteers and rarely marks closures. Places found only on the web were checked against booking sites, Michelin, official sites and the like; each has its source linked.

**What is made up and can't be verified (all destinations):**
- **Scores** (places, hotels, restaurants) and **friends' quotes and picks** are sample content from the design prototype.
- **Hotel prices** ("from about £350 a night") are rough sample figures, not live prices.
- **Restaurant price levels** (£–££££) were set by hand. Where a web search found a real price level it's shown below; the rest are unchecked.
- **Hotel types** (Hotel, Villa, Airbnb) were set by hand; a few "Airbnb" stays are descriptions rather than real listings (flagged below).

## How it was checked
1. **OpenStreetMap** (free map data, ODbL): every name was looked up near its destination by a GitHub job (`scripts/check-places.mjs`, results in `scripts/out/place-check.json`). This gives the name as mapped, the type, the position and often the website.
2. **Web search** for the 174 hotels and restaurants on destination pages that OpenStreetMap couldn't confirm: is it real, open, in the right place, and what's its website and price level. Each has a source link.
3. The **hotel guide** (1147 names) was checked against OpenStreetMap only; the 357 it didn't find are listed at the end without a web check (too many to search by hand). OpenStreetMap's own hotel list (`osmHotels.ts`) comes straight from OpenStreetMap, so it wasn't re-checked.

## By destination
Each destination lists what needs correcting and what looks fake, closed or unverifiable first, then what's verified.

### Athens
4 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Hotel Grande Bretagne | **Not verified.** OpenStreetMap's closest match is something else ("Μεγάλη Βρεταννία", hotel) |
| Stay | Four Seasons Astir Palace | **Not verified.** Not found in OpenStreetMap |
| Eat | Ta Karamanlidika tou Fani | **Not verified.** Not found in OpenStreetMap |

**Verified:** The Zillers Athens · Electra Metropolis · Diporto · Kuzina

### Avoriaz
1 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Hôtel des Dromonts | **Not verified.** OpenStreetMap's closest match is something else ("Village des Enfants", square) |
| Stay | Amara | **Not verified.** OpenStreetMap's closest match is something else ("Amara", neighbourhood) |
| Eat | Les Lindarets | **Not verified.** OpenStreetMap's closest match is something else ("Les Lindarets", hamlet) |

**Verified:** MiL8

### Barcelona
6 verified · 0 to correct · 0 to look at

**Verified:** Hotel Arts Barcelona ([website](https://hotelartsbarcelona.com)) · Casa Bonay · Yurbban Passage · Cal Pep ([website](https://www.calpep.com/)) · El Xampanyet ([website](https://www.elxampanyet.com/)) · Bar Cañete ([website](https://www.barcanete.com/))

### Bath
6 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Number One Bath | **Not verified.** Not found in OpenStreetMap |

**Verified:** The Bath Priory ([website](https://www.thebathpriory.co.uk/)) · No.15 Great Pulteney ([website](https://www.guesthousehotels.co.uk/)) · The Royal Crescent Hotel ([website](https://www.royalcrescent.co.uk/)) · Sally Lunn's ([website](https://www.sallylunns.co.uk/)) · Colonna & Small's ([website](http://www.colonnaandsmalls.co.uk/)) · Corkage ([website](https://corkagebath.com/chapel-row/))

### Bora Bora
4 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | The St. Regis Bora Bora | **Not verified.** OpenStreetMap's closest match is something else ("The St. Regis Bora Bora", local authority) |
| Stay | Le Bora Bora by Pearl Resorts | **Not verified.** Not found in OpenStreetMap |
| Eat | La Villa Mahana | **Not verified.** Not found in OpenStreetMap |

**Verified:** Four Seasons Bora Bora ([website](http://www.fourseasons.com/borabora/)) · Conrad Bora Bora Nui ([website](https://conradhotels3.hilton.com/en/hotels/french-polynesia/conrad-bora-bora-nui-PPTBNCI/index.html?WT.mc_id=zLMEC0PF1CH2NaturalSearch3Google_LGHotelListing4DGGeneric_Nov5LocalSearch6PPTBNCI7EN8i1)) · Bloody Mary's · Snack Matira

### Bordeaux
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Les Sources de Caudalie | **Not verified.** Not found in OpenStreetMap |

**Verified:** InterContinental Bordeaux – Le Grand Hôtel ([website](https://bordeaux.intercontinental.com/)) · Mama Shelter Bordeaux · Le Chapon Fin ([website](https://www.chapon-fin.com/fr/node/278)) · Le Petit Commerce ([website](https://www.facebook.com/pg/LE-PETIT-COMMERCE-151929008218963)) · Marché des Capucins ([website](http://marchedescapucins.com/))

### Brighton
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Riddle & Finns on the Beach | **Not verified.** Not found in OpenStreetMap |

**Verified:** Drakes · Artist Residence Brighton ([website](http://arthotelbrighton.co.uk/)) · The Grand Brighton · Small Batch Coffee · Burnt Orange

### Cambridge
6 verified · 0 to correct · 0 to look at

**Verified:** Gonville Hotel · University Arms ([website](https://universityarms.com/)) · Graduate Cambridge ([website](https://www.hilton.com/en/hotels/stngagu-graduate-cambridge/)) · Midsummer House · Fitzbillies ([website](https://www.fitzbillies.com/pages/trumpington-street)) · Aromi ([website](https://www.aromi.co.uk/))

### Capri
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | J.K. Place Capri | **Not verified.** Not found in OpenStreetMap |

**Verified:** Hotel Caesar Augustus ([website](https://www.caesar-augustus.com/)) · Hotel La Minerva · Da Paolino · La Fontelina ([website](https://www.fontelina-capri.com/en/restaurant)) · Pulalli

### Chamonix
5 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Hameau Albert 1er | **Not verified.** Not found in OpenStreetMap |
| Eat | Le Cap Horn | **Not verified.** Not found in OpenStreetMap |

**Verified:** Les Grands Montets Hotel ([website](https://www.hotel-grands-montets.com/)) · Chalet Les Praz ([website](https://www.facebook.com/61589866975555/)) · Hôtel Mont-Blanc Chamonix · La Crèmerie du Glacier ([website](http://www.lacremerieduglacier.fr/)) · Refuge du Lac Blanc ([website](https://refuge-lac-blanc.fr/))

### Cheltenham
5 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Ellenborough Park | **Not verified.** OpenStreetMap's closest match is something else ("Ellenborough Park", park) |
| Eat | The Ivy Montpellier Brasserie | **Not verified.** Not found in OpenStreetMap |

**Verified:** No.38 The Park ([website](https://www.no38thepark.com/)) · No. 131 ([website](https://theluckyonion.com/property/no-131/)) · The Queens Hotel · Le Champignon Sauvage ([website](https://www.lechampignonsauvage.co.uk/)) · Coffee Dispensary ([website](https://www.dispensaryshop.co.uk/))

### Cinque Terre
4 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | La Torretta Lodge | **Not verified.** Not found in OpenStreetMap |
| Stay | La Mala | **Not verified.** Not found in OpenStreetMap |

**Verified:** Hotel Porto Roca ([website](https://www.portoroca.it/)) · Belforte ([website](https://www.ristorantebelforte.it/)) · Trattoria dal Billy · Nessun Dorma

### Comporta
3 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Sublime Comporta | **Not verified.** OpenStreetMap's closest match is something else ("Sublime Comporta", service) |
| Stay | Casa Arrozal | **Not verified.** Not found in OpenStreetMap |
| Stay | Casas na Areia | **Not verified.** Not found in OpenStreetMap |

**Verified:** Sal · Museu do Arroz · Comporta Café

### Copenhagen
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Nyhavn Canal Flat | **Not verified.** Not found in OpenStreetMap |

**Verified:** Hotel Sanders ([website](https://hotelsanders.com/)) · Nobis Hotel ([website](https://nobishotel.dk/)) · Juno the Bakery ([website](https://www.junothebakery.com/)) · Barr ([website](https://restaurantbarr.com/)) · Torvehallerne ([website](https://torvehallernekbh.dk/))

### Corfu
6 verified · 0 to correct · 0 to look at

**Verified:** Domes Miramare ([website](https://domesresorts.com/domesmiramare/)) · Ikos Dassia ([website](https://ikosresorts.com/resorts/ikos-dassia/)) · Grecotel Corfu Imperial · The Venetian Well · Taverna Agni · Rex ([website](https://rexrestaurant.gr/))

### Costa Brava
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Hotel Llevant | **Not verified.** OpenStreetMap's closest match is something else ("Llevant - Hotel Medinyà", bus stop) |

**Verified:** Mas de Torrent ([website](https://www.hotelmastorrent.com/es/gastronomia/)) · Hotel Aigua Blava ([website](https://www.hotelaiguablava.com/)) · El Celler de Can Roca ([website](https://cellercanroca.com/index.htm)) · Toc al Mar · Compartir ([website](http://www.compartircadaques.com))

### Courchevel
2 verified · 2 to correct · 3 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Stay | Hôtel des Trois Vallées | Found nearby but not in Courchevel: Rue des Alpes, Le Bettex, Saint-Martin-de-Belleville |
| Eat | La Saulire | Found nearby but not in Courchevel: Chemin des Myosotis, Le Laitelet, Méribel-Mottaret |

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Le K2 Altitude | **Not verified.** Not found in OpenStreetMap |
| Stay | Hotel Le Lana | **Not verified.** Not found in OpenStreetMap |
| Eat | Le Bel Air | **Not verified.** Not found in OpenStreetMap |

**Verified:** Les Grandes Alpes · Le Chalet de Pierres

### Crete
34 verified · 0 to correct · 22 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Taverna Tamam | **Not verified.** Not found in OpenStreetMap |
| Eat | Raki at the harbour | **Not verified.** Not found in OpenStreetMap |
| Eat | Bougatsa Iordanis | **Not verified.** Not found in OpenStreetMap |
| Stay | Elounda Beach Hotel & Villas | **Not verified.** Not found in OpenStreetMap |
| Stay | Elounda Peninsula All Suite Hotel | **Not verified.** Not found in OpenStreetMap |
| Stay | Porto Elounda Golf & Spa Resort | **Not verified.** OpenStreetMap's closest match is something else ("Porto Elounda Golf & Spa Resort", golf course) |
| Stay | Elounda Gulf Villas | **Not verified.** Not found in OpenStreetMap |
| Stay | Royal Marmin Bay Boutique & Art Hotel | **Not verified.** Not found in OpenStreetMap |
| Stay | St. Nicolas Bay Resort Hotel & Villas | **Not verified.** Not found in OpenStreetMap |
| Stay | Minos Palace Hotel & Suites | **Not verified.** Not found in OpenStreetMap |
| Stay | Aspros Potamos Cottages | **Not verified.** OpenStreetMap's closest match is something else ("Natura Cottages", guest house) |
| Stay | Mitsis Laguna Resort & Spa | **Not verified.** Not found in OpenStreetMap |
| Stay | Nana Princess Suites Villas & Spa | **Not verified.** Not found in OpenStreetMap |
| Stay | Out of the Blue Resort & Spa | **Not verified.** Not found in OpenStreetMap |
| Stay | Royal Blue Resort & Spa | **Not verified.** Not found in OpenStreetMap |
| Stay | Grecotel Marine Palace & Aqua Park | **Not verified.** Not found in OpenStreetMap |
| Stay | Avli Lounge Apartments | **Not verified.** Not found in OpenStreetMap |
| Stay | Kapsaliana Village Hotel | **Not verified.** Not found in OpenStreetMap |
| Stay | Vetera Suites | **Not verified.** Not found in OpenStreetMap |
| Stay | Anemos Luxury Grand Resort | **Not verified.** Not found in OpenStreetMap |
| Stay | Ambassadors Residence Boutique Hotel | **Not verified.** Not found in OpenStreetMap |
| Stay | Splanzia Boutique Hotel | **Not verified.** Not found in OpenStreetMap |

**Verified:** Blue Palace Elounda · Domes of Elounda ([website](https://domesresorts.com/domesofelounda/)) · Daios Cove ([website](https://www.daioscovecrete.com/)) · Domes Noruz Chania ([website](https://domesresorts.com/domesnoruzchania/)) · Casa Delfino · To Maridaki ([website](https://www.tomaridaki.gr/en/)) · Ikos Kissamos ([website](https://ikosresorts.com/)) · Elounda Mare Hotel · Elounda Bay Palace ([website](https://www.eloundabay.gr/)) · Cayo Exclusive Resort & Spa · Minos Beach Art Hotel ([website](http://www.minosbeach.com/)) · Istron Bay Hotel · Abaton Island Resort & Spa · Amirandes, Grecotel Boutique Resort ([website](https://www.nrgincharge.gr/)) · Lyttos Beach ([website](https://www.lyttosbeach.gr/)) · Creta Maris Resort ([website](http://www.maris.gr/creta.aspx)) · Aldemar Knossos Royal · Stella Island Luxury Resort & Spa · Cretan Malia Park · Ikaros Beach Luxury Resort & Spa ([website](http://www.ikarosvillage.gr)) · Iberostar Creta Marine ([website](https://www.iberostar.com/en/hotels/creta/iberostar-selection-creta-marine/)) · Lato Boutique Hotel · Olive Green Hotel · GDM Megaron · Grecotel Creta Palace ([website](http://www.grecotel.com/crete/creta-palace/welcome_91.htm)) · Domes Zeen Chania ([website](https://domesresorts.com/domeszeenchania/)) · Ammos Hotel ([website](https://www.ammoshotel.com)) · Euphoria Resort ([website](https://www.euphoriaresort.gr/)) · Kiani Beach Resort ([website](https://www.kianibeach.com)) · Minoa Palace Resort · Pilot Beach Resort ([website](https://www.pilot-beach.gr)) · Hotel Doma · Porto Veneziano Hotel · Milia Mountain Retreat

### Croatia
7 verified · 0 to correct · 0 to look at

**Verified:** Villa Dubrovnik · Maslina Resort, Hvar ([website](https://www.maslinaresort.com)) · Hotel Excelsior Dubrovnik · Cornaro Hotel, Split ([website](https://cornarohotel.com/)) · Proto, Dubrovnik ([website](https://esculaprestaurants.com/?proto)) · Konoba Fetivi, Split · Zori, Palmižana ([website](https://zori.hr/))

### Cyprus
6 verified · 0 to correct · 0 to look at

**Verified:** Anassa ([website](https://www.anassa.com/)) · Nissi Beach Resort ([website](https://nissi-beach.com/)) · Almyra ([website](https://www.almyra.com)) · Seven St Georges Tavern ([website](http://7stgeorges.com/)) · Militzis ([website](https://militzis.com/)) · Bunch of Grapes

### Deià
4 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Es Molí House | **Not verified.** OpenStreetMap's closest match is something else ("Catalunya Pita House", fast food) |
| Eat | Es Racó d'es Teix | **Not verified.** OpenStreetMap's closest match is something else ("Ca ses Sauerschell", restaurant) |

**Verified:** Belmond La Residencia · Hotel Es Petit ([website](https://espetithotel-valldemossa.com/es/)) · Ca's Patró March · Sa Fonda

### Dubai
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Al Ustad Special Kebab | **Not verified.** Not found in OpenStreetMap |

**Verified:** One&Only The Palm ([website](https://thepalm.oneandonlyresorts.com/)) · Jumeirah Al Qasr · Rove Downtown · Pierchic ([website](https://www.jumeirah.com/en/dine/dubai/al-qasr-pierchic)) · Arabian Tea House

### Florence
7 verified · 0 to correct · 0 to look at

**Verified:** Four Seasons Hotel Firenze ([website](https://www.fourseasons.com/florence)) · Hotel Lungarno · Hotel Brunelleschi · Hotel Davanzati ([website](https://www.hoteldavanzati.it)) · Trattoria Mario ([website](http://trattoriamario.com/)) · Buca Mario · All'Antico Vinaio ([website](https://www.allanticovinaio.com/firenze-stazione/))

### Gran Canaria
3 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Seaside Grand Hotel Residencia | **Not verified.** Not found in OpenStreetMap |
| Eat | Poemas by Hermanos Padrón | **Not verified.** Not found in OpenStreetMap |
| Eat | Bodegón Vandama | **Not verified.** Not found in OpenStreetMap |

**Verified:** Lopesan Costa Meloneras ([website](https://www.lopesan.com/es/hoteles/espana/gran-canaria/meloneras/costa-meloneras/)) · Hotel Rural Las Calas ([website](https://www.hotelrurallascalas.com/)) · Mercado del Puerto ([website](https://mercadodelpuerto.net/))

### Hamilton Island
4 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Romano's | **Not verified.** Not found in OpenStreetMap |
| Eat | Manta Ray Café | **Not verified.** Not found in OpenStreetMap |

**Verified:** qualia ([website](https://www.qualia.com.au)) · Beach Club · Reef View Hotel · Bommie

### Heidelberg
5 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Hotel Die Hirschgasse | **Not verified.** OpenStreetMap's closest match is something else ("Die Hirschgasse Heidelberg", building) |
| Stay | Der Europäische Hof | **Not verified.** OpenStreetMap's closest match is something else ("Der Europäische Fernwanderweg Nr.3 und 6 im Frankenwald", map) |

**Verified:** Arthotel Heidelberg ([website](https://www.arthotel.de/)) · Hotel Zum Ritter St. Georg ([website](http://www.regensburghotel.de)) · Zum Roten Ochsen ([website](https://www.roterochsen.de/)) · Café Knösel ([website](http://www.cafeknösel-heidelberg.de)) · Schnitzelbank ([website](https://www.schnitzelbank-heidelberg.de))

### Hydra
2 verified · 0 to correct · 6 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Orloff Resort | **Not verified.** Not found in OpenStreetMap |
| Stay | The Old Mill House | **Not verified.** Not found in OpenStreetMap |
| Stay | Hotel Leto | **Not verified.** Not found in OpenStreetMap |
| Stay | Casa Ammos | **Not verified.** Not found in OpenStreetMap |
| Eat | Taverna Ostria | **Not verified.** Not found in OpenStreetMap |
| Eat | Sunset Bar | **Not verified.** Not found in OpenStreetMap |

**Verified:** Techne · Isalos

### Ibiza
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Hotel Mirador de Dalt Vila | **Not verified.** OpenStreetMap's closest match is something else ("Mirador del Rei Jaume I", viewpoint) |

**Verified:** Six Senses Ibiza ([website](https://www.sixsenses.com/en/resorts/ibiza)) · Hacienda Na Xamena ([website](https://www.haciendanaxamena-ibiza.com/)) · Es Boldado · La Paloma ([website](https://www.palomaibiza.com/)) · Es Torrent

### Kitzbühel
4 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Café Praxmair | **Not verified.** Not found in OpenStreetMap |

**Verified:** Schloss Lebenberg · A-ROSA Kitzbühel · Hotel Tennerhof ([website](https://www.tennerhof.com/)) · Rosi's Sonnbergstuben

### Kyoto
4 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Ryokan Hana | **Not verified.** Not found in OpenStreetMap |
| Stay | Machiya in Higashiyama | **Not verified.** Not found in OpenStreetMap |
| Eat | Gion Okumura | **Not verified.** Not found in OpenStreetMap |

**Verified:** Hoshinoya Kyoto ([website](https://hoshinoresorts.com/ja/brands/hoshinoya)) · Four Seasons Hotel Kyoto · Weekenders Coffee ([website](https://www.weekenderscoffee.com/)) · Nishiki Market ([website](https://www.kyoto-nishiki.or.jp/index.html))

### La Digue
6 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Takamaka beach shack | **Not verified.** Not found in OpenStreetMap |

**Verified:** Château St Cloud · Six Senses Zil Pasyon · Le Domaine de L'Orangeraie · Le Repaire · Chez Jules · Fish Trap

### Lake Como
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Albergo Milano, Varenna | **Not verified.** OpenStreetMap's closest match is something else ("Alberto Milano", guest house) |

**Verified:** Il Sereno ([website](https://www.serenohotels.com/)) · Villa Cipressi ([website](https://www.hotelvillacipressi.it/)) · Il Gatto Nero ([website](https://www.ristorantegattonero.it)) · Locanda La Tirlindana · Bar Il Molo

### Lake Garda
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Lefay Resort & Spa Lago di Garda | **Not verified.** Not found in OpenStreetMap |

**Verified:** Villa Feltrinelli ([website](http://www.villafeltrinelli.com)) · Hotel Sirmione ([website](https://www.termedisirmione.com)) · La Rucola 2.0 ([website](https://www.ristorantelarucola.it/)) · Ai Beati · Agli Angeli

### Lake Louise
4 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Fairview | **Not verified.** OpenStreetMap's closest match is something else ("Fairview", path) |
| Eat | Laggan's Mountain Bakery | **Not verified.** Not found in OpenStreetMap |

**Verified:** Fairmont Chateau Lake Louise ([website](https://www.fairmont.com/lake-louise/)) · Moraine Lake Lodge · Post Hotel ([website](https://posthotel.com/)) · Lake Agnes Tea House

### Lanzarote
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Princesa Yaiza Suite Hotel Resort | **Not verified.** Not found in OpenStreetMap |

**Verified:** Finca de Arrieta · Hotel Volcán Lanzarote · El Risco · La Tegala · Bodega La Geria

### Las Vegas
6 verified · 0 to correct · 0 to look at

**Verified:** Bellagio ([website](https://www.bellagio.com)) · The Cosmopolitan · Wynn Las Vegas ([website](https://www.wynnlasvegas.com/)) · Bacchanal Buffet ([website](https://www.caesars.com/caesars-palace/restaurants/bacchanal-buffet)) · Lotus of Siam ([website](https://www.lotusofsiamlv.com/)) · Hash House A Go Go

### Lisbon
6 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Santiago de Alfama | **Not verified.** OpenStreetMap's closest match is something else ("Santiago", historic) |
| Stay | Four Seasons Hotel Ritz Lisbon | **Not verified.** Not found in OpenStreetMap |

**Verified:** Memmo Alfama · Casa Alfama · The Lumiares · Cervejaria Ramiro ([website](https://www.cervejariaramiro.pt/)) · Taberna da Rua das Flores · Manteigaria

### Longleat
4 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | The Lord Thynne | **Not verified.** Not found in OpenStreetMap |
| Eat | The Bell at Kilmington | **Not verified.** Not found in OpenStreetMap |
| Eat | Center Parcs Forest Café | **Not verified.** OpenStreetMap's closest match is something else ("Café Rouge", restaurant) |

**Verified:** The Bath Arms ([website](https://www.jdwetherspoon.com/pubs/all-pubs/england/wiltshire/the-bath-arms-warminster)) · Woolley Grange · Center Parcs Longleat Forest ([website](https://www.centerparcs.co.uk/discover-center-parcs/holiday-locations/longleat-forest.html)) · The Bath Arms ([website](https://www.jdwetherspoon.com/pubs/all-pubs/england/wiltshire/the-bath-arms-warminster))

### Madeira
7 verified · 0 to correct · 0 to look at

**Verified:** Quinta Jardins do Lago ([website](https://www.jardinsdolago.com)) · Reid's Palace · Quinta da Serra · Quinta do Furão ([website](https://www.quintadofurao.com/)) · Kampo · Mercado dos Lavradores ([website](https://mercados.cm-funchal.pt/)) · Taberna da Poncha

### Madrid
5 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Only YOU Boutique Hotel | **Not verified.** Not found in OpenStreetMap |
| Eat | Sobrino de Botín | **Not verified.** Not found in OpenStreetMap |

**Verified:** Mandarin Oriental Ritz, Madrid ([website](https://www.mandarinoriental.com/madrid/hotel-ritz/luxury-hotel)) · Room Mate Óscar ([website](https://room-matehotels.com/en/oscar/)) · Four Seasons Hotel Madrid ([website](https://www.fourseasons.com/es-es/madrid/)) · Casa Lucio ([website](http://casalucio.es/)) · Mercado de San Miguel

### Mallorca
7 verified · 0 to correct · 0 to look at

**Verified:** Cap Rocat ([website](https://caprocat.com)) · Can Ferrereta · Son Brull ([website](https://sonbrull.com)) · Ikos Porto Petro · Ca'n Joan de s'Aigo · Marc Fosh ([website](https://www.marcfosh.com/es)) · Sa Foradada

### Malta
6 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Is-Suq tal-Belt | **Not verified.** OpenStreetMap's closest match is something else ("Valletta Food Market", food court) |

**Verified:** The Phoenicia Malta ([website](https://www.phoeniciamalta.com/)) · Rosselli – AX Privilege ([website](https://rossellimalta.com)) · Palazzo Consiglia ([website](http://palazzoconsiglia.com/)) · Hotel Juliani ([website](https://www.hoteljuliani.com)) · Noni · Ta' Rikardu

### Marbella
4 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Puente Romano Beach Resort | **Not verified.** Not found in OpenStreetMap |
| Stay | Hotel Claude Marbella | **Not verified.** Not found in OpenStreetMap |
| Eat | Skina | **Not verified.** Not found in OpenStreetMap |

**Verified:** Marbella Club Hotel · Ikos Andalusia · La Niña del Pisto · Nikki Beach ([website](https://www.nikkibeach.com/marbella))

### Marrakech
7 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Dar Lila | **Not verified.** Not found in OpenStreetMap |

**Verified:** El Fenn · Riad Zitoun · Riad Yasmine · Nomad ([website](https://nomadmarrakech.com)) · Café des Épices ([website](https://cafedesepices.ma/)) · Dar Yacout ([website](https://daryacout.com/)) · Le Jardin

### Mauritius
6 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | One&Only Le Saint Géran | **Not verified.** Not found in OpenStreetMap |

**Verified:** LUX* Le Morne · Lakaz Chamarel ([website](http://www.lakazchamarel.com/)) · Four Seasons Resort Mauritius at Anahita · Le Château de Bel Ombre · Chez Tante Athalie · Port Louis street food

### Menorca
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Faustino Gran Relais & Château | **Not verified.** Not found in OpenStreetMap |

**Verified:** Torralbenc · Menorca Experimental ([website](https://menorcaexperimental.com/)) · Es Cranc · Smoix · Sa Foganya

### Milan
6 verified · 0 to correct · 0 to look at

**Verified:** Portrait Milano · Room Mate Giulia ([website](https://room-matehotels.com/en/giulia/)) · Palazzo Parigi ([website](https://www.palazzoparigi.com/)) · Trattoria Milanese · Pasticceria Marchesi ([website](https://www.pasticceriamarchesi.it/)) · Ratanà ([website](https://www.ratana.it/))

### Monaco
3 verified · 0 to correct · 4 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Hôtel de Paris Monte-Carlo | **Not verified.** OpenStreetMap's closest match is something else ("Hôtel de Paris", hotel) |
| Stay | Hôtel Hermitage Monte-Carlo | **Not verified.** OpenStreetMap's closest match is something else ("Hermitage", hotel) |
| Stay | Novotel Monte-Carlo | **Not verified.** OpenStreetMap's closest match is something else ("Novotel", hotel) |
| Eat | Café de Paris Monte-Carlo | **Not verified.** OpenStreetMap's closest match is something else ("Café de Paris", cafe) |

**Verified:** Monte-Carlo Bay Hotel & Resort ([website](https://www.montecarlobay.com/)) · Le Louis XV – Alain Ducasse ([website](https://www.montecarlosbm.com/en/restaurant-monaco/le-louis-xv-alain-ducasse-hotel-de-paris)) · Marché de la Condamine

### Mykonos
3 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Cavo Tagoo | **Not verified.** Not found in OpenStreetMap |
| Stay | Bill & Coo Suites | **Not verified.** Not found in OpenStreetMap |
| Stay | Semeli Hotel | **Not verified.** Not found here; a place with the same name is elsewhere (Thassos Municipality, Thasos Regional Unit) |

**Verified:** Kiki's Tavern · Nammos · Niko's Taverna

### New York
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | The Greenwich Hotel | **Not verified.** OpenStreetMap's closest match is something else ("The Albert Hotel", manor) |

**Verified:** The Whitby · Ace Hotel Brooklyn ([website](https://acehotel.com/brooklyn/)) · Katz's Delicatessen ([website](https://www.katzsdelicatessen.com)) · Via Carota ([website](https://www.viacarota.com)) · Joe's Pizza ([website](https://www.joespizzanyc.com/))

### Nice
8 verified · 0 to correct · 0 to look at

**Verified:** Hotel Negresco ([website](https://www.lenegresco.com)) · Hôtel La Pérouse ([website](https://www.hotel-la-perouse.com/en/)) · Hôtel Le Grimaldi · Hôtel Windsor ([website](https://www.hotelwindsornice.com/)) · Grand-Hôtel du Cap-Ferrat, A Four Seasons Hotel ([website](https://www.fourseasons.com/capferrat/)) · La Merenda ([website](https://lamerenda.net/)) · Chez Pipo · Le Plongeoir ([website](https://www.leplongeoir.com/))

### Orlando
3 verified · 0 to correct · 6 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Lakeside Pool Villa | **Not verified.** Not found in OpenStreetMap |
| Stay | Disney's Animal Kingdom Lodge | **Not verified.** Not found in OpenStreetMap |
| Stay | Palm Resort Orlando | **Not verified.** Not found in OpenStreetMap |
| Eat | Winter Park brunch | **Not verified.** Not found in OpenStreetMap |
| Eat | Kathmandu Kitchen | **Not verified.** Not found in OpenStreetMap |
| Eat | Lake Eola food trucks | **Not verified.** Not found in OpenStreetMap |

**Verified:** Four Seasons Orlando · Grand Floridian ([website](https://disneyworld.disney.go.com/resorts/grand-floridian-resort-and-spa/)) · The Ravenous Pig

### Oxford
6 verified · 0 to correct · 0 to look at

**Verified:** The Randolph ([website](https://www.hilton.com/en/hotels/lonrdgu-graduate-oxford-uk/)) · The Store · Old Bank Hotel · Gee's ([website](https://www.geesrestaurant.co.uk/)) · The Turf Tavern · Vaults & Garden

### Palermo
4 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Palazzo Butera Rooms | **Not verified.** Not found in OpenStreetMap |
| Stay | BB22 Palace | **Not verified.** OpenStreetMap's closest match is something else ("Palace", locality) |

**Verified:** Villa Igiea ([website](https://www.roccofortehotels.com/hotels-and-resorts/villa-igiea/?utm_source=google&utm_medium=local&utm_campaign=villa-igiea)) · Ballarò Market · Bisso Bistrot ([website](https://m.facebook.com/Bisso-Bistrot-993350527361506/)) · Antica Focacceria ([website](https://anticafocacceria.it))

### Paris
7 verified · 0 to correct · 0 to look at

**Verified:** Hôtel Particulier Montmartre ([website](https://www.hotelparticulier.com)) · Hôtel des Grands Boulevards ([website](https://www.grandsboulevardshotel.com/)) · Le Pigalle · Hôtel du Marais ([website](https://www.hotelhautmarais.com/)) · Clamato ([website](https://clamato-charonne.fr/)) · Le Bistrot d'à Côté · Bouillon Pigalle ([website](https://www.bouillonlesite.com))

### Polignano a Mare
4 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Masseria Ulivo | **Not verified.** Not found in OpenStreetMap |
| Stay | Trullo near Alberobello | **Not verified.** Not found in OpenStreetMap |
| Eat | Il Super Mago del Gelo | **Not verified.** Not found in OpenStreetMap |

**Verified:** Borgo Egnazia · Grotta Palazzese ([website](https://www.grottapalazzese.it/)) · Pescaria ([website](https://www.pescaria.it/)) · Antiche Mura

### Porto
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Pestana Vintage Porto | **Not verified.** OpenStreetMap's closest match is something else ("Hotel Pestana", hotel) |

**Verified:** The Yeatman ([website](https://www.the-yeatman-hotel.com/)) · Torel Avantgarde · Cantinho do Avillez ([website](http://cantinhodoavillez.pt/cantinho-porto/)) · Café Santiago · Taberna dos Mercadores

### Positano
7 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Casa Buonocore | **Not verified.** Not found in OpenStreetMap |

**Verified:** Le Sirenuse ([website](https://sirenuse.it/)) · Villa Limone · Hotel Scalinatella · Da Adolfo · La Tagliata ([website](https://www.latagliata.com/)) · Da Vincenzo ([website](https://www.davincenzo.it/)) · Chez Black

### Provence
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Restaurant Prévôt | **Not verified.** Not found in OpenStreetMap |

**Verified:** La Bastide de Gordes ([website](https://airelles.com/fr/destination/gordes-hotel)) · Coquillade Provence ([website](https://www.coquillade.fr/)) · Hôtel Les Ateliers de l'Image ([website](https://www.ateliers-image.fr/)) · La Bastide de Moustiers · Le Bistrot du Paradou

### Rhodes
4 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Lindos Blu | **Not verified.** Not found in OpenStreetMap |
| Eat | Marco Polo Café | **Not verified.** Not found in OpenStreetMap |

**Verified:** Melenos Lindos ([website](https://www.melenoslindos.com/)) · Lindos Imperial · Mavrikos · Kalypso

### Rome
4 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Hotel Vilòn | **Not verified.** Not found in OpenStreetMap |
| Eat | Da Enzo al 29 | **Not verified.** OpenStreetMap's closest match is something else ("Da Enzo", restaurant) |

**Verified:** Hotel de Russie · The Hoxton, Rome · Roscioli Salumeria con Cucina ([website](https://www.salumeriaroscioli.com/)) · Pizzarium Bonci ([website](https://www.bonci.it/))

### Rottnest Island
4 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Discovery Rottnest Island | **Not verified.** OpenStreetMap's closest match is something else ("Discovery Resort Workshops", yes) |

**Verified:** Hotel Rottnest ([website](https://www.hotelrottnest.com.au/)) · Samphire Rottnest ([website](https://samphirerottnest.com.au/)) · Hotel Rottnest ([website](https://www.hotelrottnest.com.au/)) · Rottnest Bakery

### San Francisco
6 verified · 0 to correct · 0 to look at

**Verified:** Fairmont San Francisco ([website](https://www.fairmont.com/san-francisco/)) · Hotel Vitale · The Ritz-Carlton, San Francisco ([website](http://www.ritzcarlton.com/en/Properties/SanFrancisco/)) · Tartine Bakery ([website](https://tartinebakery.com/san-francisco/bakery)) · Zuni Café ([website](https://zunicafe.com/)) · Swan Oyster Depot ([website](https://swanoysterdepot.net/))

### Santorini
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Grace Hotel Santorini | **Not verified.** Not found in OpenStreetMap |

**Verified:** Canaves Oia · Astra Suites · Metaxi Mas ([website](https://www.santorini-metaximas.gr/)) · Ammoudi Fish Tavern ([website](https://ammoudisantorini.com)) · Lucky's Souvlakis

### Sardinia
4 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Petra Segreta Resort & Spa | **Not verified.** Not found in OpenStreetMap |
| Eat | Il Pescatore, Porto Cervo | **Not verified.** OpenStreetMap's closest match is something else ("Ristorante Il Pescatore", restaurant) |

**Verified:** Hotel Cala di Volpe ([website](http://www.caladivolpe.com/)) · Hotel Capo d'Orso Thalasso & Spa ([website](https://www.hotelcapodorso.com/)) · La Gritta · Su Gologone

### Seville
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Corral del Rey | **Not verified.** OpenStreetMap's closest match is something else ("Calle Corral del Rey", living street) |

**Verified:** Hotel Alfonso XIII ([website](https://www.marriott.com/es/hotels/svqlc-hotel-alfonso-xiii-a-luxury-collection-hotel-seville/overview/)) · Hotel Casa 1800 · Eslava ([website](https://espacioeslava.com/)) · El Rinconcillo ([website](https://www.elrinconcillo.es)) · Bodega Santa Cruz

### Singapore
6 verified · 0 to correct · 0 to look at

**Verified:** Raffles Hotel ([website](https://raffles.com/singapore)) · The Warehouse Hotel · Marina Bay Sands ([website](https://www.marinabaysands.com/)) · Maxwell Food Centre · Lau Pa Sat · Burnt Ends ([website](https://burntends.com.sg/))

### South Africa
4 verified · 0 to correct · 4 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | The Silo Hotel | **Not verified.** Not found in OpenStreetMap |
| Stay | Sabi Sabi Bush Lodge | **Not verified.** Not found in OpenStreetMap |
| Stay | A flat in Bo-Kaap | **Not verified.** Not found in OpenStreetMap |
| Eat | Babel at Babylonstoren | **Not verified.** Not found in OpenStreetMap |

**Verified:** Babylonstoren ([website](https://www.babylonstoren.com/)) · La Colombe ([website](https://www.lacolombe.co.za)) · Kloof Street House · Mzoli's

### Sri Lanka
6 verified · 0 to correct · 0 to look at

**Verified:** Cape Weligama ([website](http://www.capeweligama.com/)) · Amangalla ([website](https://www.aman.com/resorts/amangalla/)) · 98 Acres Resort · Ministry of Crab · Rice and curry · Pedlar's Inn Café

### St Anton
5 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Chalet Valluga | **Not verified.** Not found in OpenStreetMap |
| Stay | Arlberg1800 Resort | **Not verified.** Not found in OpenStreetMap |

**Verified:** Hotel Anton ([website](https://hotelanton.at/)) · Hotel Schwarzer Adler ([website](https://www.schwarzeradler.com/)) · Hospiz Alm ([website](https://www.hospiz.com)) · MooserWirt ([website](https://www.mooserwirt.at/)) · Krazy Kanguruh ([website](https://www.krazykanguruh.com/))

### St Ives
3 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Boskerris Hotel | **Not verified.** OpenStreetMap's closest match is something else ("Boskerris Hotel", bus stop) |
| Eat | Porthminster Beach Café | **Not verified.** Not found in OpenStreetMap |
| Eat | The Hub | **Not verified.** OpenStreetMap's closest match is something else ("Learning Hub", yes) |

**Verified:** Harbour Loft ([website](https://stmichaelsmount.co.uk/shopping-eating/afternoon-tea/)) · Tregenna Castle · Porthmeor Beach Café ([website](https://porthmeor-beach.co.uk))

### Stratford-upon-Avon
6 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Ettington Park | **Not verified.** OpenStreetMap's closest match is something else ("Ettington Park", park) |

**Verified:** Hotel Indigo Stratford ([website](https://www.ihg.com/hotelindigo/hotels/gb/en/stratford-upon-avon/cvtsa/hoteldetail)) · The Arden Hotel ([website](http://www.theardenhotelstratford.com/)) · Hotel du Vin Stratford ([website](https://www.hotelduvin.com/locations/stratford-upon-avon/)) · The Rooftop Restaurant ([website](https://www.rsc.org.uk/rooftop)) · The Dirty Duck ([website](https://www.greeneking.co.uk/pubs/warwickshire/dirty-duck)) · Lambs ([website](https://www.lambsrestaurant.co.uk/))

### Tanzania
1 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Four Seasons Safari Lodge | **Not verified.** Not found in OpenStreetMap |
| Stay | Serengeti Serena Safari Lodge | **Not verified.** Not found in OpenStreetMap |
| Eat | A bush breakfast | **Not verified.** Not found in OpenStreetMap |

**Verified:** Sayari Camp

### Tenerife
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Bahía del Duque | **Not verified.** OpenStreetMap's closest match is something else ("Bahia del Duque", bus stop) |

**Verified:** The Ritz-Carlton, Abama ([website](https://www.ritzcarlton.com/en/hotels/spain/abama)) · Hotel Botánico · El Rincón de Juan Carlos · A guachinche · San Sebastián 57

### The Algarve
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | A villa in Quinta do Lago | **Not verified.** Not found in OpenStreetMap |

**Verified:** Vila Vita Parc ([website](https://www.vilavitaparc.com/)) · Pine Cliffs · Vila Joya · O Leão de Porches · Vai e Volta

### The Cotswolds
4 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Thyme | **Not verified.** OpenStreetMap's closest match is something else ("Thyme Close", residential) |
| Stay | The Wild Rabbit Cottage | **Not verified.** Not found in OpenStreetMap |
| Eat | Daylesford Farm Café | **Not verified.** Not found in OpenStreetMap |

**Verified:** The Fish Hotel · The Lygon Arms ([website](https://www.lygonarmshotel.co.uk/)) · The Swan · The Wild Rabbit

### The Maldives
4 verified · 0 to correct · 5 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Gili Lankanfushi | **Not verified.** OpenStreetMap's closest match is something else ("Lankanfushi", islet) |
| Stay | Joali | **Not verified.** OpenStreetMap's closest match is something else ("Joali being Bodufushi", islet) |
| Stay | Six Senses Laamu | **Not verified.** Not found in OpenStreetMap |
| Stay | Four Seasons Resort Maldives at Landaa Giraavaru | **Not verified.** OpenStreetMap's closest match is something else ("Landaa Giraavaru", islet) |
| Eat | Sandbank dinner | **Not verified.** Not found in OpenStreetMap |

**Verified:** Soneva Jani ([website](https://soneva.com/resorts/soneva-jani/)) · Kuramathi Island ([website](https://www.kuramathi.com)) · Ithaa Undersea · Fish market, Malé

### The Whitsundays
2 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Coral Sea Marina Resort | **Not verified.** OpenStreetMap's closest match is something else ("Coral Sea Marina Resort", marina) |

**Verified:** InterContinental Hayman Island ([website](https://www.ihg.com/intercontinental/hotels/us/en/hayman-island/hisha/hoteldetail)) · Fish D'vine

### Turks and Caicos
4 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | COMO Parrot Cay | **Not verified.** Not found in OpenStreetMap |
| Eat | Hemingway's | **Not verified.** Not found in OpenStreetMap |

**Verified:** Grace Bay Club · The Palms · Coco Bistro · Da Conch Shack

### Tuscany
4 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Castello di Casole | **Not verified.** OpenStreetMap's closest match is something else ("Casa Castello", isolated dwelling) |
| Stay | Borgo Pignano | **Not verified.** OpenStreetMap's closest match is something else ("Pignano", hamlet) |

**Verified:** Castiglion del Bosco ([website](https://wine.castigliondelbosco.com/)) · Osteria Le Logge ([website](http://www.osterialelogge.it/)) · Antica Macelleria Cecchini ([website](https://www.dariocecchini.com/)) · Trattoria Sostanza

### Val d'Isère
5 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | L'Edelweiss | **Not verified.** OpenStreetMap's closest match is something else ("Boucle de l'Edelweiss", service) |

**Verified:** Le Blizzard · Hotel Avancher ([website](https://www.hotel-avancher-valdisere.com/)) · Le Yule · La Folie Douce · La Fruitière

### Val Thorens
3 verified · 2 to correct · 2 to look at

**Needs correcting**

| | Ours | What we found |
|---|---|---|
| Eat | La Folie Douce | Found nearby but not in Val Thorens: Route du Col de la Loze, Belvedere, Les Allues |
| Eat | Le Bouchon | Found nearby but not in Val Thorens: Galerie Everest, Plagne Centre, Mâcot-la-Plagne |

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Ski-in Chalet Cîmes | **Not verified.** Not found in OpenStreetMap |
| Eat | Les Chalets du Thorens | **Not verified.** Not found in OpenStreetMap |

**Verified:** Altapura ([website](https://www.altapura.fr/)) · Fitz Roy ([website](https://www.beaumier.com/fr/proprietes/hotel-le-fitz-roy/)) · Koh-I Nor

### Venice
6 verified · 0 to correct · 0 to look at

**Verified:** Aman Venice · Ca' Maria Adele · Hotel Danieli ([website](https://www.fourseasons.com/venice/)) · Cantina Do Spade ([website](https://cantinadospade.com/)) · Harry's Bar ([website](http://www.harrysbarvenezia.com/)) · Trattoria Al Gatto Nero ([website](https://www.gattonero.com/))

### Verbier
7 verified · 0 to correct · 0 to look at

**Verified:** Cordée des Alpes ([website](https://www.kvhotels.com/fr/hotels-verbier/hotel-cordee-des-alpes.html)) · Chalet d'Adrien ([website](https://chalet-adrien.com/)) · W Verbier ([website](https://www.wverbier.com)) · Hotel Farinet · Cabane Mont Fort ([website](https://cabanemontfort.com)) · La Marlenaz ([website](https://www.marlenaz.ch/)) · Le Rouge

### Victoria Falls
4 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Stanley's Terrace | **Not verified.** Not found in OpenStreetMap |

**Verified:** The Victoria Falls Hotel · Matetsi Victoria Falls ([website](https://matetsivictoriafalls.com/)) · Tongabezi · The Lookout Café

### Warwick Castle
2 verified · 0 to correct · 5 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | The Lord Leycester Hotel | **Not verified.** Not found in OpenStreetMap |
| Stay | Warwick Castle Knight's Village | **Not verified.** Not found in OpenStreetMap |
| Stay | Warwick Castle Glamping | **Not verified.** Not found in OpenStreetMap |
| Eat | Tailors | **Not verified.** OpenStreetMap's closest match is something else ("Tailors", residential) |
| Eat | The castle feast | **Not verified.** Not found in OpenStreetMap |

**Verified:** The Tudor House Inn ([website](http://www.thetudorhousewarwick.co.uk/)) · Thomas Oken Tea Rooms ([website](https://thomasokentearooms.co.uk/))

### York
6 verified · 0 to correct · 1 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Bettys | **Not verified.** Not found in OpenStreetMap |

**Verified:** The Grays Court ([website](https://www.grayscourtyork.com/)) · The Grand, York ([website](https://www.thegrandyork.co.uk/)) · Middlethorpe Hall · No.1 York · Brew & Brownie ([website](https://brewandbrownie.uk/cafe)) · The Star Inn the City ([website](https://www.starinnthecity.co.uk/))

### Zakynthos
2 verified · 0 to correct · 3 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Porto Zante Villas | **Not verified.** Not found in OpenStreetMap |
| Stay | Lesante Blu | **Not verified.** Not found in OpenStreetMap |
| Eat | Taverna Porto Limnionas | **Not verified.** Not found in OpenStreetMap |

**Verified:** Olea All Suite Hotel · Prosilio ([website](https://www.prosiliozakynthos.gr/))

### Zanzibar
6 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Eat | Emerson Spice Rooftop | **Not verified.** Not found in OpenStreetMap |
| Eat | Forodhani Gardens | **Not verified.** Not found in OpenStreetMap |

**Verified:** Matemwe Lodge · Zuri Zanzibar · Kholle House ([website](https://khollehouse.com/)) · Emerson Spice ([website](https://www.emersonspice.com/)) · Lukmaan · The Rock ([website](https://therockrestaurantzanzibar.com))

### Zermatt
4 verified · 0 to correct · 2 to look at

**Looks fake, closed or couldn't verify**

| | Ours | Why |
|---|---|---|
| Stay | Chalet Matterhorn View | **Not verified.** Not found in OpenStreetMap |
| Stay | Cervo Mountain Resort | **Not verified.** Not found in OpenStreetMap |

**Verified:** The Omnia ([website](https://www.the-omnia.com)) · Chez Vrony · Findlerhof · Café du Pont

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
