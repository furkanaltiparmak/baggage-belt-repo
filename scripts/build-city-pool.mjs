// Builds the order in which the panel names new cities (server/railway/citypool.js) and a readable
// copy (docs/oyun/durak-havuzu.md):
//   node scripts/build-city-pool.mjs
//
// The pool is every city the game has a postcard for: the 40 drawn by hand (names from the game's
// languages) and the base names in src/ui/postcard/specs.ts ("İstanbul 2" style second cards are
// left out). Each has a country and a fame score (0–100, our own estimate, below). The order:
// the most famous city still free comes next, but never a third city in a row from one country.
// The cities already in the plan (İstanbul … Kapadokya) stay where they are; the panel skips any
// name the plan already uses.
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
// The game's 16 languages, in the order "|"-joined names use (src PANEL_LANGS, server/railway/editor.js LANGS).
const LANGS = ['tr', 'en', 'de', 'es', 'fr', 'it', 'pt', 'ru', 'ja', 'ko', 'zh', 'id', 'pl', 'nl', 'zh-Hant', 'ar'];
/** Already in the plan, in this order: they come first and are not moved. */
const FIXED = ['İstanbul', 'Paris', 'Tokyo', 'New York', 'Rio', 'Ankara', 'Kapadokya'];
/** At most this many cities in a row from one country. */
const MAX_RUN = 2;

