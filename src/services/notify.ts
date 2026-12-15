import { registerPlugin } from '@capacitor/core';
import { IS_NATIVE } from '../config.ts';
import { track } from './analytics.ts';
import { buildPlan, type Note } from '../core/notifyPlan.ts';
import { dailyAvailable } from './economy.ts';
import { settings12 } from './live12.ts';
import { notifyRules } from './panel.ts';
import { commit, save } from './save.ts';

/**
 * Local notifications, with texts and hours set in the panel ("Bildirimler"): the daily gift (or,
 * once the player's daily puzzle is open, the puzzle's text in its place), "we miss you" and (1.2.0)
 * the evening streak reminder. The phone shows them itself; nothing is sent from a server. What is
 * set when is core/notifyPlan.ts; it is worked out again each time the game opens or goes to the
 * background, a daily gift is taken and a win first counts for the day's streak.
 *
 * Permission is asked the first time the player takes a daily gift (and from settings); turning
 * notifications off in the panel removes every one already set.
 */
interface NotifyPlugin {
  status(): Promise<{ display: 'granted' | 'denied' | 'prompt' }>;
  request(): Promise<{ granted: boolean }>;
  schedule(o: { items: { id: string; at: number; body: string; kind: string }[] }): Promise<{ count: number }>;
  cancelAll(): Promise<void>;
  addListener(ev: 'opened', fn: (d: { kind: string }) => void): Promise<{ remove: () => void }>;
}
const Native = registerPlugin<NotifyPlugin>('BBNotify');

/** Can this build show notifications at all (the iOS app; not the web preview)? */
export const notifySupported = () => IS_NATIVE;

let listening = false;
/** Starts listening for notification taps and sets this session's notifications. */
export function initNotify() {
  if (!IS_NATIVE) return;
  if (!listening) {
    listening = true;
    void Native.addListener('opened', ({ kind }) => track('notify', { k: kind || 'daily', act: 'open' })).catch(() => {});
  }
  void reschedule();
}

/** What the next days' notifications are, given today's state (the rules: core/notifyPlan.ts). */
export function plan(nowMs: number): Note[] {
  const p = settings12().puzzle;
  return buildPlan(notifyRules(), {
    giftWaiting: dailyAvailable(),
    puzzleOpen: p.on && save.level > p.from,
    streak: save.streak,
    streakOn: settings12().streakOn,
  }, nowMs);
}

/** Sets the notifications again from scratch (or removes them all when they are off). */
export async function reschedule() {
  if (!IS_NATIVE) return;
  try {
    if (save.notify !== 'on' || !notifyRules()) return void (await Native.cancelAll());
    const { display } = await Native.status();
    if (display !== 'granted') return void (await Native.cancelAll());
    await Native.schedule({ items: plan(Date.now()) });
  } catch {
    // Plugin missing (an older native build) or the phone refused: no notifications, nothing else changes.
  }
}

/**
 * Asks the phone for permission (after the game's own short explanation, ui.ts). Returns whether
 * notifications are on now; 'denied' when the player turned them off for the game in iOS settings.
 */
export async function askPermission(from: 'daily' | 'settings'): Promise<'on' | 'off' | 'denied'> {
  if (!IS_NATIVE) return 'off';
  try {
    const { display } = await Native.status();
    if (display === 'denied') {
      save.notify = 'off';
      commit();
      return 'denied';
    }
    const granted = display === 'granted' || (await Native.request()).granted;
    save.notify = granted ? 'on' : 'off';
    commit();
    track('notify', { k: from, act: granted ? 'perm' : 'deny' });
    await reschedule();
    return granted ? 'on' : 'off';
  } catch {
    return 'off';
  }
}

/** Turns notifications off from settings (the iOS permission stays as it is). */
export async function turnOff() {
  save.notify = 'off';
  commit();
  await reschedule();
}
