const { getDb, hashPassword } = require('./db');

const SEED_PACKAGES = [
  {
    slug: 'amalfi-tuscany-la-dolce-vita',
    title: 'Amalfi Coast & Tuscan Vineyards Escape',
    destination: 'Rome, Tuscany & Positano, Italy',
    region: 'Europe',
    category: 'Cultural & Heritage',
    duration_days: 9,
    price_usd: 3250,
    rating: 4.9,
    reviews_count: 142,
    badge: 'Best Seller',
    hero_image: '/images/amalfi-coast.jpg',
    gallery_images: [
      '/images/amalfi-coast.jpg',
      'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?auto=format&fit=crop&w=1200&q=80'
    ],
    summary: 'Trace ancient cobblestones in Rome, savor Chianti sunsets among cypress-lined hills in Siena, and cruise past pastel cliffside villages along the Amalfi Coast.',
    highlights: [
      'After-hours guided entry to the Vatican Museums & Sistine Chapel',
      'Private farm-to-table cooking class & wine tasting in Chianti Classico',
      'Full-day wooden gozzo boat charter around Capri & the Blue Grotto',
      'Boutique 4-star and 5-star historic palazzos with breakfast daily'
    ],
    inclusions: [
      '8 nights boutique hotel accommodation',
      'Daily artisanal breakfast & 4 curated multi-course dinners',
      'High-speed Frecciarossa rail & private Mercedes-Benz transfers',
      'Skip-the-line heritage tickets & local English-speaking hosts'
    ],
    exclusions: [
      'International airfare to Rome / from Naples',
      'Travel insurance & personal city tourist taxes (~€4/night)',
      'Optional helicopter transfer & personal gratuities'
    ],
    itinerary: [
      { day: 1, title: 'Arrival in the Eternal City', description: 'Private airport meet-and-greet and transfer to your Trastevere boutique palazzo. Sunset aperitivo overlooking Piazza Navona followed by a welcome Roman trattoria dinner.', meals: 'Dinner', stay: 'Palazzo Ripetta, Rome' },
      { day: 2, title: 'Colosseum, Forum & Hidden Vatican', description: 'Morning guided walk through the Colosseum arena floor and Roman Forum. Late afternoon VIP after-hours entrance to the Vatican Museums and Sistine Chapel without crowds.', meals: 'Breakfast', stay: 'Palazzo Ripetta, Rome' },
      { day: 3, title: 'Val d’Orcia & Tuscan Hills', description: 'Depart north into rolling Tuscan countryside. Stop in Montepulciano for cellar tastings before checking into a restored 16th-century stone estate outside Siena.', meals: 'Breakfast, Wine Tasting', stay: 'Borgo Scopeto Relais, Tuscany' },
      { day: 4, title: 'Florence Renaissance & Artisan Markets', description: 'Day excursion to Florence featuring the Uffizi Gallery, Ponte Vecchio, and leather-gilding studios in Oltrarno. Evening at leisure under the Tuscan stars.', meals: 'Breakfast', stay: 'Borgo Scopeto Relais, Tuscany' },
      { day: 5, title: 'Chianti Cooking Workshop', description: 'Harvest seasonal herbs with a local nonna and master handmade pici pasta and tiramisu, paired with estate Reserve Brunello.', meals: 'Breakfast, Lunch', stay: 'Borgo Scopeto Relais, Tuscany' },
      { day: 6, title: 'High-Speed South to Positano', description: 'Board the high-speed train to Naples, then wind down the dramatic coastal cliffs to Positano. Check into cliffside suites overlooking the Tyrrhenian Sea.', meals: 'Breakfast, Dinner', stay: 'Hotel Villa Franca, Positano' },
      { day: 7, title: 'Private Boat Charter to Capri', description: 'Sail past the Faraglioni sea stacks aboard a classic wooden Sorrento gozzo. Swim in emerald coves and explore Anacapri by open-top taxi.', meals: 'Breakfast, Lunch', stay: 'Hotel Villa Franca, Positano' },
      { day: 8, title: 'Ravello Gardens & Farewell Sunset', description: 'Visit Villa Cimbrone’s Terrace of Infinity in Ravello and wander lemon groves before a candlelit farewell dinner above Positano Bay.', meals: 'Breakfast, Dinner', stay: 'Hotel Villa Franca, Positano' },
      { day: 9, title: 'Arrivederci Italia', description: 'Morning espresso on your sea-view terrace before private transfer to Naples Airport or train station for your onward flight.', meals: 'Breakfast', stay: 'Departure' }
    ],
    featured: 1,
    active: 1
  },
  {
    slug: 'kyoto-tokyo-golden-seasons',
    title: 'Kyoto Zen Trails & Tokyo Neon Odyssey',
    destination: 'Tokyo, Hakone & Kyoto, Japan',
    region: 'Asia',
    category: 'Cultural & Heritage',
    duration_days: 10,
    price_usd: 3680,
    rating: 4.95,
    reviews_count: 118,
    badge: 'Guest Favorite',
    hero_image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1400&q=80',
    gallery_images: [
      'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=1200&q=80'
    ],
    summary: 'Balance serene bamboo groves, tatami ryokan hot springs, and private tea ceremonies in Kyoto with Tokyo’s culinary alleyways and Mount Fuji vistas.',
    highlights: [
      'Private matcha tea ceremony in a historic Gion machiya townhouse',
      'One night in an authentic Hakone onsen ryokan with kaiseki feast',
      'Shinkansen bullet train First-Class Green Car passes included',
      'Tsukiji outer market street-food tour & Shibuya twilight walk'
    ],
    inclusions: [
      '9 nights across luxury city hotels & traditional Hakone ryokan',
      '7-day JR Green Car Shinkansen & luggage forwarding service',
      'Daily breakfast, 2 kaiseki dinners & Tsukiji tasting tour',
      'Pocket Wi-Fi, Suica transit cards & bilingual cultural guide'
    ],
    exclusions: [
      'International flights into Haneda/Narita and out of Kansai',
      'Optional sumo tournament tickets & personal shopping',
      'Travel medical insurance'
    ],
    itinerary: [
      { day: 1, title: 'Touchdown in Tokyo', description: 'Airport greeting with luggage forwarding setup and transfer to Ginza. Evening orientation stroll and welcome yakitori dinner.', meals: 'Dinner', stay: 'The Gate Hotel Tokyo' },
      { day: 2, title: 'Old Edo & Futuristic Shibuya', description: 'Dawn visit to Senso-ji Temple in Asakusa, tea tasting in Yanaka, and twilight views from Shibuya Sky.', meals: 'Breakfast', stay: 'The Gate Hotel Tokyo' },
      { day: 3, title: 'Tsukiji Market & Meiji Shrine', description: 'Sample uni, tamagoyaki, and artisanal sushi with a local chef at Tsukiji, then unwind under towering cedars at Meiji Jingu.', meals: 'Breakfast, Tasting Lunch', stay: 'The Gate Hotel Tokyo' },
      { day: 4, title: 'Mount Fuji & Hakone Onsen Ryokan', description: 'Ride the Romancecar to Hakone, cruise Lake Ashi beneath Mt. Fuji, and soak in mineral-rich volcanic hot springs before a 10-course kaiseki dinner.', meals: 'Breakfast, Kaiseki Dinner', stay: 'Gora Kadan Ryokan, Hakone' },
      { day: 5, title: 'Bullet Train to Kyoto', description: 'Glide west aboard the Shinkansen at 285 km/h to Kyoto. Afternoon lantern walk through Pontocho Alley along the Kamo River.', meals: 'Breakfast', stay: 'Ace Hotel Kyoto' },
      { day: 6, title: 'Arashiyama Bamboo & Golden Pavilion', description: 'Early morning walk through Arashiyama Bamboo Grove before crowds arrive, Tenryu-ji Zen gardens, and shimmering Kinkaku-ji.', meals: 'Breakfast', stay: 'Ace Hotel Kyoto' },
      { day: 7, title: 'Fushimi Inari & Gion Tea Master', description: 'Hike quiet mountain trails behind Fushimi Inari’s vermilion torii gates, followed by a private tea ceremony in historic Gion.', meals: 'Breakfast, Tea Sweets', stay: 'Ace Hotel Kyoto' },
      { day: 8, title: 'Nara Deer Park & Todai-ji', description: 'Morning rail excursion to ancient Nara to meet sacred bowing deer and marvel at the Great Bronze Buddha of Todai-ji.', meals: 'Breakfast', stay: 'Ace Hotel Kyoto' },
      { day: 9, title: 'Osaka Street Kitchens & Farewell', description: 'Evening culinary crawl through Dotonbori and Kuromon Market in Osaka for okonomiyaki and Kobe beef skewers.', meals: 'Breakfast, Dinner', stay: 'Ace Hotel Kyoto' },
      { day: 10, title: 'Sayonara Kansai', description: 'Private Haruka Express transfer to Kansai International Airport for your journey home.', meals: 'Breakfast', stay: 'Departure' }
    ],
    featured: 1,
    active: 1
  },
  {
    slug: 'swiss-alps-glacier-express',
    title: 'Swiss Alps & Glacier Express Panorama',
    destination: 'Zurich, Lucerne, Zermatt & St. Moritz, Switzerland',
    region: 'Europe',
    category: 'Luxury Rail & Cruise',
    duration_days: 7,
    price_usd: 3950,
    rating: 4.9,
    reviews_count: 87,
    badge: 'Scenic Rail',
    hero_image: '/images/swiss-alps.jpg',
    gallery_images: [
      '/images/swiss-alps.jpg',
      'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1527668752968-14dc70a27c95?auto=format&fit=crop&w=1200&q=80'
    ],
    summary: 'Traverse 291 bridges and crystalline glacial valleys aboard panoramic Swiss trains with Matterhorn sunrise views and lakeside mountain chalets.',
    highlights: [
      'First-Class Excellence seat reservation on the Glacier Express',
      'Gornergrat cogwheel railway up to 3,089m facing the Matterhorn',
      'Steam paddlewheel cruise across turquoise Lake Lucerne',
      'Artisan Swiss chocolate & Gruyère alpine fondue evening'
    ],
    inclusions: [
      '6 nights in alpine luxury chalets and lakeside hotels',
      'Swiss Travel Pass (First Class) & all mountain railway tickets',
      'Daily buffet breakfast & 3 alpine gourmet dinners',
      'Private guided old town walks in Lucerne and Zurich'
    ],
    exclusions: [
      'Flights to/from Zurich Airport',
      'Optional paragliding in Interlaken/Zermatt',
      'Personal expenses & beverages'
    ],
    itinerary: [
      { day: 1, title: 'Zurich Lakeside Arrival', description: 'Direct rail transfer from Zurich Airport to Lucerne. Stroll across Chapel Bridge and enjoy lakeside dining.', meals: 'Dinner', stay: 'Hotel Schweizerhof Luzern' },
      { day: 2, title: 'Mount Pilatus Golden Round Trip', description: 'Cruise Lake Lucerne by historic steamer, ascend the world’s steepest cogwheel railway to Mt. Pilatus, and descend by aerial cableway.', meals: 'Breakfast', stay: 'Hotel Schweizerhof Luzern' },
      { day: 3, title: 'Through the Alps to Zermatt', description: 'Travel through dramatic alpine passes into car-free Zermatt, nestled directly beneath the iconic pyramid peak of the Matterhorn.', meals: 'Breakfast, Fondue Dinner', stay: 'Mont Cervin Palace, Zermatt' },
      { day: 4, title: 'Gornergrat & Riffelsee Reflections', description: 'Board the Gornergrat Railway at sunrise for sweeping views of 29 four-thousand-meter peaks and glacier lakes.', meals: 'Breakfast', stay: 'Mont Cervin Palace, Zermatt' },
      { day: 5, title: 'The Glacier Express to St. Moritz', description: 'Eight unforgettable hours inside floor-to-ceiling panoramic carriages crossing Landwasser Viaduct and Oberalp Pass with a freshly prepared 3-course onboard lunch.', meals: 'Breakfast, Onboard Lunch', stay: 'Suvretta House, St. Moritz' },
      { day: 6, title: 'Engadin Valley & Bernina Foothills', description: 'Leisurely morning walk around Lake St. Moritz, horse-drawn carriage ride through Val Fex, and farewell alpine tasting menu.', meals: 'Breakfast, Dinner', stay: 'Suvretta House, St. Moritz' },
      { day: 7, title: 'Return to Zurich', description: 'Scenic rail connection back to Zurich Airport for your departure.', meals: 'Breakfast', stay: 'Departure' }
    ],
    featured: 1,
    active: 1
  },
  {
    slug: 'bali-ubud-komodo-sanctuary',
    title: 'Bali Jungle Sanctuary & Nusa Islands Retreat',
    destination: 'Ubud, Munduk & Uluwatu, Indonesia',
    region: 'Asia',
    category: 'Beach & Island',
    duration_days: 8,
    price_usd: 1980,
    rating: 4.85,
    reviews_count: 205,
    badge: 'Great Value',
    hero_image: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1400&q=80',
    gallery_images: [
      'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1555400038-63f5ba517a47?auto=format&fit=crop&w=1200&q=80'
    ],
    summary: 'Wake above emerald rice terraces in Ubud, snorkel alongside manta rays off Nusa Penida, and unwind in clifftop infinity villas in Uluwatu.',
    highlights: [
      'Private pool villa nestled above Ubud’s Ayung River valley',
      'Sunrise trek up Mount Batur followed by natural hot springs',
      'Fast boat & private snorkel tour around Nusa Penida & Kelingking',
      'Traditional Balinese massage & sunset Kecak dance at Uluwatu Temple'
    ],
    inclusions: [
      '7 nights in curated boutique jungle & clifftop resorts',
      'Private air-conditioned SUV & English-speaking driver-guide',
      'Daily tropical breakfast, floating brunch & seafood Jimbaran dinner',
      'All temple entrance fees, spa session & island boat tickets'
    ],
    exclusions: [
      'International flights to Denpasar (DPS) & visa-on-arrival (~$35)',
      'Personal water sports & alcoholic beverages',
      'Travel insurance'
    ],
    itinerary: [
      { day: 1, title: 'Welcome to the Island of Gods', description: 'VIP airport arrival and private transfer north into lush Ubud. Evening Balinese welcome dinner beside lotus ponds.', meals: 'Dinner', stay: 'Maya Ubud Resort & Spa' },
      { day: 2, title: 'Tegalalang Terraces & Tirta Empul', description: 'Morning walk along Tegalalang’s palm-fringed rice paddies, artisan coffee plantation tasting, and water purification ritual at Tirta Empul.', meals: 'Breakfast, Lunch', stay: 'Maya Ubud Resort & Spa' },
      { day: 3, title: 'Mount Batur Sunrise & Thermal Springs', description: 'Pre-dawn guided ascent of Mount Batur volcano for breakfast cooked by geothermal steam overlooking Lake Batur, then restorative spa afternoon.', meals: 'Breakfast', stay: 'Maya Ubud Resort & Spa' },
      { day: 4, title: 'Munduk Waterfalls & Twin Lakes', description: 'Journey into Bali’s misty highlands to swim beneath Sekumpul Waterfall and visit Ulun Danu Beratan floating temple.', meals: 'Breakfast, Lunch', stay: 'Munduk Moding Plantation' },
      { day: 5, title: 'South to Uluwatu Cliffs', description: 'Check into your ocean-view suite on the Bukit Peninsula. Afternoon lounging at Padang Padang Beach.', meals: 'Breakfast', stay: 'Alila Villas Uluwatu' },
      { day: 6, title: 'Nusa Penida Manta Ray Excursion', description: 'Cross the Badung Strait to snorkel Manta Bay and Crystal Bay, followed by cliffside photo stops at Broken Beach and Angel’s Billabong.', meals: 'Breakfast, Lunch', stay: 'Alila Villas Uluwatu' },
      { day: 7, title: 'Uluwatu Temple & Jimbaran Sunset Feast', description: 'Free morning by the infinity pool before witnessing the hypnotic Kecak fire dance at sunset and a candlelit seafood grill on Jimbaran Bay.', meals: 'Breakfast, Dinner', stay: 'Alila Villas Uluwatu' },
      { day: 8, title: 'Departure from Denpasar', description: 'Leisurely floating breakfast before private transfer to Ngurah Rai International Airport.', meals: 'Breakfast', stay: 'Departure' }
    ],
    featured: 1,
    active: 1
  },
  {
    slug: 'patagonia-andes-expedition',
    title: 'Patagonia Granite Peaks & Glacier Trek',
    destination: 'El Calafate, El Chaltén & Torres del Paine',
    region: 'Americas',
    category: 'Alpine & Adventure',
    duration_days: 9,
    price_usd: 4190,
    rating: 4.92,
    reviews_count: 64,
    badge: 'Expedition',
    hero_image: '/images/patagonia-peaks.jpg',
    gallery_images: [
      '/images/patagonia-peaks.jpg',
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=1200&q=80'
    ],
    summary: 'Cross the windswept southern edge of the world from Argentina’s Perito Moreno ice wall to Chile’s iconic granite towers in Torres del Paine.',
    highlights: [
      'Guided mini-trekking with crampons atop Perito Moreno Glacier',
      'Day hikes beneath Mount Fitz Roy and Laguna de los Tres',
      'Luxury eco-dome & estancia stays inside Torres del Paine',
      'Wildlife spotting for guanacos, Andean condors & wild pumas'
    ],
    inclusions: [
      '8 nights in boutique estancias & eco-lodges',
      'Cross-border overland transport & park conservation passes',
      'All breakfasts, trail box lunches & Patagonian lamb asado dinner',
      'Certified bilingual mountain guides & crampon equipment'
    ],
    exclusions: [
      'Domestic flights to El Calafate / from Punta Arenas',
      'Personal cold-weather trekking apparel',
      'Travel evacuation insurance (required)'
    ],
    itinerary: [
      { day: 1, title: 'Arrival on the Patagonian Steppe', description: 'Touch down in El Calafate and settle into a lakeside estancia along Lago Argentino.', meals: 'Dinner', stay: 'Eolo Patagonia Spirit' },
      { day: 2, title: 'Perito Moreno Glacier Ice Trek', description: 'Sail across Brazo Rico, strap on crampons, and hike across cobalt crevasses and glacial lagoons with certified ice guides.', meals: 'Breakfast, Lunch', stay: 'Eolo Patagonia Spirit' },
      { day: 3, title: 'Journey to El Chaltén', description: 'Drive Ruta 40 toward the granite spires of El Chaltén, Argentina’s trekking capital.', meals: 'Breakfast, Dinner', stay: 'Los Cerros del Chaltén' },
      { day: 4, title: 'Laguna de los Tres & Fitz Roy', description: 'Tackle the classic trail through lenga forests to the turquoise glacial tarn right beneath Mount Fitz Roy’s sheer wall.', meals: 'Breakfast, Box Lunch', stay: 'Los Cerros del Chaltén' },
      { day: 5, title: 'Laguna Torre & Return South', description: 'Morning hike along the Fitz Roy river valley to iceberg-dotted Laguna Torre before returning to El Calafate.', meals: 'Breakfast, Box Lunch', stay: 'Design Suites Calafate' },
      { day: 6, title: 'Border Crossing to Torres del Paine', description: 'Cross the southern steppe into Chile’s crown jewel national park, spotting rheas and guanacos en route.', meals: 'Breakfast, Dinner', stay: 'EcoCamp Patagonia' },
      { day: 7, title: 'Base of the Towers Trek', description: 'Full-day guided hike up the Ascencio Valley to stand face-to-face with the three towering granite monoliths.', meals: 'Breakfast, Box Lunch, Dinner', stay: 'EcoCamp Patagonia' },
      { day: 8, title: 'Grey Glacier Navigation', description: 'Cruise turquoise Lago Grey toward the calving face of Grey Glacier and celebrate with a farewell Patagonian feast.', meals: 'Breakfast, Dinner', stay: 'EcoCamp Patagonia' },
      { day: 9, title: 'Transfer to Punta Arenas', description: 'Morning drive across Magallanes to Punta Arenas Airport for onward connections.', meals: 'Breakfast', stay: 'Departure' }
    ],
    featured: 0,
    active: 1
  },
  {
    slug: 'morocco-marrakech-sahara-dunes',
    title: 'Marrakech Riads & Sahara Starlit Camp',
    destination: 'Marrakech, Atlas Mountains & Merzouga, Morocco',
    region: 'Africa & Middle East',
    category: 'Family Holiday',
    duration_days: 7,
    price_usd: 2290,
    rating: 4.88,
    reviews_count: 93,
    badge: 'Cultural Gem',
    hero_image: '/images/sahara-dunes.jpg',
    gallery_images: [
      '/images/sahara-dunes.jpg',
      'https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1548018560-c7196548e84d?auto=format&fit=crop&w=1200&q=80'
    ],
    summary: 'Wander spice-scented souks from courtyard riads, cross the High Atlas kasbahs, and sleep beneath Milky Way skies in luxury Erg Chebbi desert tents.',
    highlights: [
      'Stay in a restored courtyard riad inside Marrakech’s historic medina',
      'Sunset camel trek & luxury desert glamping in Erg Chebbi',
      'Guided tour of UNESCO Ait Benhaddou & Todra Gorge canyons',
      'Private Moroccan tagine workshop & traditional hammam spa'
    ],
    inclusions: [
      '6 nights in boutique riads, kasbah lodges & luxury Sahara camp',
      'Private 4x4 Prado SUV with dedicated driver throughout',
      'Daily breakfast & 5 dinners including Berber campfire feast',
      'Local guides in Marrakech, Ait Benhaddou & Sahara desert'
    ],
    exclusions: [
      'International airfare into/out of Marrakech (RAK)',
      'Lunches & personal souk purchases',
      'Optional sunrise hot-air balloon flight'
    ],
    itinerary: [
      { day: 1, title: 'Marrakech Courtyard Welcome', description: 'Transfer into the medina to your tranquil cedarwood riad. Sip mint tea on the rooftop overlooking the Koutoubia Mosque.', meals: 'Dinner', stay: 'Riad El Fenn, Marrakech' },
      { day: 2, title: 'Palaces, Gardens & Medina Souks', description: 'Explore Yves Saint Laurent’s cobalt Jardin Majorelle, Bahia Palace, and vibrant lantern and leather souks with a private historian.', meals: 'Breakfast', stay: 'Riad El Fenn, Marrakech' },
      { day: 3, title: 'High Atlas & Ait Benhaddou', description: 'Climb the winding Tizi n’Tichka Pass across the High Atlas Mountains to explore the earthen towers of Ait Benhaddou.', meals: 'Breakfast, Dinner', stay: 'Ksar Ighnda, Ouarzazate' },
      { day: 4, title: 'Todra Gorge & Into the Sahara', description: 'Walk beneath 300m limestone canyon walls in Todra Gorge, then mount camels at golden hour into the towering red dunes of Erg Chebbi.', meals: 'Breakfast, Dinner', stay: 'Merzouga Luxury Desert Camp' },
      { day: 5, title: 'Dune Sunrise & Dades Valley', description: 'Watch dawn paint the dunes gold before traveling west through the Valley of Roses to Dades Gorge.', meals: 'Breakfast, Dinner', stay: 'Xaluca Dades' },
      { day: 6, title: 'Return to Marrakech & Hammam Spa', description: 'Cross the mountains back to Marrakech for an afternoon traditional black-soap hammam and farewell courtyard feast.', meals: 'Breakfast, Dinner', stay: 'Riad El Fenn, Marrakech' },
      { day: 7, title: 'Farewell Morocco', description: 'Leisurely morning courtyard breakfast and private transfer to Marrakech Menara Airport.', meals: 'Breakfast', stay: 'Departure' }
    ],
    featured: 0,
    active: 1
  },
  {
    slug: 'queenstown-milford-fiordland',
    title: 'New Zealand Fiordland & Alpine Lakes',
    destination: 'Queenstown, Wanaka & Milford Sound, New Zealand',
    region: 'Oceania',
    category: 'Alpine & Adventure',
    duration_days: 7,
    price_usd: 3420,
    rating: 4.91,
    reviews_count: 54,
    badge: 'New Season',
    hero_image: 'https://images.unsplash.com/photo-1469521669194-babb45599def?auto=format&fit=crop&w=1400&q=80',
    gallery_images: [
      'https://images.unsplash.com/photo-1469521669194-babb45599def?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1507699622108-4be3abd695ad?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1589802829985-817e51171b92?auto=format&fit=crop&w=1200&q=80'
    ],
    summary: 'Cruise sheer waterfall walls in Milford Sound, taste Central Otago pinot noir among snow-dusted peaks, and stargaze beneath Aoraki skies.',
    highlights: [
      'Boutique overnight or scenic nature cruise through Milford Sound',
      'Central Otago vineyard & Arrowtown gold-rush heritage tour',
      'Scenic helicopter landing on a Southern Alps snowfield (included!)',
      'Lake Wanaka guided kayak & Mount Iron panoramic walk'
    ],
    inclusions: [
      '6 nights in lakeside boutique lodges',
      'Scenic glacier helicopter flight & Milford Sound cruise',
      'Private luxury minivan transfers & local naturalist guide',
      'Daily breakfast & 3 farm-to-table dinners'
    ],
    exclusions: [
      'Flights into/out of Queenstown (ZQN)',
      'Optional skydiving, jet boating, or bungee jumping',
      'Travel insurance'
    ],
    itinerary: [
      { day: 1, title: 'Queenstown Lakeside Arrival', description: 'Private transfer along Lake Wakatipu to your alpine lodge, followed by Skyline Gondola sunset views and dinner.', meals: 'Dinner', stay: 'Matakauri Lodge, Queenstown' },
      { day: 2, title: 'Milford Sound Cruise & Rainforests', description: 'Journey through Fiordland National Park and Mirror Lakes to sail past Mitre Peak and thundering Stirling Falls.', meals: 'Breakfast, Picnic Lunch', stay: 'Matakauri Lodge, Queenstown' },
      { day: 3, title: 'Glacier Helicopter Landing & Wine Valley', description: 'Morning helicopter ascent onto an alpine glacier, followed by afternoon cellar tastings in Gibbston Valley.', meals: 'Breakfast, Wine Tasting', stay: 'Matakauri Lodge, Queenstown' },
      { day: 4, title: 'Crown Range Pass to Wanaka', description: 'Cross New Zealand’s highest main road via historic Cardrona Hotel into tranquil Lake Wanaka.', meals: 'Breakfast, Dinner', stay: 'Edgewater Wanaka' },
      { day: 5, title: 'Wanaka Kayaking & Mou Waho Island', description: 'Paddle crystal waters to a predator-free island sanctuary and hike to a hidden mountain-top lake.', meals: 'Breakfast, Lunch', stay: 'Edgewater Wanaka' },
      { day: 6, title: 'Arrowtown & Farewell Gondola Feast', description: 'Stroll autumn-tinted Arrowtown lanes and celebrate your South Island journey with a lakeside farewell tasting dinner.', meals: 'Breakfast, Dinner', stay: 'Matakauri Lodge, Queenstown' },
      { day: 7, title: 'Ka Kite Ano', description: 'Relaxed lakeside breakfast and private transfer to Queenstown Airport.', meals: 'Breakfast', stay: 'Departure' }
    ],
    featured: 0,
    active: 1
  }
];

