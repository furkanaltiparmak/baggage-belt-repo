import { Capacitor, registerPlugin } from '@capacitor/core';
import { save } from './save.ts';

/** All sounds are synthesised with Web Audio: no audio files, no licensing questions. */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** Why sound is held off right now: an ad on screen, the app in the background. Each ends on its own. */
export type MuteReason = 'ad' | 'background';
const muteReasons = new Set<MuteReason>();

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    // Loud enough to hear at a middle phone volume (was 0.55, ~5 dB quieter). A limiter after
    // it keeps sounds that land together (combo + coins + departure) from clipping.
    master = ctx.createGain();
    master.gain.value = 1;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -8;
    limit.knee.value = 6;
    limit.ratio.value = 12;
    limit.attack.value = 0.003;
    limit.release.value = 0.15;
    master.connect(limit).connect(ctx.destination);
    // iOS can stop the context on its own ("interrupted"), e.g. when an ad or a call takes the
    // audio session. Bring it back as soon as that happens, unless we muted it on purpose.
    ctx.onstatechange = () => {
      if (!quiet() && ctx && ctx.state !== 'running' && ctx.state !== 'closed') resumeSoon();
    };
  }
  if (quiet()) {
    if (ctx.state === 'running') void ctx.suspend().catch(() => {});
  } else if (ctx.state !== 'running') void ctx.resume().catch(() => {});
  if (save.music && !quiet()) setMusic(true);
}

/**
 * Native helper BBAudio (iOS gorev/muzik-ios, Android gorev/muzik-android): `state()` says whether
 * another app is playing sound (`other`) and, on Android, whether the ringer is on silent or vibrate
 * (`silent`; always false on iOS, where the .ambient audio session obeys the silent switch itself).
 * Android counts the game's own sound as "other", so it is asked before the game makes any: at
 * launch and when the app comes back to the front.
 */
interface AudioPlugin {
  state(): Promise<{ other?: boolean; silent?: boolean }>;
}
const Native = registerPlugin<AudioPlugin>('BBAudio');

/** Music held off: another app is playing, or the Android ringer is silent. Sound effects still play. */
let musicHold = false;
/** A state() question is out: no music until it is answered. */
let asking = false;

/** Asks BBAudio; null without the plugin (web, an older app). */
async function askNative(): Promise<{ other: boolean; silent: boolean } | null> {
  if (!Capacitor.isNativePlatform()) return null;
  asking = true;
  try {
    const s = await Native.state();
    return { other: !!s?.other, silent: !!s?.silent };
  } catch {
    return null;
  } finally {
    asking = false;
  }
}

/**
 * Music from launch, not from the first tap: with music (and sound) on in the settings, no other app
 * playing and, on Android, the ringer not on silent or vibrate. Otherwise only the sound effects play
 * (from the first tap, as before). Without the plugin nothing changes: music from the first tap.
 * Where the web view still wants a tap before audio (the context stays suspended), the music's note
 * timer is stopped again and the first tap starts it (unlockAudio, ui.ts).
 */
export async function startAudioAtLaunch() {
  const st = await askNative();
  musicHold = !!st && (st.other || st.silent);
  if (!st) return;
  if (musicHold) return setMusic(false);
  if (!save.sound || !save.music || quiet()) return;
  if (ctx) return setMusic(true); // a tap came first
  unlockAudio();
  setTimeout(() => {
    if (ctx && ctx.state !== 'running') setMusic(false);
  }, 800);
}

/** Back in front: ask again before the music comes back (another app may have started or stopped). */
async function recheckFront() {
  const st = await askNative();
  musicHold = !!st && (st.other || st.silent);
  setMusic(save.music && !quiet());
}

let retry: ReturnType<typeof setTimeout> | null = null;
/** Resume now and retry a few times: right after an ad iOS may refuse the first attempt. */
function resumeSoon(tries = 4) {
  if (!ctx || quiet()) return;
  if (retry) clearTimeout(retry);
  void ctx.resume().catch(() => {});
  if (tries > 0) retry = setTimeout(() => ctx && ctx.state !== 'running' && resumeSoon(tries - 1), 400);
}

/**
 * Nothing to play: muted on purpose (an ad, the background) or sound turned off in the settings.
 * Then the audio context is suspended, so the audio hardware can sleep instead of playing silence.
 */
const quiet = () => muteReasons.size > 0 || !save.sound;

/** After the sound / music switches change: suspend or resume, start or stop the music. */
export function refreshAudio() {
  if (!ctx) return;
  if (quiet()) {
    if (retry) clearTimeout(retry);
    void ctx.suspend().catch(() => {});
  } else resumeSoon();
  setMusic(save.sound && save.music);
}

/**
 * Muted while an ad plays or the app is in the background. The two are kept apart: coming back from
 * the background during an ad does not bring the sound back before the ad ends, nor the other way
 * round; sound returns once neither holds. The music's note timer stops too (it woke the phone about
 * 11 times a second for nothing) and starts again after.
 */
