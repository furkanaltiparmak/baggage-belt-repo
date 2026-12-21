import { APP_VERSION_FULL, IS_ANDROID } from '../config.ts';
import type { Packed } from '../core/pack.ts';
import type { NotifyRules } from '../core/notifyPlan.ts';
import { LANG, t } from '../ui/i18n.ts';
import { liveSettings } from './remoteLevels.ts';
import { parseDiscover, type DiscoverRules } from '../core/discover.ts';
import { isSet, LOOK_PRICES, LOOKS, lookKind, SET_DISCOUNT_DEFAULT, setPrice, type LookKind } from '../core/cosmetics.ts';


/**
 * Reads the settings the panel sends with /levels.json (services/remoteLevels.ts `liveSettings`):
 * update rules, the announcement, notification rules, shop prices and the weekly challenge.
 * Every reader checks the shape and falls back to "nothing" (or built-in prices), so a broken or
 * missing setting can never break the game. See docs/panel/panel.md for the field contract.
 */

/** This app's version without the build number ("1.1.0"). */
export const APP_VERSION = APP_VERSION_FULL.split('-')[0];

/** Compares dotted versions: negative when a < b. */
export function cmpVersion(a: string, b: string): number {
  const pa = a.split('.').map((x) => parseInt(x, 10) || 0);
  const pb = b.split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

const isVer = (v: unknown): v is string => typeof v === 'string' && /^\d+(\.\d+){0,3}$/.test(v);
const isUrl = (v: unknown): v is string => typeof v === 'string' && /^https:\/\/[^\s"'<>]+$/.test(v) && v.length < 400;
const now = () => Math.floor(Date.now() / 1000);

/** Text in the player's language from a {lang: text} map: English when that one is empty, then any. */
export function pick(texts: unknown, fallback = ''): string {
  if (!texts || typeof texts !== 'object') return fallback;
  const m = texts as Record<string, unknown>;
  const ok = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
  const own = m[LANG], en = m.en;
  if (ok(own)) return own;
  if (ok(en)) return en;
  const any = Object.values(m).find(ok);
  return any ?? fallback;
}

// ---------------------------------------------------------------- update

const APP_STORE_URL = 'https://apps.apple.com/app/id6840464543';
const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.sixfin.bagajbandi';
export const STORE_URL = IS_ANDROID ? PLAY_URL : APP_STORE_URL;
/** The panel sets one link for both: an App Store link becomes the Play page on Android, and back. */
const storeLink = (u: string) => (IS_ANDROID && u.includes('apps.apple.com') ? PLAY_URL : !IS_ANDROID && u.includes('play.google.com') ? APP_STORE_URL : u);

/** 'force': this version is below the minimum (blocking screen); 'suggest': a newer one is out. */
export function updateState(): { kind: 'force' | 'suggest' | null; latest: string; url: string } {
  const u = liveSettings().update as { min?: unknown; latest?: unknown; url?: unknown } | undefined;
  const none = { kind: null, latest: '', url: STORE_URL };
  if (!u || typeof u !== 'object') return none;
  const url = isUrl(u.url) ? storeLink(u.url) : STORE_URL;
  if (isVer(u.min) && cmpVersion(APP_VERSION, u.min) < 0) return { kind: 'force', latest: isVer(u.latest) ? u.latest : u.min, url };
  if (isVer(u.latest) && cmpVersion(APP_VERSION, u.latest) < 0) return { kind: 'suggest', latest: u.latest, url };
  return none;
}

// ---------------------------------------------------------------- announcement

export interface Notice { id: number; title: string; body: string; button: string; url: string | null }

/** The live announcement, if it is meant for this version. */
export function currentNotice(): Notice | null {
  const n = liveSettings().notice as { id?: unknown; title?: unknown; body?: unknown; button?: unknown; url?: unknown; minV?: unknown; maxV?: unknown } | undefined;
  if (!n || typeof n !== 'object' || !Number.isInteger(n.id)) return null;
  if (isVer(n.minV) && cmpVersion(APP_VERSION, n.minV) < 0) return null;
  if (isVer(n.maxV) && cmpVersion(APP_VERSION, n.maxV) > 0) return null;
  const title = pick(n.title), body = pick(n.body);
  if (!title && !body) return null;
  return { id: n.id as number, title: title.slice(0, 80), body: body.slice(0, 600), button: pick(n.button).slice(0, 30), url: isUrl(n.url) ? n.url : null };
}

// ---------------------------------------------------------------- notifications

export type { NotifyRules };

/**
 * Local notification rules; null when the panel turned them off (or never sent any).
 * `notify.puzzle.texts`: the daily gift's text on days the player's puzzle is open.
 * `notify.streak {on, hour, min, texts}`: the evening streak reminder ({n}: days in the streak).
 * Both fall back to the game's own texts (and 20:00, 2 days) when the panel leaves them out.
 */
export function notifyRules(): NotifyRules | null {
  type Part = { on?: unknown; hour?: unknown; min?: unknown; days?: unknown; texts?: unknown };
  const n = liveSettings().notify as { on?: unknown; daily?: Part; missed?: Part; puzzle?: Part; streak?: Part } | undefined;
  if (!n || typeof n !== 'object' || n.on !== true) return null;
  const obj = (v: unknown): v is Part => !!v && typeof v === 'object';
  const hour = (h: unknown, d = 19) => (Number.isInteger(h) && (h as number) >= 0 && (h as number) <= 23 ? (h as number) : d);
  const daily = obj(n.daily) && pick(n.daily.texts)
    ? { hour: hour(n.daily.hour), text: pick(n.daily.texts).slice(0, 160), puzzleText: pick(obj(n.puzzle) ? n.puzzle.texts : null, t('notifyPuzzle')).slice(0, 160) }
    : null;
  const days = obj(n.missed) && Array.isArray(n.missed.days) ? (n.missed.days as unknown[]).filter((d): d is number => Number.isInteger(d) && (d as number) >= 1 && (d as number) <= 60).slice(0, 6) : [];
  const missed = obj(n.missed) && days.length && pick(n.missed.texts) ? { days: [...new Set(days)].sort((a, b) => a - b), hour: hour(n.missed.hour), text: pick(n.missed.texts).slice(0, 160) } : null;
  const sk = obj(n.streak) ? n.streak : {};
  const streak = sk.on === false
    ? null
    : { hour: hour(sk.hour, 20), min: Number.isInteger(sk.min) && (sk.min as number) >= 1 && (sk.min as number) <= 365 ? (sk.min as number) : 2, text: pick(sk.texts, t('notifyStreak')).slice(0, 160) };
  return daily || missed || (obj(n.streak) && streak) ? { daily, missed, streak } : null;
}

// ---------------------------------------------------------------- shop (looks and effects)

export type CosmKind = LookKind | 'trail' | 'tap' | 'win';
/**
 * Built-in prices (same as the panel's defaults), used until the server has answered once and
 * whenever it cannot be reached. `off`: on sale only once the panel switches it on. 1.3.0: the apron
 * themes left the catalog; the looks (core/cosmetics.ts: vehicles, bags, belts and sets) came in, on sale
 * from the start, the 1.3.0 set marked new.
 */
export const CATALOG: { id: string; kind: CosmKind; price: number; off?: boolean; new?: boolean }[] = [
  ...LOOKS.map((id) => ({ id, kind: lookKind(id)!, price: LOOK_PRICES[id], new: true })),
  { id: 'trail:none', kind: 'trail', price: 0 }, { id: 'trail:confetti', kind: 'trail', price: 800 },
  { id: 'trail:stars', kind: 'trail', price: 1000 }, { id: 'trail:contrail', kind: 'trail', price: 1200 },
  { id: 'trail:fireworks', kind: 'trail', price: 1500 },
  // Second set: in the app ahead of time, off until the panel switches each one on.
  { id: 'trail:hearts', kind: 'trail', price: 1000, off: true }, { id: 'trail:sakura', kind: 'trail', price: 1000, off: true },
  { id: 'trail:leaves', kind: 'trail', price: 1000, off: true }, { id: 'trail:snow', kind: 'trail', price: 1200, off: true },
  { id: 'trail:bubbles', kind: 'trail', price: 1200, off: true }, { id: 'trail:rainbow', kind: 'trail', price: 1500, off: true },
  { id: 'tap:none', kind: 'tap', price: 0 }, { id: 'tap:sparkle', kind: 'tap', price: 800, off: true }, { id: 'tap:ripple', kind: 'tap', price: 800, off: true },
  { id: 'win:confetti', kind: 'win', price: 0 }, { id: 'win:balloons', kind: 'win', price: 1500, off: true }, { id: 'win:lanterns', kind: 'win', price: 1500, off: true },
  // 1.2.0 effects (docs/tasarim/kozmetik-seti.md): off until the panel switches each one on.
  { id: 'trail:flaps', kind: 'trail', price: 1500, off: true }, { id: 'trail:tags', kind: 'trail', price: 1200, off: true },
  { id: 'trail:runway', kind: 'trail', price: 1500, off: true },
  { id: 'tap:stamp', kind: 'tap', price: 800, off: true }, { id: 'tap:focus', kind: 'tap', price: 600, off: true },
  { id: 'win:fireworks', kind: 'win', price: 2000, off: true }, { id: 'win:boarding', kind: 'win', price: 1800, off: true },
  { id: 'win:tags', kind: 'win', price: 1500, off: true },
];
/** Owned by everyone, always. */
export const FREE_ITEMS = ['trail:none', 'tap:none', 'win:confetti'];

/**
 * `parts` (sets only): the missing parts bought one by one, shown struck through beside the set price
 * once the player owns a part of it; null otherwise.
 */
export interface ShopItem { id: string; kind: CosmKind; on: boolean; price: number; sale: number | null; isNew: boolean; parts: number | null }
export interface ShopState { items: ShopItem[]; sale: { id: number; ends: number; banner: string } | null }

/** Set discount in percent (panel `setDiscount`, top level or under `shop`): 0 to 90, else the default 10. */
export function setDiscount(): number {
  const l = liveSettings();
  const v = l.setDiscount ?? (l.shop as { setDiscount?: unknown } | undefined)?.setDiscount;
  return Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 90 ? (v as number) : SET_DISCOUNT_DEFAULT;
}

/**
 * The shop as the panel sets it. A set's price is worked out from its parts the player does not own
 * (`owned`, core/cosmetics.ts setPrice): the panel's price for a set is not used. Parts on sale make
 * the set's sale price from their sale prices; a sale price the panel gives the set itself counts when lower.
 */
export function shopState(owned: readonly string[] = []): ShopState {
  const s = liveSettings().shop as { items?: Record<string, { on?: unknown; price?: unknown; new?: unknown }>; sale?: { id?: unknown; ends?: unknown; banner?: unknown; prices?: Record<string, unknown> } } | undefined;
  const okPrice = (p: unknown): p is number => Number.isInteger(p) && (p as number) >= 0 && (p as number) <= 1_000_000;
  const sale = s?.sale && typeof s.sale === 'object' && Number.isInteger(s.sale.ends) && (s.sale.ends as number) > now() ? s.sale : null;
  const items = CATALOG.map((c) => {
    const it = s?.items?.[c.id];
    const fixed = FREE_ITEMS.includes(c.id);
    const on = fixed ? true : !it || typeof it !== 'object' ? !c.off : it.on !== false;
    const price = fixed ? 0 : it && okPrice(it.price) ? it.price : c.price;
    const sp = sale?.prices?.[c.id];
    const isNew = !fixed && (it && typeof it === 'object' && typeof it.new === 'boolean' ? it.new : !!c.new);
    return { id: c.id, kind: c.kind, on, price, sale: !fixed && okPrice(sp) && sp < price ? sp : null, isNew, parts: null as number | null };
  });
  const byId = new Map(items.map((i) => [i.id, i]));
  const d = setDiscount();
  for (const i of items) {
    if (!isSet(i.id)) continue;
    const base = setPrice(i.id, (p) => byId.get(p)?.price ?? LOOK_PRICES[p], owned, d);
    const now = setPrice(i.id, (p) => { const x = byId.get(p); return x ? x.sale ?? x.price : LOOK_PRICES[p]; }, owned, d);
    const own = i.sale;
    i.price = base.price;
    const best = Math.min(now.price, own ?? Infinity);
    i.sale = best < base.price ? best : null;
    i.parts = base.missing > 0 && base.missing < 3 ? now.full : null;
  }
  const anySale = items.some((i) => i.sale !== null);
  return { items, sale: sale && anySale ? { id: Number(sale.id) || 0, ends: sale.ends as number, banner: pick(sale.banner) } : null };
}

/** How players find the cosmetics: `shop.discover` (core/discover.ts); every feature on unless the panel turns it off. */
export function discover(): DiscoverRules {
  const s = liveSettings().shop as { discover?: unknown } | undefined;
  return parseDiscover(s?.discover, CATALOG.map((c) => c.id));
}

/** Coins for a finished bag (label and postcard both done) when the panel does not say. */
export const BAG_REWARD_DEFAULT = 150;

/** Coins a finished bag gives (1.3.0, panel `bagReward`, top level or under `shop`): 0 to 100 000, else the default. */
export function bagReward(): number {
  const l = liveSettings();
  const v = l.bagReward ?? (l.shop as { bagReward?: unknown } | undefined)?.bagReward;
  return Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 100_000 ? (v as number) : BAG_REWARD_DEFAULT;
}

// ---------------------------------------------------------------- weekly challenge

/** Help pack: the start-over on which it comes when the panel does not say (old servers, offline first run). */
export const HELP_RUN_DEFAULT = 8;

/**
 * Which start of the same level in a row (through the fail card's "start over") opens with the help
 * pack, or null when the panel has switched it off. Set in the panel's "Reklam ayarları" page.
 */
export function helpRun(): number | null {
  const h = liveSettings().help as { on?: unknown; run?: unknown } | undefined;
  if (!h || typeof h !== 'object') return HELP_RUN_DEFAULT;
  if (h.on === false) return null;
  return Number.isInteger(h.run) && (h.run as number) >= 2 && (h.run as number) <= 50 ? (h.run as number) : HELP_RUN_DEFAULT;
}

/** Road level the challenge card shows from when the panel does not say (old servers). */
export const CHAL_FROM_DEFAULT = 21;

export interface Challenge { id: number; title: string; ends: number; bonus: number; base: number; levels: Packed[]; from: number }

/** The challenge running now, if any (all of its levels made, not ended yet). */
export function currentChallenge(): Challenge | null {
  const c = liveSettings().challenge as { id?: unknown; title?: unknown; ends?: unknown; bonus?: unknown; base?: unknown; levels?: unknown; from?: unknown } | undefined;
  if (!c || typeof c !== 'object' || !Number.isInteger(c.id) || !Number.isInteger(c.ends) || !Number.isInteger(c.base)) return null;
  if ((c.ends as number) <= now()) return null;
  if (!Array.isArray(c.levels) || !c.levels.length || c.levels.length > 30) return null;
  const levels = c.levels as Packed[];
  if (!levels.every(validPacked)) return null;
  const bonus = Number.isInteger(c.bonus) && (c.bonus as number) >= 0 && (c.bonus as number) <= 100_000 ? (c.bonus as number) : 0;
  const from = Number.isInteger(c.from) && (c.from as number) >= 1 && (c.from as number) <= 10_000 ? (c.from as number) : CHAL_FROM_DEFAULT;
  return { id: c.id as number, title: pick(c.title).slice(0, 60), ends: c.ends as number, bonus, base: c.base as number, levels, from };
}

/** Same check as remoteLevels' for published levels. */
function validPacked(p: unknown): boolean {
  const q = p as Packed;
  return !!q && typeof q === 'object' && typeof q.t === 'string' && /^[enhs]$/.test(q.t) && Number.isInteger(q.c) && Number.isInteger(q.r)
    && q.c >= 2 && q.c <= 9 && q.r >= 2 && q.r <= 12 && Number.isInteger(q.b) && Number.isInteger(q.d) && q.d >= 1 && q.d <= 7
    && Array.isArray(q.f) && Array.isArray(q.g) && q.g.length > 0 && q.g.every((c) => Array.isArray(c) && c.length >= 8)
    && typeof q.q === 'string' && /^[0-7]+$/.test(q.q);
}

/** "3 days left", "5 h left", "12 min left" in the player's language (t keys passed in by the UI). */
export function timeLeft(ends: number): { d: number; h: number; m: number } {
  const s = Math.max(0, ends - now());
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.max(1, Math.floor((s % 3600) / 60)) };
}