const SEED_TESTIMONIALS = [
  {
    author_name: 'Elena & Marcus Vance',
    author_location: 'San Francisco, USA',
    package_title: 'Amalfi Coast & Tuscan Vineyards Escape',
    rating: 5,
    quote: 'Every single transfer, private boat captain, and Chianti vineyard host felt hand-picked for us. Watching sunset over Positano from our terrace was unforgettable.',
    travel_month: 'September 2026',
    avatar_initials: 'EV',
    approved: 1
  },
  {
    author_name: 'Rohan Mehta',
    author_location: 'Mumbai, India',
    package_title: 'Swiss Alps & Glacier Express Panorama',
    rating: 5,
    quote: 'Rupesh Dummy Website handled every Swiss rail connection effortlessly. Stepping out at Gornergrat facing the Matterhorn with zero logistics stress made this our best family holiday.',
    travel_month: 'August 2026',
    avatar_initials: 'RM',
    approved: 1
  },
  {
    author_name: 'Claire Beaumont',
    author_location: 'London, UK',
    package_title: 'Kyoto Zen Trails & Tokyo Neon Odyssey',
    rating: 5,
    quote: 'Having our bags forwarded automatically while we stayed at a Hakone ryokan was pure magic. The Gion tea master session felt deeply respectful and intimate.',
    travel_month: 'October 2026',
    avatar_initials: 'CB',
    approved: 1
  },
  {
    author_name: 'Sophia & Daniel Lin',
    author_location: 'Singapore',
    package_title: 'Bali Jungle Sanctuary & Nusa Islands Retreat',
    rating: 5,
    quote: 'Our driver Wayan knew every hidden waterfall and quiet temple hour. Swimming beside giant manta rays off Nusa Penida was a bucket-list highlight!',
    travel_month: 'July 2026',
    avatar_initials: 'SL',
    approved: 1
  }
];