export function setMuted(m: boolean, why: MuteReason) {
  if (m) muteReasons.add(why);
  else muteReasons.delete(why);
  // Coming back to the front: no music until BBAudio has answered (recheckFront starts it).
  if (!m && why === 'background' && Capacitor.isNativePlatform()) {
    asking = true;
    void recheckFront();
  }
  if (!ctx) return;
  if (quiet()) {
    if (retry) clearTimeout(retry);
    void ctx.suspend().catch(() => {});
  } else resumeSoon();
  setMusic(save.music && !quiet());
}

function ready() {
  return ctx && master && !quiet();
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.3, delay = 0, slideTo?: number) {
  if (!ready()) return;
  const t = ctx!.currentTime + delay;
  const o = ctx!.createOscillator();
  const g = ctx!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur: number, vol = 0.2, from = 800, to = 3000, delay = 0) {
  if (!ready()) return;
  const t = ctx!.currentTime + delay;
  const len = Math.floor(ctx!.sampleRate * dur);
  const buf = ctx!.createBuffer(1, len, ctx!.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx!.createBufferSource();
  src.buffer = buf;
  const f = ctx!.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx!.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master!);
  src.start(t);
}

export const sfx = {
  tap: () => tone(520, 0.08, 'triangle', 0.25, 0, 700),
  ui: () => tone(660, 0.06, 'sine', 0.2),
  blocked: () => {
    tone(160, 0.14, 'square', 0.12);
    tone(130, 0.16, 'square', 0.1, 0.07);
  },
  board: (seat: number) => tone([620, 740, 880][seat] ?? 880, 0.11, 'sine', 0.28, 0, ([620, 740, 880][seat] ?? 880) * 1.25),
  full: () => {
    tone(880, 0.1, 'triangle', 0.22);
    tone(1175, 0.16, 'triangle', 0.22, 0.07);
  },
  depart: () => noise(0.45, 0.16, 500, 2400),
  drop: () => tone(240, 0.09, 'sine', 0.18, 0, 140),
  coin: () => {
    tone(1320, 0.08, 'square', 0.08);
    tone(1760, 0.14, 'square', 0.08, 0.06);
  },
  plane: () => noise(1.4, 0.18, 300, 1800),
  booster: () => {
    tone(440, 0.12, 'triangle', 0.2, 0, 880);
    tone(880, 0.2, 'sine', 0.2, 0.1, 1320);
  },
  combo: (n: number) => {
    const base = 523 * Math.pow(2, Math.min(n - 2, 7) / 12);
    tone(base, 0.12, 'triangle', 0.22);
    tone(base * 1.5, 0.18, 'triangle', 0.18, 0.08);
  },
  unlock: () => {
    tone(1568, 0.06, 'square', 0.08);
    tone(2093, 0.12, 'triangle', 0.16, 0.05);
  },
  star: (i: number) => tone([880, 1109, 1319][i] ?? 1319, 0.22, 'triangle', 0.22),
  build: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.2, i * 0.07)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.24, i * 0.11)),
  fail: () => [392, 330, 262].forEach((f, i) => tone(f, 0.28, 'sine', 0.22, i * 0.16)),
};

// ---------------------------------------------------------------- music
// A soft, generated loop (no audio files): plucked chords over a slow bass, 92 bpm.
let musicTimer: ReturnType<typeof setInterval> | null = null;
let musicGain: GainNode | null = null;
let nextNoteAt = 0;
let step = 0;
const CHORDS = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 392.0], // G
];
const SIXTEENTH = 60 / 92 / 4;

function pluck(freq: number, at: number, dur: number, vol: number, type: OscillatorType) {
  const o = ctx!.createOscillator();
  const g = ctx!.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(musicGain!);
  o.start(at);
  o.stop(at + dur + 0.05);
}

function schedule() {
  if (!ctx || !musicGain) return;
  // After a pause the clock may have moved on: restart from now instead of firing missed notes.
  if (nextNoteAt < ctx.currentTime - 0.1) nextNoteAt = ctx.currentTime + 0.05;
  while (nextNoteAt < ctx.currentTime + 0.25) {
    const bar = Math.floor(step / 16) % CHORDS.length;
    const chord = CHORDS[bar];
    const s16 = step % 16;
    if (s16 === 0 || s16 === 10) pluck(chord[0] / 2, nextNoteAt, 0.9, 0.5, 'sine');
    const pattern = [0, -1, 2, -1, 1, -1, 3, 2, -1, 1, -1, 2, 3, -1, 1, -1];
    const n = pattern[s16];
    if (n >= 0) pluck(chord[n] * 2, nextNoteAt, 0.35, 0.16, 'triangle');
    nextNoteAt += SIXTEENTH;
    step++;
  }
}

export function setMusic(on: boolean) {
  if (musicHold || asking) on = false;
  if (on && !musicTimer && ctx && master) {
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.18;
    musicGain.connect(master);
    nextNoteAt = ctx.currentTime + 0.1;
    musicTimer = setInterval(schedule, 90);
  } else if (!on && musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
    musicGain?.disconnect();
    musicGain = null;
  }
}
