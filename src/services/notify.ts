import { registerPlugin } from '@capacitor/core';
import { IS_NATIVE } from '../config.ts';
import { track } from './analytics.ts';
import { dailyAvailable } from './economy.ts';
import { notifyRules } from './panel.ts';
import { commit, save } from './save.ts';

/**
 * Local notifications (version 1.1): "your daily gift is ready" and "we miss you", with texts and
 * hours set in the panel ("Bildirimler"). The phone shows them itself; nothing is sent from a
 * server. They are worked out again each time the game opens or goes to the background:
 *
 * - daily gift: at the panel's hour, on each of the next days before the first "miss you" day
 *   (today too, when the gift is still waiting and the hour has not come yet);
 * - miss you: once on each of the panel's days (3 and 7 by default) after the last time the game
 *   was open, then nothing more until the game is opened again.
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

/** What the next days' notifications are, given today's state (exported for tests). */
export function plan(nowMs: number): { id: string; at: number; body: string; kind: string }[] {
  const rules = notifyRules();
  if (!rules) return [];
  const out: { id: string; at: number; body: string; kind: string }[] = [];
  const at = (days: number, hour: number) => {
    const d = new Date(nowMs);
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d.getTime();
  };
  const missDays = rules.missed?.days ?? [];
  if (rules.daily) {
    const until = missDays.length ? missDays[0] : 3;
    for (let day = 0; day < until; day++) {
      if (day === 0 && !dailyAvailable()) continue;
      const t = at(day, rules.daily.hour);
      if (t > nowMs + 60_000) out.push({ id: `daily-${day}`, at: t, body: rules.daily.text, kind: 'daily' });
    }
  }
  if (rules.missed) for (const day of missDays) out.push({ id: `missed-${day}`, at: at(day, rules.missed.hour), body: rules.missed.text, kind: 'missed' });
  return out;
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