const SEED_JOURNAL = [
  {
    slug: 'slow-travel-in-amalfi-beyond-crowds',
    title: 'Slow Travel Along the Amalfi Coast: Morning Coves & Hilltop Trails',
    category: 'Destination Guide',
    destination: 'Amalfi Coast, Italy',
    read_time: '5 min read',
    cover_image: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'How timing your ferry departures, walking the Path of the Gods at dawn, and lingering in Ravello transforms Italy’s busiest coastline into a serene sanctuary.',
    content: `The Amalfi Coast rewards travelers who trade hurried bus checklists for unhurried mornings.\n\nStart before 8:00 AM on the Sentiero degli Dei (Path of the Gods) from Bomerano. As mist lifts off the Tyrrhenian Sea, the limestone trail reveals sweeping vistas toward Capri without another tour group in sight.\n\nBy midday, skip coastal road traffic altogether by boarding a traditional wooden gozzo from Positano pier. Drop anchor near Conca dei Marini for a swim in sapphire waters and dock beside family-run beachside trattorias only reachable by sea.\n\nFinally, spend your evenings high above the coast in Ravello. As day-trippers depart, Villa Cimbrone’s terraced gardens glow gold in the twilight—an ideal setting for local sfusato lemon sorbet and a glass of chilled Greco di Tufo.`,
    author_name: 'Camilla Rossi, Europe Curator',
    published_at: '2026-10-14',
    published: 1
  },
  {
    slug: 'packing-for-japan-four-seasons-rail',
    title: 'Mastering Japan by Shinkansen: Packing Light & Ryokan Etiquette',
    category: 'Travel Tips',
    destination: 'Tokyo & Kyoto, Japan',
    read_time: '4 min read',
    cover_image: 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Essential advice on takuhaibin luggage forwarding, tatami room customs, and timing your bullet train seat for panoramic Mount Fuji views.',
    content: `Traveling across Japan by Shinkansen is one of the world’s smoothest journeys—especially when you use Japan’s famed takuhaibin luggage delivery service.\n\nBefore leaving Tokyo for Hakone, leave your main suitcase at hotel reception for next-day delivery directly to Kyoto. Pack only a light overnight tote for your ryokan stay.\n\nWhen riding the Tokaido Shinkansen westbound from Tokyo toward Kyoto, reserve Seat E (window) on the right side of the car. Roughly 45 minutes after departure, clouds permitting, Mount Fuji rises majestically right outside your window.\n\nAt your ryokan, remember to remove shoes at the genkan entryway, wear the cotton yukata robe with the left side folded over the right, and enjoy your mineral onsen soak completely soap-free after washing at the seated shower stations.`,
    author_name: 'Kenji Takahashi, Asia Specialist',
    published_at: '2026-10-29',
    published: 1
  },
  {
    slug: 'patagonia-weather-packing-seasons',
    title: 'Patagonia’s Four Seasons in One Day: When to Go & What to Pack',
    category: 'Adventure Notes',
    destination: 'Torres del Paine & El Chaltén',
    read_time: '6 min read',
    cover_image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'From golden autumn lenga forests in April to long sunlit trails in December, here is how to dress and time your Andean expedition.',
    content: `In Patagonia, wind is the true architect of the landscape—and the key factor in your daily packing list.\n\nPeak summer (December through February) offers up to 17 hours of daylight, making long treks like Laguna de los Tres relaxed and sunlit. Shoulder seasons (October–November and March–April) bring calmer winds, crimson autumn foliage, and dramatic crisp light for photographers.\n\nRely on a three-layer system: a breathable merino wool base layer, a packable fleece or down mid-layer, and a windproof, waterproof hardshell jacket. Skip heavy umbrellas—Patagonian gusts will turn them inside out in seconds—and bring trekking poles to steady your knees on steep granite descents.`,
    author_name: 'Mateo Alvarez, Expedition Lead',
    published_at: '2026-11-08',
    published: 1
  }
];