// Turkish name → [country (ISO), fame 0–100].
const META = {
  // the 40 drawn by hand
  'İstanbul': ['TR', 98], 'Paris': ['FR', 100], 'Tokyo': ['JP', 97], 'New York': ['US', 99], 'Rio': ['BR', 90],
  'Kahire': ['EG', 88], 'Sidney': ['AU', 90], 'Reykjavik': ['IS', 72], 'Dubai': ['AE', 93], 'Roma': ['IT', 96],
  'Seul': ['KR', 85], 'Lima': ['PE', 68], 'Londra': ['GB', 99], 'Berlin': ['DE', 88], 'Madrid': ['ES', 86],
  'Amsterdam': ['NL', 88], 'Bangkok': ['TH', 88], 'Singapur': ['SG', 87], 'Mumbai': ['IN', 80], 'Pekin': ['CN', 88],
  'Toronto': ['CA', 80], 'Meksiko': ['MX', 80], 'Buenos Aires': ['AR', 80], 'Cape Town': ['ZA', 78], 'Nairobi': ['KE', 66],
  'Marakeş': ['MA', 78], 'Atina': ['GR', 86], 'Viyana': ['AT', 85], 'Prag': ['CZ', 86], 'Stockholm': ['SE', 78],
  'Los Angeles': ['US', 92], 'San Francisco': ['US', 87], 'Miami': ['US', 84], 'Vancouver': ['CA', 76], 'Hanoi': ['VN', 72],
  'Doha': ['QA', 74], 'Antalya': ['TR', 78], 'İzmir': ['TR', 70], 'Bali': ['ID', 85], 'Barselona': ['ES', 92],
  // Türkiye
  'Ankara': ['TR', 80], 'Kapadokya': ['TR', 85], 'Bursa': ['TR', 62], 'Trabzon': ['TR', 60], 'Konya': ['TR', 60],
  'Mardin': ['TR', 62], 'Pamukkale': ['TR', 76], 'Efes': ['TR', 75], 'Bodrum': ['TR', 70], 'Fethiye': ['TR', 64],
  'Çanakkale': ['TR', 64], 'Edirne': ['TR', 58], 'Safranbolu': ['TR', 56], 'Gaziantep': ['TR', 62], 'Şanlıurfa': ['TR', 58],
  'Van': ['TR', 54], 'Erzurum': ['TR', 54], 'Rize': ['TR', 52], 'Eskişehir': ['TR', 56], 'Kaş': ['TR', 58],
  'Alanya': ['TR', 66], 'Amasra': ['TR', 50], 'Sinop': ['TR', 50], 'Nemrut': ['TR', 58], 'Bozcaada': ['TR', 54],
  'Kars': ['TR', 54], 'Ordu': ['TR', 48], 'Ayvalık': ['TR', 54], 'Hatay': ['TR', 56], 'Kayseri': ['TR', 54],
  'Diyarbakır': ['TR', 54], 'Uzungöl': ['TR', 54], 'Ölüdeniz': ['TR', 62], 'Side': ['TR', 58], 'Göbeklitepe': ['TR', 66],
  'Ahlat': ['TR', 46], 'Şirince': ['TR', 52], 'Kuşadası': ['TR', 60], 'Abant': ['TR', 48], 'Marmaris': ['TR', 62],
  'Uludağ': ['TR', 58],
  // Avrupa
  'Venedik': ['IT', 92], 'Moskova': ['RU', 86], 'St. Petersburg': ['RU', 82], 'Budapeşte': ['HU', 80], 'Krakov': ['PL', 70],
  'Salzburg': ['AT', 72], 'Münih': ['DE', 80], 'Köln': ['DE', 70], 'Brüksel': ['BE', 78], 'Brugge': ['BE', 68],
  'Lizbon': ['PT', 82], 'Porto': ['PT', 74], 'Sevilla': ['ES', 75], 'Granada': ['ES', 72], 'Floransa': ['IT', 85],
  'Pisa': ['IT', 80], 'Milano': ['IT', 84], 'Napoli': ['IT', 76], 'Santorini': ['GR', 86], 'Dubrovnik': ['HR', 77],
  'Mostar': ['BA', 60], 'Kotor': ['ME', 62], 'Edinburgh': ['GB', 78], 'Dublin': ['IE', 78], 'Oslo': ['NO', 72],
  'Bergen': ['NO', 62], 'Kopenhag': ['DK', 78], 'Helsinki': ['FI', 70], 'Tallinn': ['EE', 64], 'Zürih': ['CH', 76],
  'Cenevre': ['CH', 74], 'Zermatt': ['CH', 66], 'Monako': ['MC', 80], 'Marsilya': ['FR', 70], 'Bilbao': ['ES', 64],
  'Valensiya': ['ES', 70], 'Malta': ['MT', 72], 'Sofya': ['BG', 60], 'Bükreş': ['RO', 62], 'Belgrad': ['RS', 62],
  'Varşova': ['PL', 68], 'Riga': ['LV', 62], 'Lucerne': ['CH', 66], 'Hallstatt': ['AT', 70], 'Neuschwanstein': ['DE', 74],
  'Strazburg': ['FR', 66], 'Mont-Saint-Michel': ['FR', 72], 'Verona': ['IT', 70], 'Siena': ['IT', 66], 'Cinque Terre': ['IT', 72],
  'Sicilya': ['IT', 72], 'Mikonos': ['GR', 74], 'Meteora': ['GR', 64], 'Lofoten': ['NO', 60], 'Rovaniemi': ['FI', 66],
  'Cebelitarık': ['GI', 62], 'Ljubljana': ['SI', 58], 'Bratislava': ['SK', 58], 'Vilnius': ['LT', 58], 'Tromso': ['NO', 60],
  // Asya ve Orta Doğu
  'Kyoto': ['JP', 85], 'Osaka': ['JP', 78], 'Nara': ['JP', 64], 'Hiroşima': ['JP', 74], 'Sapporo': ['JP', 64],
  'Şanghay': ['CN', 85], 'Hong Kong': ['HK', 89], 'Taipei': ['TW', 74], 'Çin Seddi': ['CN', 90], 'Şian': ['CN', 66],
  'Guilin': ['CN', 62], 'Lhasa': ['CN', 64], 'Katmandu': ['NP', 70], 'Delhi': ['IN', 76], 'Agra': ['IN', 82],
  'Jaipur': ['IN', 68], 'Varanasi': ['IN', 66], 'Kolombo': ['LK', 60], 'Yangon': ['MM', 58], 'Chiang Mai': ['TH', 66],
  'Puket': ['TH', 76], 'Siem Reap': ['KH', 72], 'Ha Long': ['VN', 72], 'Ho Chi Minh': ['VN', 68], 'Kuala Lumpur': ['MY', 77],
  'Cakarta': ['ID', 64], 'Yogyakarta': ['ID', 58], 'Manila': ['PH', 66], 'Busan': ['KR', 66], 'Jeju': ['KR', 62],
  'Ulan Batur': ['MN', 56], 'Semerkant': ['UZ', 66], 'Buhara': ['UZ', 58], 'Almatı': ['KZ', 58], 'Bakü': ['AZ', 64],
  'Tiflis': ['GE', 64], 'Erivan': ['AM', 58], 'İsfahan': ['IR', 64], 'Maskat': ['OM', 60], 'Abu Dabi': ['AE', 76],
  'Petra': ['JO', 84], 'Kuveyt': ['KW', 60], 'Maldivler': ['MV', 82], 'Butan': ['BT', 62], 'Goa': ['IN', 68],
  'Kerala': ['IN', 62], 'Udaipur': ['IN', 60], 'Hoi An': ['VN', 64], 'Luang Prabang': ['LA', 56], 'Fuji': ['JP', 82],
  'Okinawa': ['JP', 64], 'Hampi': ['IN', 52],
  // Afrika
  'Fes': ['MA', 64], 'Şefşavan': ['MA', 62], 'Tunus': ['TN', 62], 'Kazablanka': ['MA', 70], 'Luksor': ['EG', 74],
  'Zanzibar': ['TZ', 68], 'Kilimanjaro': ['TZ', 78], 'Serengeti': ['TZ', 72], 'Dakar': ['SN', 58], 'Timbuktu': ['ML', 62],
  'Madagaskar': ['MG', 68], 'Namib': ['NA', 58], 'Essaouira': ['MA', 56], 'Asuan': ['EG', 62], 'Lalibela': ['ET', 50],
  'Mauritius': ['MU', 66], 'Seyşeller': ['SC', 66],
  // Amerika
  'Washington': ['US', 84], 'Şikago': ['US', 82], 'Boston': ['US', 76], 'Seattle': ['US', 74], 'St. Louis': ['US', 60],
  'New Orleans': ['US', 74], 'Las Vegas': ['US', 88], 'Büyük Kanyon': ['US', 85], 'Honolulu': ['US', 78], 'Montreal': ['CA', 74],
  'Quebec': ['CA', 68], 'Havana': ['CU', 79], 'Cancun': ['MX', 78], 'Chichén Itzá': ['MX', 72], 'Oaxaca': ['MX', 58],
  'Kartagena': ['CO', 66], 'Bogota': ['CO', 64], 'Cusco': ['PE', 68], 'Machu Picchu': ['PE', 87], 'Quito': ['EC', 60],
  'La Paz': ['BO', 60], 'Uyuni': ['BO', 66], 'Valparaiso': ['CL', 58], 'Santiago': ['CL', 66], 'Patagonya': ['AR', 72],
  'Ushuaia': ['AR', 62], 'Paskalya Adası': ['CL', 74], 'Montevideo': ['UY', 60], 'Salvador': ['BR', 62], 'Brasilia': ['BR', 60],
  'Banff': ['CA', 66], 'Alaska': ['US', 72], 'Yellowstone': ['US', 74], 'Antigua': ['GT', 56], 'Tikal': ['GT', 60],
  'Galapagos': ['EC', 75], 'Bariloche': ['AR', 56],
  // Okyanusya
  'Melbourne': ['AU', 78], 'Uluru': ['AU', 66], 'Auckland': ['NZ', 70], 'Queenstown': ['NZ', 64], 'Fiji': ['FJ', 70],
  'Bora Bora': ['PF', 80],
};

