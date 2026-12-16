// How players find the cosmetics (docs/design/kozmetik-seti.md, "Keşif"): the panel's `shop.discover`
// settings and the small rules behind them, kept free of the UI so they can be tested under Node.
// Each feature is read on its own: one that is missing or wrong is off and the game behaves as before.

export interface DiscoverRules {
  /** Shop opens on a "Showcase" tab with a featured card. */
  showcase: { featured: string | null; video: boolean } | null;
  /** A theme given once, after the first win of `level`. */
  gift: { level: number; theme: string; fallback: string | null } | null;
  /** "Try in a level" for effects too, `perDay` tries a day across all items. */
  tryIt: { perDay: number; effects: boolean } | null;
  /** A line on the win screen when the coins cover a theme the player does not own. */
  hint: { everyDays: number; minLevel: number } | null;
  /** A dot on the Shop tab while there are new items not yet seen; "NEW" on cards for `newDays`. */
  newDot: { newDays: number } | null;
}

export const DISCOVER_OFF: DiscoverRules = { showcase: null, gift: null, tryIt: null, hint: null, newDot: null };

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v: unknown, lo: number, hi: number, dflt: number) =>
  v === undefined ? dflt : Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : null;
const on = (v: unknown): v is Record<string, unknown> => obj(v) && v.on === true;

/**
 * Reads `shop.discover`. `items` are the catalog ids the app knows (a featured or gift item must be
 * one of them). A number out of range turns that feature off rather than guessing.
 */
export function parseDiscover(v: unknown, items: string[]): DiscoverRules {
  if (!obj(v)) return DISCOVER_OFF;
  const known = (id: unknown): id is string => typeof id === 'string' && items.includes(id);
  const theme = (id: unknown): id is string => known(id) && id.startsWith('theme:');
  const out: DiscoverRules = { ...DISCOVER_OFF };

  const s = v.shopShowcase;
  if (on(s)) out.showcase = { featured: theme(s.featured) ? s.featured : null, video: s.video !== false };

  const g = v.introGift;
  if (on(g)) {
    const level = int(g.level, 1, 5000, 12);
    const th = g.theme === undefined ? 'theme:sunrise' : g.theme;
    const fb = g.fallback === undefined ? 'theme:tropic' : g.fallback;
    if (level !== null && theme(th) && (fb === null || fb === '' || theme(fb))) out.gift = { level, theme: th, fallback: theme(fb) && fb !== th ? fb : null };
  }

  const t = v.tryIt;
  if (on(t)) {
    const perDay = int(t.perDay, 0, 10, 1);
    if (perDay !== null) out.tryIt = { perDay, effects: t.effects !== false };
  }

  const h = v.buyHint;
  if (on(h)) {
    const everyDays = int(h.everyDays, 1, 30, 3), minLevel = int(h.minLevel, 1, 5000, 10);
    if (everyDays !== null && minLevel !== null) out.hint = { everyDays, minLevel };
  }

  const n = v.newDot;
  if (on(n)) {
    const newDays = int(n.newDays, 1, 60, 7);
    if (newDays !== null) out.newDot = { newDays };
  }
  return out;
}

/** What the discovery rules need to know about a shop item. */
export interface DiscItem { id: string; kind: string; on: boolean; price: number; isNew: boolean }

/** The featured theme: the panel's pick when it is on sale, else the newest set's dearest theme. */
export function featuredId(rule: DiscoverRules['showcase'], items: DiscItem[]): string | null {
  if (!rule) return null;
  const pick = rule.featured && items.find((i) => i.id === rule.featured && i.on);
  if (pick) return pick.id;
  let best: DiscItem | null = null;
  for (const i of items) if (i.kind === 'theme' && i.on && i.isNew && (!best || i.price > best.price)) best = i;
  return best?.id ?? null;
}

/** The gift theme for this player: the panel's theme, the fallback if they own it, else none. */
export function giftTheme(rule: DiscoverRules['gift'], owns: (id: string) => boolean): string | null {
  if (!rule) return null;
  if (!owns(rule.theme)) return rule.theme;
  return rule.fallback && !owns(rule.fallback) ? rule.fallback : null;
}

/** Tries used today: `day` is the day number (core/streak.ts dayNum). */
export interface TriesDay { day: number; used: number; items: string[] }

export const triesLeft = (rule: DiscoverRules['tryIt'], t: TriesDay | null, today: number) =>
  rule ? Math.max(0, rule.perDay - (t && t.day === today ? t.used : 0)) : 0;

export function useTry(t: TriesDay | null, today: number, id: string): TriesDay {
  const cur = t && t.day === today ? t : { day: today, used: 0, items: [] };
  return { day: today, used: cur.used + 1, items: [...cur.items, id].slice(-10) };
}

/**
 * The theme to suggest on this win, or null. `last`: day the hint was last shown (-1 never).
 * Featured theme first when the coins cover it, else the newest theme they cover (catalog order).
 */
export function hintTheme(
  rule: DiscoverRules['hint'], o: { level: number; today: number; last: number; coins: number; featured: string | null; items: DiscItem[]; owns: (id: string) => boolean },
): string | null {
  if (!rule || o.level < rule.minLevel) return null;
  if (o.last >= 0 && o.today - o.last < rule.everyDays) return null;
  const ok = (i: DiscItem) => i.kind === 'theme' && i.on && i.price > 0 && i.price <= o.coins && !o.owns(i.id);
  const f = o.featured ? o.items.find((i) => i.id === o.featured) : undefined;
  if (f && ok(f)) return f.id;
  for (let k = o.items.length - 1; k >= 0; k--) if (ok(o.items[k])) return o.items[k].id;
  return null;
}

/** New items that keep the dot: on sale, marked new, not owned and not seen yet. */
export const unseenNew = (rule: DiscoverRules['newDot'], items: DiscItem[], seen: Record<string, number>, owns: (id: string) => boolean) =>
  rule ? items.filter((i) => i.on && i.isNew && !owns(i.id) && !(i.id in seen)).map((i) => i.id) : [];

/** "NEW" on a card: until `newDays` days after the player first saw it, or until they own it. */
export const newLabel = (rule: DiscoverRules['newDot'], item: DiscItem, seen: Record<string, number>, owns: (id: string) => boolean, today: number) =>
  !!rule && item.on && item.isNew && !owns(item.id) && (!(item.id in seen) || today - seen[item.id] < rule.newDays);
