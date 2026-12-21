// How players find the cosmetics (docs/tasarim/kozmetik-seti.md, "Keşif"): the panel's `shop.discover`
// settings and the small rules behind them, kept free of the UI so they can be tested under Node.
// Each feature is read on its own. 1.2.0: all five are on by default; only an explicit `on: false` turns
// one off, and a missing or broken setting falls back to its default.

export interface DiscoverRules {
  /** Shop opens on a "Showcase" tab with a featured card. */
  showcase: { featured: string | null; video: boolean } | null;
  /** A theme given once, after the first win of `level`. */
  gift: { level: number; theme: string; fallback: string | null } | null;
  /** "Try in a level" (effects too when `effects`); each item can be tried once, ever (save.tried). */
  tryIt: { effects: boolean } | null;
  /** A line on the win screen when the coins cover a theme the player does not own. */
  hint: { everyDays: number; minLevel: number } | null;
  /** A dot on the Shop tab while there are new items not yet seen; "NEW" on cards for `newDays`. */
  newDot: { newDays: number } | null;
}

export const DISCOVER_OFF: DiscoverRules = { showcase: null, gift: null, tryIt: null, hint: null, newDot: null };

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v: unknown, lo: number, hi: number, dflt: number) =>
  Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : dflt;
/** A feature's settings, or null when the panel turned it off (`on: false`); missing or broken: defaults. */
const feat = (v: unknown): Record<string, unknown> | null => (obj(v) ? (v.on === false ? null : v) : {});

/** The rules when the panel has sent nothing: every feature on with its defaults. */
export const discoverDefaults = (items: string[]) => parseDiscover(undefined, items);

/**
 * Reads `shop.discover`. `items` are the catalog ids the app knows (a featured or gift item must be
 * one of them). A value that is missing or out of range takes its default; `on: false` turns a feature off.
 */
export function parseDiscover(v: unknown, items: string[]): DiscoverRules {
  if (!obj(v)) v = {};
  const d = v as Record<string, unknown>;
  const known = (id: unknown): id is string => typeof id === 'string' && items.includes(id);
  const theme = (id: unknown): id is string => known(id) && id.startsWith('theme:');
  const out: DiscoverRules = { ...DISCOVER_OFF };

  const s = feat(d.shopShowcase);
  if (s) out.showcase = { featured: theme(s.featured) ? s.featured : null, video: s.video !== false };

  const g = feat(d.introGift);
  if (g) {
    const th = theme(g.theme) ? g.theme : 'theme:sunrise';
    // No fallback when the panel says so (null or ''); an unknown one takes the default.
    const fb = g.fallback === null || g.fallback === '' ? null : theme(g.fallback) ? g.fallback : 'theme:tropic';
    if (theme(th)) out.gift = { level: int(g.level, 1, 5000, 12), theme: th, fallback: fb && theme(fb) && fb !== th ? fb : null };
  }

  const t = feat(d.tryIt);
  if (t) out.tryIt = { effects: t.effects !== false };

  const h = feat(d.buyHint);
  if (h) out.hint = { everyDays: int(h.everyDays, 1, 30, 3), minLevel: int(h.minLevel, 1, 5000, 10) };

  const n = feat(d.newDot);
  if (n) out.newDot = { newDays: int(n.newDays, 1, 60, 7) };
  return out;
}

/** What the discovery rules need to know about a shop item. */
export interface DiscItem { id: string; kind: string; on: boolean; price: number; isNew: boolean }

/**
 * The featured theme: the panel's pick when it is on sale, else the newest set's dearest theme; with no
 * new theme on sale, the dearest theme on sale the player does not own (none when they own them all).
 */
export function featuredId(rule: DiscoverRules['showcase'], items: DiscItem[], owns: (id: string) => boolean = () => false): string | null {
  if (!rule) return null;
  const pick = rule.featured && items.find((i) => i.id === rule.featured && i.on);
  if (pick) return pick.id;
  const dearest = (ok: (i: DiscItem) => boolean) => {
    let best: DiscItem | null = null;
    for (const i of items) if (i.kind === 'theme' && i.on && ok(i) && (!best || i.price > best.price)) best = i;
    return best?.id ?? null;
  };
  return dearest((i) => i.isNew) ?? dearest((i) => i.price > 0 && !owns(i.id));
}

/** The gift theme for this player: the panel's theme, the fallback if they own it, else none. */
export function giftTheme(rule: DiscoverRules['gift'], owns: (id: string) => boolean): string | null {
  if (!rule) return null;
  if (!owns(rule.theme)) return rule.theme;
  return rule.fallback && !owns(rule.fallback) ? rule.fallback : null;
}

/** Each item can be tried once, ever: `tried` is the list of items already tried (save.tried). */
export const canTryOnce = (rule: DiscoverRules['tryIt'], tried: readonly string[], id: string) => !!rule && !tried.includes(id);

export const markTried = (tried: readonly string[], id: string): string[] => (tried.includes(id) ? [...tried] : [...tried, id]);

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