const SEED_GALLERY = [
  {
    title: 'Positano Cliffside Dusk',
    location: 'Amalfi Coast, Italy',
    category: 'Coastal',
    image_url: '/images/amalfi-coast.jpg',
    caption: 'Pastel villas cascading toward the Tyrrhenian harbor at twilight.',
    sort_order: 1
  },
  {
    title: 'Kyoto Vermilion Gates',
    location: 'Fushimi Inari, Japan',
    category: 'Culture',
    image_url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=80',
    caption: 'Early morning quiet along Kyoto’s historic shrine trails.',
    sort_order: 2
  },
  {
    title: 'Zermatt Alpine Dawn',
    location: 'Swiss Alps, Switzerland',
    category: 'Mountains',
    image_url: '/images/swiss-alps.jpg',
    caption: 'First-class rail horizons overlooking snow-draped peaks.',
    sort_order: 3
  },
  {
    title: 'Ubud Emerald Terraces',
    location: 'Bali, Indonesia',
    category: 'Stays',
    image_url: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1000&q=80',
    caption: 'Morning mist drifting through tropical palms and rice paddies.',
    sort_order: 4
  },
  {
    title: 'Erg Chebbi Golden Dunes',
    location: 'Merzouga, Morocco',
    category: 'Culture',
    image_url: '/images/sahara-dunes.jpg',
    caption: 'Caravan silhouettes crossing warm Saharan sands at sunset.',
    sort_order: 5
  },
  {
    title: 'Fiordland Mirror Waters',
    location: 'Milford Sound, New Zealand',
    category: 'Coastal',
    image_url: 'https://images.unsplash.com/photo-1469521669194-babb45599def?auto=format&fit=crop&w=1000&q=80',
    caption: 'Still alpine reflections beneath dramatic southern peaks.',
    sort_order: 6
  },
  {
    title: 'Granite Spires of the South',
    location: 'Patagonia, Chile',
    category: 'Mountains',
    image_url: '/images/patagonia-peaks.jpg',
    caption: 'Crisp mountain air along the windswept trails of Torres del Paine.',
    sort_order: 7
  },
  {
    title: 'Venetian Canal Morning',
    location: 'Veneto, Italy',
    category: 'Stays',
    image_url: 'https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?auto=format&fit=crop&w=1000&q=80',
    caption: 'Quiet waterways and classic Italian architecture before noon.',
    sort_order: 8
  }
];

