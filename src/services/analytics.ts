import { Preferences } from '@capacitor/preferences';
import { ANALYTICS_URL, APP_VERSION_FULL, IS_DEV, PLATFORM } from '../config.ts';
import { LANG } from '../ui/i18n.ts';
import { save } from './save.ts';
import { ERR_MAX_PER_SESSION, errFields, errNoise } from '../core/revenue.ts';


/**
 * Anonymous gameplay statistics, used to find levels that are too hard or too easy.
 *
 * Nothing here identifies a person: no user or device id, no advertising id, no location.
 * Events carry the level, what happened in it, the app version, the language and the day the
 * game was installed. They are batched on the device and posted to ANALYTICS_URL; with no URL,
 * or when the player turns statistics off in settings, nothing leaves the device.
 */

export type EventName =
  | 'app_open'
  | 'level_start'
  | 'level_end'
  | 'level_fail'
  | 'booster'
  | 'ad_reward'
  | 'build'
  // 1.3.0: a finished bag paid its coins (city, coins). The panel's event list (server.js NAMES) needs it too.
  | 'bag'
  | 'help_pack'
  | 'tutorial'
  | 'screen'
  | 'tip'
  | 'shop'
  // 1.3.0: the starter pack offer was shown {place: sheet | showcase, lv, left (minutes)}. The panel's NAMES needs it too.
  | 'starter_show'
  | 'session'
  | 'share'
  | 'review_ask'
  | 'notice'
  | 'notify'
  | 'cosm'
  | 'chal'
  | 'gift'
  // 1.2.0: daily streak {n, act: count | claim | save_ad | save_coin | break}, daily puzzle {act: start | win | fail}, records {k, v}
  | 'streak'
  | 'dp'
  | 'record'
  // 1.2.0 revenue and measurement (docs/GELIR-OLCUM.md): install source once per install, each ad's estimated earnings, JS errors.
  | 'attr'
  | 'ad_rev'
  | 'err';

export interface GameEvent {
  e: EventName;
  /** Seconds since the epoch. */
  ts: number;
  v: string;
  lang: string;
  os: string;
  /** Random player ID made on the device (save.pid): ties one player's events together, nothing else. */
  pid: string;
  /** Install day (YYYY-MM-DD) and days since then. */
  inst: string;
  day: number;
  [k: string]: unknown;
}

const KEY = 'bagaj-bandi-events';
const MAX_QUEUE = 400;
const BATCH = 50;
const FLUSH_MS = 30_000;

let queue: GameEvent[] = [];
let sending = false;
let timer: ReturnType<typeof setInterval> | null = null;
const devLog: GameEvent[] = [];

export const analyticsEnabled = () => save.analytics && !!ANALYTICS_URL;

export async function initAnalytics() {
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (value) queue = JSON.parse(value);
  } catch {
    queue = [];
  }
  if (!timer) timer = setInterval(() => void flushEvents(), FLUSH_MS);
  if (IS_DEV) Object.assign(window, { __events: devLog });
}

function daysSince(day: string) {
  return Math.max(0, Math.floor((Date.now() - Date.parse(day + 'T00:00:00Z')) / 86_400_000));
}

export function track(e: EventName, props: Record<string, unknown> = {}) {
  const ev: GameEvent = {
    e,
    ts: Math.floor(Date.now() / 1000),
    v: APP_VERSION_FULL,
    lang: LANG,
    os: PLATFORM,
    inst: save.installDay,
    day: daysSince(save.installDay),
    pid: save.pid,
    ...props,
  };
  if (IS_DEV) {
    devLog.push(ev);
    console.debug('[analytics]', e, props);
  }
  if (!analyticsEnabled()) return;
  queue.push(ev);
  if (queue.length > MAX_QUEUE) queue.splice(0, queue.length - MAX_QUEUE);
  void persist();
  if (queue.length >= BATCH) void flushEvents();
}

async function persist() {
  try {
    await Preferences.set({ key: KEY, value: JSON.stringify(queue) });
  } catch {
    /* storage full: events stay in memory */
  }
}

/** Post queued events. Called on a timer and when the app goes to the background. */
export async function flushEvents() {
  if (sending || !queue.length) return;
  if (!analyticsEnabled()) {
    queue = [];
    await persist();
    return;
  }
  sending = true;
  const batch = queue.slice(0, BATCH);
  try {
    // text/plain keeps this a "simple" request: no CORS preflight from the app's WebView.
    const r = await fetch(ANALYTICS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ events: batch }),
      keepalive: true,
    });
    if (r.ok || (r.status >= 400 && r.status < 500)) {
      // Delivered, or rejected for good (bad data): either way do not send it again.
      queue.splice(0, batch.length);
      await persist();
    }
  } catch {
    /* offline: try again later */
  } finally {
    sending = false;
  }
}

// ---------------------------------------------------------------- sessions

/** One session: from opening (or coming back to) the app to sending it to the background. */
let session = { start: Date.now(), levels: 0, wins: 0 };
let lastScreen = '';

export function sessionStart() {
  session = { start: Date.now(), levels: 0, wins: 0 };
  lastScreen = '';
  errSeen.clear();
}

// ---------------------------------------------------------------- errors (1.2.0)

/** Messages already sent this session: at most ERR_MAX_PER_SESSION, each one once. */
const errSeen = new Set<string>();
let inErr = false;

function reportErr(msg: string, file: string, line: number, col: number, stack?: string) {
  if (inErr || errNoise(msg)) return;
  inErr = true;
  try {
    const f = errFields(msg, file, line, col, stack);
    if (!errSeen.has(f.msg) && errSeen.size < ERR_MAX_PER_SESSION) {
      errSeen.add(f.msg);
      track('err', { ...f });
    }
  } catch {
    /* reporting must never throw */
  } finally {
    inErr = false;
  }
}

/** Uncaught JS errors and rejected promises go out as `err` events (nothing about the player in them). */
export function listenErrors() {
  window.addEventListener('error', (e) => {
    const err = e.error as Error | undefined;
    reportErr(String(e.message || err?.message || ''), e.filename || '', e.lineno || 0, e.colno || 0, err?.stack);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason as Error | string | undefined;
    const msg = r instanceof Error ? `${r.name}: ${r.message}` : typeof r === 'string' ? r : String((r as { message?: unknown } | undefined)?.message ?? r ?? '');
    reportErr(msg, '', 0, 0, r instanceof Error ? r.stack : '');
  });
}

export function noteLevel(win: boolean) {
  session.levels++;
  if (win) session.wins++;
}

/** Sends the session's length and how much was played; call when the app goes to the background. */
export function sessionEnd() {
  const sec = Math.round((Date.now() - session.start) / 1000);
  if (sec >= 2) track('session', { sec, levels: session.levels, wins: session.wins });
  session.start = Date.now();
}

/** Which screen the player opened (only when it changes). */
export function trackScreen(s: string) {
  if (s === lastScreen) return;
  lastScreen = s;
  track('screen', { s });
}

/** Player turned statistics off: drop anything not yet sent. */
export async function clearEvents() {
  queue = [];
  await persist();
}
