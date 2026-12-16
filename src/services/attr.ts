import { Capacitor, CapacitorHttp, registerPlugin } from '@capacitor/core';
import { IS_NATIVE, PLATFORM } from '../config.ts';
import { asaFields, ATTR_RETRY_S, attrRetry, cutRef } from '../core/revenue.ts';
import { analyticsEnabled, track } from './analytics.ts';
import { commit, save } from './save.ts';

/**
 * Where this install came from, sent once per install as the `attr` event (docs/GELIR-OLCUM.md
 * Bölüm 3). No identifier is collected: on iOS the AdServices token goes from the device straight
 * to Apple, and only the campaign fields listed in core/revenue.ts ASA_FIELDS are kept from the
 * answer; on Android, Play's install referrer text and its two times. The native side is the
 * BBAttr plugin; on the web, or in a build without it, nothing happens.
 *
 * Runs only while statistics are on (the event would go nowhere otherwise), a few seconds after
 * launch so it never weighs on the first screen.
 */
interface AttrPlugin {
  get(): Promise<{ token?: string; referrer?: string; installTs?: number; clickTs?: number }>;
}
const Native = registerPlugin<AttrPlugin>('BBAttr');
const APPLE_URL = 'https://api-adservices.apple.com/api/v1/';
const START_DELAY_MS = 6000;

let running = false;

export function initAttr() {
  if (!IS_NATIVE || save.attr.done || !Capacitor.isPluginAvailable('BBAttr')) return;
  setTimeout(() => void run(), START_DELAY_MS);
}

const sleep = (s: number) => new Promise((r) => setTimeout(r, s * 1000));

function finish(props: Record<string, unknown>) {
  track('attr', { plat: PLATFORM, ...props });
  save.attr.done = true;
  commit();
}

/** A failed attempt: keep it for a later launch, or give up and report "no source". */
function failed(notReady: boolean): boolean {
  if (attrRetry(save.attr, Date.now(), notReady)) {
    commit();
    return true;
  }
  finish({ none: true });
  return false;
}

async function run() {
  if (running || save.attr.done || !analyticsEnabled()) return;
  running = true;
  try {
    if (PLATFORM === 'ios') await ios();
    else await android();
  } finally {
    running = false;
  }
}

function count() {
  if (!save.attr.first) save.attr.first = Date.now();
  save.attr.tries++;
}

async function android() {
  count();
  let r;
  try {
    r = await Native.get();
  } catch {
    return void failed(false);
  }
  const ref = typeof r.referrer === 'string' ? cutRef(r.referrer) : '';
  if (!ref) return finish({ none: true });
  finish({
    ref,
    ...(Number.isFinite(r.installTs) ? { it: r.installTs } : {}),
    ...(Number.isFinite(r.clickTs) ? { ct: r.clickTs } : {}),
  });
}

/**
 * iOS: a fresh token each attempt (valid 24 h), posted to Apple as plain text. Apple answers 404
 * while the attribution is not ready yet: asked again a few times now, then at later launches
 * within 24 hours of the first attempt.
 */
async function ios() {
  for (let i = 0; i <= ATTR_RETRY_S.length; i++) {
    if (i) await sleep(ATTR_RETRY_S[i - 1]);
    count();
    let token: string | undefined;
    try {
      token = (await Native.get()).token;
    } catch {
      return void failed(false);
    }
    // No token (simulator, or AdServices not available on this device): no source to find.
    if (!token) return finish({ none: true });
    let res;
    try {
      res = await CapacitorHttp.post({ url: APPLE_URL, headers: { 'Content-Type': 'text/plain' }, data: token, connectTimeout: 10_000, readTimeout: 10_000 });
    } catch {
      return void failed(false);
    }
    if (res.status === 200) {
      const body = typeof res.data === 'string' ? safeJson(res.data) : res.data;
      const asa = asaFields(body);
      return finish(asa && asa.attribution === true ? { asa } : { none: true });
    }
    if (res.status !== 404) return void failed(false);
    if (!failed(true)) return;
  }
}

function safeJson(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