function seedDatabase() {
  const db = getDb();

  const existingPackages = db.prepare('SELECT COUNT(*) AS count FROM packages').get().count;
  if (existingPackages === 0) {
    const insertPkg = db.prepare(`
      INSERT INTO packages (
        slug, title, destination, region, category, duration_days, price_usd,
        rating, reviews_count, badge, hero_image, gallery_images, summary,
        highlights, inclusions, exclusions, itinerary, featured, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const pkg of SEED_PACKAGES) {
      insertPkg.run(
        pkg.slug,
        pkg.title,
        pkg.destination,
        pkg.region,
        pkg.category,
        pkg.duration_days,
        pkg.price_usd,
        pkg.rating,
        pkg.reviews_count,
        pkg.badge,
        pkg.hero_image,
        JSON.stringify(pkg.gallery_images),
        pkg.summary,
        JSON.stringify(pkg.highlights),
        JSON.stringify(pkg.inclusions),
        JSON.stringify(pkg.exclusions),
        JSON.stringify(pkg.itinerary),
        pkg.featured,
        pkg.active
      );
    }
  }

  const existingTestimonials = db.prepare('SELECT COUNT(*) AS count FROM testimonials').get().count;
  if (existingTestimonials === 0) {
    const insertT = db.prepare(`
      INSERT INTO testimonials (
        author_name, author_location, package_title, rating, quote,
        travel_month, avatar_initials, approved
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of SEED_TESTIMONIALS) {
      insertT.run(
        item.author_name,
        item.author_location,
        item.package_title,
        item.rating,
        item.quote,
        item.travel_month,
        item.avatar_initials,
        item.approved
      );
    }
  }

  const existingJournal = db.prepare('SELECT COUNT(*) AS count FROM journal_posts').get().count;
  if (existingJournal === 0) {
    const insertJ = db.prepare(`
      INSERT INTO journal_posts (
        slug, title, category, destination, read_time, cover_image,
        excerpt, content, author_name, published_at, published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const post of SEED_JOURNAL) {
      insertJ.run(
        post.slug,
        post.title,
        post.category,
        post.destination,
        post.read_time,
        post.cover_image,
        post.excerpt,
        post.content,
        post.author_name,
        post.published_at,
        post.published
      );
    }
  }

  const existingGallery = db.prepare('SELECT COUNT(*) AS count FROM gallery_items').get().count;
  if (existingGallery === 0) {
    const insertG = db.prepare(`
      INSERT INTO gallery_items (title, location, category, image_url, caption, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const g of SEED_GALLERY) {
      insertG.run(g.title, g.location, g.category, g.image_url, g.caption, g.sort_order);
    }
  }

  const existingAdmins = db.prepare('SELECT COUNT(*) AS count FROM admin_users').get().count;
  if (existingAdmins === 0) {
    const defaultPassword = process.env.ADMIN_SEED_PASSWORD || 'Promenade2026!';
    db.prepare(`
      INSERT INTO admin_users (email, name, role, password_hash)
      VALUES (?, ?, ?, ?)
    `).run(
      'admin@promenadetales.com',
      'Aria Sterling',
      'Agency Director',
      hashPassword(defaultPassword)
    );
  }

  const existingBookings = db.prepare('SELECT COUNT(*) AS count FROM bookings').get().count;
  if (existingBookings === 0) {
    const pkg1 = db.prepare('SELECT id, title, price_usd FROM packages WHERE slug = ?').get('amalfi-tuscany-la-dolce-vita');
    const pkg2 = db.prepare('SELECT id, title, price_usd FROM packages WHERE slug = ?').get('kyoto-tokyo-golden-seasons');
    const insertB = db.prepare(`
      INSERT INTO bookings (
        reference_code, package_id, package_title, customer_name, customer_email,
        customer_phone, travel_date, travelers_count, room_preference, budget_tier,
        special_requests, estimated_total_usd, status, admin_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertB.run(
      'PT-482910',
      pkg1 ? pkg1.id : null,
      pkg1 ? pkg1.title : 'Amalfi Coast & Tuscan Vineyards Escape',
      'Nadia Kapoor',
      'nadia.kapoor@example.com',
      '+1 (415) 555-0192',
      '2027-05-14',
      2,
      'Sea-View Suite',
      'Signature Luxury',
      'Celebrating our 5th anniversary; vegetarian dining options preferred in Tuscany.',
      (pkg1 ? pkg1.price_usd : 3250) * 2,
      'Confirmed',
      'Anniversary dessert arranged at Villa Franca; private Capri skipper confirmed.'
    );

    insertB.run(
      'PT-719304',
      pkg2 ? pkg2.id : null,
      pkg2 ? pkg2.title : 'Kyoto Zen Trails & Tokyo Neon Odyssey',
      'Oliver Bennett',
      'oliver.b@example.com',
      '+44 7700 900412',
      '2027-04-03',
      4,
      'Connecting Deluxe Rooms',
      'Curated Comfort',
      'Hopeful to catch cherry blossoms around Kyoto; traveling with two teenagers.',
      (pkg2 ? pkg2.price_usd : 3680) * 4,
      'Pending',
      'Check Green Car availability for 4 consecutive seats.'
    );

    insertB.run(
      'PT-903155',
      null,
      'Custom Multi-Country Honeymoon Inquiry',
      'Maya & Liam Chen',
      'maya.chen@example.com',
      '+65 8123 4567',
      '2027-06-20',
      2,
      'Honeymoon Private Pool Villa',
      'Bespoke Ultra-Luxury',
      'Looking to combine 5 days in Santorini with 5 days in Ubud or Maldives.',
      9500,
      'In Review',
      'Drafting custom 10-night Greece + Bali split itinerary.'
    );
  }
}

if (require.main === module) {
  seedDatabase();
  console.log('Rupesh Dummy Website database seeded successfully.');
}

module.exports = { seedDatabase };
