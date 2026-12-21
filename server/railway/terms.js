// The panel's wording decisions, kept in one place (docs/design/panel-yenileme.md, part 6; the user
// confirmed the design's proposals on 17.12.2026: Acemi / Dikkatli / Usta, the help pack on the Ads
// page, "oyunda / hazır", the "Para" menu group, the phone bar Bugün · Oyuncular · Duraklar · Bulmaca · Menü). Only screen labels live here: form values, stored
// settings and what the game receives never depend on these words.

/** Referee bots: the id is what forms send and what is stored (b0 / b3 / h10); only the label changes. */
export const BOT_NAMES = { b0: 'Acemi', b3: 'Dikkatli', h10: 'Usta' };
export const BOT_SHORT = { b0: 'A', b3: 'D', h10: 'U' };
export const BOT_ABOUT = {
  b0: 'İleriyi düşünmez: o an en uygun araca dokunur, arada rastgele seçer. Yeni başlayan oyuncu gibi.',
  b3: 'Her dokunuştan önce 3 hamle ileri bakar; yakında kaybettirecek hamleyi yapmaz. Dikkatli oyuncu gibi.',
  h10: 'Dikkatli gibi oynar; ayrıca her seçenek için 10 olasılığı dener. Usta oyuncu gibi.',
};
export const botName = (id) => BOT_NAMES[id] ?? String(id ?? '');
export const botShort = (id) => BOT_SHORT[id] ?? String(id ?? '');
/** The three bots' results in one short line, e.g. "A %80 · D %55 · U %40". */
export const BOT_ORDER = ['b0', 'b3', 'h10'];
export const botsLabel = () => BOT_ORDER.map(botShort).join(' · ');

/** State words (2.6): what players see is "oyunda"; sent to the server but not open yet is "hazır". */
export const STATE = { live: 'oyunda', ready: 'hazır', scheduled: 'zamanlandı', ended: 'bitti', off: 'kapalı', locked: 'kilitli' };

/** Name of the help box on the right of each settings page. */
export const HELP_TITLE = 'Bilmen gerekenler';

/** The "help pack" settings card (shown on the Ads page). */
export const HELP_PACK_TITLE = 'Zorlanan oyuncuya yardım';

/** The note every settings save bar carries. */
export const SAVE_NOTE = 'Oyuncular bir sonraki açılışta alır.';

/** Menu groups (2.1). Each item: [href, label, icon path]. Addresses never change, only where they sit. */
export const NAV_GROUPS = [
  ['Bugün', [
    ['/overview', 'Genel bakış', 'M3 12h4l3-8 4 16 3-8h4'],
  ]],
  ['Oyuncular', [
    ['/players', 'Oyuncular', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'],
    ['/gifts', 'Hediye gönder', 'M3 9h18v4H3zM5 13h14v8H5zM12 9v12M12 9c-1.5-3.5-5.5-3.5-5-1 .3 1.3 2.5 1 5 1zm0 0c1.5-3.5 5.5-3.5 5-1-.3 1.3-2.5 1-5 1z'],
    ['/privacy', 'Veri silme', 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'],
  ]],
  ['Bölümler', [
    ['/groups', 'Duraklar', 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6'],
    ['/releases', 'Yayınlar', 'M12 15V3M7 8l5-5 5 5M5 13v7h14v-7'],
    ['/levels', 'Bölüm sağlığı', 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
    ['/difficulty', 'Zorluk haritası', 'M3 17l5-6 4 4 4-7 5 9M3 21h18'],
    ['/cards', 'Kartpostallar', 'M3 5h18v14H3zM13 9h5M13 12h5M6 9h4v5H6z'],
    ['/bots', 'Botlar', 'M12 2v3M8 9h.01M16 9h.01M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM9 14h6'],
  ]],
  ['Etkinlikler', [
    ['/daily', 'Günün bulmacası', 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4M8 14h3v3H8z'],
    ['/streak', 'Günlük seri', 'M12 2c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8zM6 14a6 6 0 0 0 12 0'],
    ['/challenge', 'Meydan okuma', 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2z'],
    ['/notices', 'Duyurular', 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14'],
    ['/notify', 'Bildirimler', 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0'],
  ]],
  ['Para', [
    ['/shop', 'Mağaza', 'M4 9h16l-1.3 10.2a2 2 0 0 1-2 1.8H7.3a2 2 0 0 1-2-1.8zM8.5 9V7a3.5 3.5 0 0 1 7 0v2'],
    ['/ads', 'Reklamlar', 'M3 5h18v12H3zM8 21h8M12 17v4M10 9l4 2-4 2z'],
    ['/revenue', 'Gelir', 'M3 3v18h18M7 15l4-4 3 3 6-6M20 8v4M20 8h-4'],
  ]],
  ['Analiz', [
    ['/funnels', 'Huniler', 'M3 4h18l-7 8v6l-4 2v-8z'],
    ['/sessions', 'Oturumlar', 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'],
    ['/economy', 'Ekonomi', 'M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'],
    ['/errors', 'Hatalar', 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
  ]],
  ['Sistem', [
    ['/version', 'Sürüm kontrolü', 'M12 3v12M7 10l5 5 5-5M5 21h14'],
  ]],
];

/** The phone's bottom bar (2.5): four pages, then "Menü". [href, short label]. */
export const PHONE_TABS = [['/overview', 'Bugün'], ['/players', 'Oyuncular'], ['/groups', 'Duraklar'], ['/daily', 'Bulmaca']];

/** Product names for the panel (store products, src/config.ts PRODUCTS); the code stays in the row's detail. */
export const PRODUCT_NAMES = {
  'coins.small': 'Jeton paketi 1.000', 'coins.medium': 'Jeton paketi 3.000', 'coins.large': 'Jeton paketi 7.000',
  rescue: 'Kurtarma paketi (1.1)', rescue2: 'Kurtarma paketi', noads: 'Reklamsız', noadsplus: 'Reklamsız artı', starter: 'Başlangıç paketi',
};
export const productName = (k) => PRODUCT_NAMES[k] ?? String(k ?? '–');
/** Boosters (jokers) by their event id. */
export const BOOSTER_NAMES = { crane: 'Vinç', sorter: 'Ayırıcı', sort: 'Ayırıcı', dock: 'Rampa' };
export const boosterName = (k) => BOOSTER_NAMES[k] ?? String(k ?? '–');