// Turkish name → 3-letter IATA code shown on the level's flight board ("IST 342"). The city code
// when the city has one (LON, PAR, NYC …), else its main airport. Marks: "~" the nearest airport
// of a place with none of its own (a landmark, a region, a small town), "?" not sure, '' none
// known: then the game and the panel both use the fallback (cityCodeFallback in citypool.js).
const CODES = {
  // the 40 drawn by hand
  'İstanbul': 'IST', 'Paris': 'PAR', 'Tokyo': 'TYO', 'New York': 'NYC', 'Rio': 'RIO',
  'Kahire': 'CAI', 'Sidney': 'SYD', 'Reykjavik': 'REK', 'Dubai': 'DXB', 'Roma': 'ROM',
  'Seul': 'SEL', 'Lima': 'LIM', 'Londra': 'LON', 'Berlin': 'BER', 'Madrid': 'MAD',
  'Amsterdam': 'AMS', 'Bangkok': 'BKK', 'Singapur': 'SIN', 'Mumbai': 'BOM', 'Pekin': 'BJS',
  'Toronto': 'YTO', 'Meksiko': 'MEX', 'Buenos Aires': 'BUE', 'Cape Town': 'CPT', 'Nairobi': 'NBO',
  'Marakeş': 'RAK', 'Atina': 'ATH', 'Viyana': 'VIE', 'Prag': 'PRG', 'Stockholm': 'STO',
  'Los Angeles': 'LAX', 'San Francisco': 'SFO', 'Miami': 'MIA', 'Vancouver': 'YVR', 'Hanoi': 'HAN',
  'Doha': 'DOH', 'Antalya': 'AYT', 'İzmir': 'ADB', 'Bali': 'DPS', 'Barselona': 'BCN',
  // Türkiye
  'Ankara': 'ESB', 'Kapadokya': '~NAV', 'Bursa': 'YEI', 'Trabzon': 'TZX', 'Konya': 'KYA',
  'Mardin': 'MQM', 'Pamukkale': '~DNZ', 'Efes': '~ADB', 'Bodrum': 'BJV', 'Fethiye': '~DLM',
  'Çanakkale': 'CKZ', 'Edirne': '', 'Safranbolu': '', 'Gaziantep': 'GZT', 'Şanlıurfa': 'GNY',
  'Van': 'VAN', 'Erzurum': 'ERZ', 'Rize': 'RZV?', 'Eskişehir': 'AOE', 'Kaş': '',
  'Alanya': 'GZP', 'Amasra': '', 'Sinop': 'NOP', 'Nemrut': '~ADF', 'Bozcaada': '',
  'Kars': 'KSY', 'Ordu': 'OGU', 'Ayvalık': '~EDO?', 'Hatay': 'HTY', 'Kayseri': 'ASR',
  'Diyarbakır': 'DIY', 'Uzungöl': '~TZX', 'Ölüdeniz': '~DLM', 'Side': '~AYT', 'Göbeklitepe': '~GNY',
  'Ahlat': '', 'Şirince': '~ADB', 'Kuşadası': '~ADB', 'Abant': '', 'Marmaris': '~DLM',
  'Uludağ': '',
  // Avrupa
  'Venedik': 'VCE', 'Moskova': 'MOW', 'St. Petersburg': 'LED', 'Budapeşte': 'BUD', 'Krakov': 'KRK',
  'Salzburg': 'SZG', 'Münih': 'MUC', 'Köln': 'CGN', 'Brüksel': 'BRU', 'Brugge': '',
  'Lizbon': 'LIS', 'Porto': 'OPO', 'Sevilla': 'SVQ', 'Granada': 'GRX', 'Floransa': 'FLR',
  'Pisa': 'PSA', 'Milano': 'MIL', 'Napoli': 'NAP', 'Santorini': 'JTR', 'Dubrovnik': 'DBV',
  'Mostar': 'OMO?', 'Kotor': '~TIV', 'Edinburgh': 'EDI', 'Dublin': 'DUB', 'Oslo': 'OSL',
  'Bergen': 'BGO', 'Kopenhag': 'CPH', 'Helsinki': 'HEL', 'Tallinn': 'TLL', 'Zürih': 'ZRH',
  'Cenevre': 'GVA', 'Zermatt': '', 'Monako': 'MCM?', 'Marsilya': 'MRS', 'Bilbao': 'BIO',
  'Valensiya': 'VLC', 'Malta': 'MLA', 'Sofya': 'SOF', 'Bükreş': 'BUH', 'Belgrad': 'BEG',
  'Varşova': 'WAW', 'Riga': 'RIX', 'Lucerne': '', 'Hallstatt': '', 'Neuschwanstein': '',
  'Strazburg': 'SXB', 'Mont-Saint-Michel': '', 'Verona': 'VRN', 'Siena': '', 'Cinque Terre': '',
  'Sicilya': '~CTA?', 'Mikonos': 'JMK', 'Meteora': '', 'Lofoten': '', 'Rovaniemi': 'RVN',
  'Cebelitarık': 'GIB', 'Ljubljana': 'LJU', 'Bratislava': 'BTS', 'Vilnius': 'VNO', 'Tromso': 'TOS',
  // Asya ve Orta Doğu
  'Kyoto': 'UKY?', 'Osaka': 'OSA', 'Nara': '', 'Hiroşima': 'HIJ', 'Sapporo': 'SPK',
  'Şanghay': 'SHA', 'Hong Kong': 'HKG', 'Taipei': 'TPE', 'Çin Seddi': '~BJS', 'Şian': 'XIY',
  'Guilin': 'KWL', 'Lhasa': 'LXA', 'Katmandu': 'KTM', 'Delhi': 'DEL', 'Agra': 'AGR',
  'Jaipur': 'JAI', 'Varanasi': 'VNS', 'Kolombo': 'CMB', 'Yangon': 'RGN', 'Chiang Mai': 'CNX',
  'Puket': 'HKT', 'Siem Reap': 'SAI?', 'Ha Long': '~VDO?', 'Ho Chi Minh': 'SGN', 'Kuala Lumpur': 'KUL',
  'Cakarta': 'JKT', 'Yogyakarta': 'JOG?', 'Manila': 'MNL', 'Busan': 'PUS', 'Jeju': 'CJU',
  'Ulan Batur': 'ULN?', 'Semerkant': 'SKD', 'Buhara': 'BHK', 'Almatı': 'ALA', 'Bakü': 'BAK',
  'Tiflis': 'TBS', 'Erivan': 'EVN', 'İsfahan': 'IFN', 'Maskat': 'MCT', 'Abu Dabi': 'AUH',
  'Petra': '', 'Kuveyt': 'KWI', 'Maldivler': '~MLE', 'Butan': '~PBH', 'Goa': 'GOI',
  'Kerala': '~COK', 'Udaipur': 'UDR', 'Hoi An': '~DAD', 'Luang Prabang': 'LPQ', 'Fuji': '',
  'Okinawa': 'OKA', 'Hampi': '',
  // Afrika
  'Fes': 'FEZ', 'Şefşavan': '', 'Tunus': 'TUN', 'Kazablanka': 'CAS', 'Luksor': 'LXR',
  'Zanzibar': 'ZNZ', 'Kilimanjaro': 'JRO', 'Serengeti': '', 'Dakar': 'DKR', 'Timbuktu': 'TOM?',
  'Madagaskar': '~TNR', 'Namib': '', 'Essaouira': 'ESU', 'Asuan': 'ASW', 'Lalibela': 'LLI?',
  'Mauritius': 'MRU', 'Seyşeller': 'SEZ',
  // Amerika
  'Washington': 'WAS', 'Şikago': 'CHI', 'Boston': 'BOS', 'Seattle': 'SEA', 'St. Louis': 'STL',
  'New Orleans': 'MSY', 'Las Vegas': 'LAS', 'Büyük Kanyon': 'GCN', 'Honolulu': 'HNL', 'Montreal': 'YMQ',
  'Quebec': 'YQB', 'Havana': 'HAV', 'Cancun': 'CUN', 'Chichén Itzá': '', 'Oaxaca': 'OAX',
  'Kartagena': 'CTG', 'Bogota': 'BOG', 'Cusco': 'CUZ', 'Machu Picchu': '~CUZ', 'Quito': 'UIO',
  'La Paz': 'LPB', 'Uyuni': 'UYU', 'Valparaiso': '', 'Santiago': 'SCL', 'Patagonya': '',
  'Ushuaia': 'USH', 'Paskalya Adası': 'IPC', 'Montevideo': 'MVD', 'Salvador': 'SSA', 'Brasilia': 'BSB',
  'Banff': '~YYC', 'Alaska': '~ANC', 'Yellowstone': '', 'Antigua': '', 'Tikal': '~FRS?',
  'Galapagos': 'GPS', 'Bariloche': 'BRC',
  // Okyanusya
  'Melbourne': 'MEL', 'Uluru': 'AYQ', 'Auckland': 'AKL', 'Queenstown': 'ZQN', 'Fiji': '~NAN',
  'Bora Bora': 'BOB',
};
/** {code, near, unsure} from a CODES entry; code '' when none is known. */
const parseCode = (raw = '') => ({ code: raw.replace(/[~?]/g, ''), near: raw.startsWith('~'), unsure: raw.endsWith('?') });
/** Same rule as cityCodeFallback in the generated file (and the game): first 3 letters of the English name. */
const fallback = (en) => (en.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase() + 'XXX').slice(0, 3);

// 40 hand-drawn names in every language, from the game's own translations.
const hand = {};
for (const l of LANGS) {
  const src = readFileSync(new URL(`src/ui/locales/${l}.ts`, root), 'utf8');
  hand[l] = JSON.parse(src.match(/export const cities = (\[[^\]]*\])/)[1]);
}
const pool = hand.tr.map((tr, i) => LANGS.map((l) => hand[l][i]).join('|'));
const specs = readFileSync(new URL('src/ui/postcard/specs.ts', root), 'utf8');
for (const m of specs.matchAll(/c\('([^']+)'/g)) {
  const parts = m[1].split('|');
  if (/ \d+$/.test(parts[0])) continue;
  pool.push(parts.map((x) => x || parts[1]).join('|'));
}

const entries = pool.map((n, i) => {
  const tr = n.split('|')[0];
  const meta = META[tr];
  if (!meta) throw new Error(`ülke/puan yok: ${tr}`);
  return { n, tr, country: meta[0], fame: meta[1], i };
});
const seen = new Set();
for (const e of entries) {
  if (seen.has(e.tr)) throw new Error(`iki kez: ${e.tr}`);
  seen.add(e.tr);
}
for (const k of Object.keys(META)) if (!seen.has(k)) throw new Error(`listede yok: ${k}`);
for (const e of entries) {
  if (!(e.tr in CODES)) throw new Error(`kod satırı yok: ${e.tr}`);
  Object.assign(e, parseCode(CODES[e.tr]));
  if (e.code && !/^[A-Z]{3}$/.test(e.code)) throw new Error(`kod 3 büyük harf değil: ${e.tr} ${e.code}`);
}
for (const k of Object.keys(CODES)) if (!seen.has(k)) throw new Error(`kodu var ama listede yok: ${k}`);

// Fixed start, then the most famous free city that does not make a third in a row from a country.
const order = FIXED.map((tr) => entries.find((e) => e.tr === tr));
const rest = entries.filter((e) => !FIXED.includes(e.tr)).sort((a, b) => b.fame - a.fame || a.i - b.i);
while (rest.length) {
  const tail = order.slice(-MAX_RUN);
  const blocked = tail.length === MAX_RUN && tail.every((e) => e.country === tail[0].country) ? tail[0].country : null;
  // A country with too many cities left for the others to keep apart (Türkiye has many small
  // ones) goes in whenever it may, so the end of the list does not become one country in a row.
  const left = {};
  for (const e of rest) left[e.country] = (left[e.country] ?? 0) + 1;
  const [big, bigN] = Object.entries(left).sort((x, y) => y[1] - x[1])[0];
  const must = bigN > MAX_RUN * (rest.length - bigN) && big !== blocked;
  let k = must ? rest.findIndex((e) => e.country === big) : rest.findIndex((e) => e.country !== blocked);
  if (k < 0) k = 0; // only one country left: nothing else to put between
  order.push(rest.splice(k, 1)[0]);
}

writeFileSync(new URL('server/railway/citypool.js', root), `// Generated by scripts/build-city-pool.mjs: do not edit by hand (change the script and run it).
// The order in which the panel names new cities: "${LANGS.join('|')}".
// Most famous first, never more than ${MAX_RUN} in a row from one country; the first ${FIXED.length} are the cities already made.
export const CITY_POOL = ${JSON.stringify(order.map((e) => e.n), null, 1).replace(/\n /g, '\n  ')};

// Flight-board code per Turkish name (IATA: the city code, else the main or nearest airport; see
// docs/oyun/durak-havuzu.md for which are nearby airports or not sure). Missing: use cityCodeFallback.
export const CITY_CODES = ${JSON.stringify(Object.fromEntries(order.filter((e) => e.code).map((e) => [e.tr, e.code])), null, 1).replace(/\n /g, '\n  ')};

/**
 * Code for a city with no known IATA code: the first 3 letters (A–Z, accents dropped) of its English
 * name, upper case ("Edirne" → "EDI"); the game uses the same rule when the server sends no code.
 */
export const cityCodeFallback = (en) => (String(en ?? '').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase() + 'XXX').slice(0, 3);
`);
const codeCell = (e) => (e.code ? `${e.code}${e.near ? ' (yakın)' : ''}${e.unsure ? ' **?**' : ''}` : `— (yedek ${fallback(e.n.split('|')[1])})`);
const rows = order.map((e, k) => `| ${k + 1} | ${e.tr} | ${e.n.split('|')[1]} | ${codeCell(e)} | ${e.country} | ${e.fame} |${k < FIXED.length ? ' yapıldı |' : ' |'}`);
const nCode = order.filter((e) => e.code).length, nNear = order.filter((e) => e.code && e.near).length, nUnsure = order.filter((e) => e.unsure).length;
writeFileSync(new URL('docs/oyun/durak-havuzu.md', root), `# Yeni şehir adlarının sırası

Panelde "+ Yeni şehir" bu sıradaki ilk boş adı önerir (planda kullanılan adlar atlanır). Kural: en ünlü
boş şehir gelir, ama aynı ülkeden art arda en fazla ${MAX_RUN} şehir olur. Ünlülük puanı (0–100) bizim
tahminimiz. Listeyi değiştirmek için \`scripts/build-city-pool.mjs\` düzenlenip çalıştırılır.

Toplam: **${order.length} şehir** (${FIXED.length} tanesi yapıldı, ${order.length - FIXED.length} tanesi sırada).

**Kod** bölümdeki uçuş tablosunda görünür ("IST 342"): 3 harfli IATA kodu, şehrin kendi kodu varsa o
(LON, PAR, NYC…), yoksa ana havalimanı. "(yakın)": kendi havalimanı olmayan yer için en yakın
havalimanı. **?**: emin değiliz, kontrol edilmeli. Kodu olmayan şehirde yedek kural: İngilizce adın ilk 3
harfi (A–Z, büyük harf). Panelde şehir sayfasından elle düzeltilebilir.
Kodlu ${nCode} şehir (${nNear} tanesi yakın havalimanı, ${nUnsure} tanesi emin değil), yedek kodlu ${order.length - nCode} şehir.

| # | Şehir | İngilizce | Kod | Ülke | Ünlülük | |
|---|---|---|---|---|---|---|
${rows.join('\n')}
`);
const countries = new Set(order.map((e) => e.country));
console.log(`${order.length} şehir, ${countries.size} ülke; kod: ${nCode} gerçek (${nNear} yakın, ${nUnsure} emin değil), ${order.length - nCode} yedek. İlk 20 yeni: ${order.slice(FIXED.length, FIXED.length + 20).map((e) => `${e.tr} (${e.country})`).join(', ')}`);
