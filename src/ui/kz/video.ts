// Short silent loops of the 1.2.0 cosmetics (shop showcase, effect cards, the theme gift). They ship with
// the app (H.264 mp4, src/ui/kz/media) and play only while at least half on screen: paused when scrolled
// away, when their sheet closes (the element leaves the page) and while the app is in the background.
// With reduced motion, or when a clip cannot load, the poster stays. A clip started with a number of
// plays (the Showcase's featured theme) goes back to its poster after them; `replayClips` plays it again.
import vipV from './media/theme-vip.mp4';
import vipP from './media/theme-vip.jpg';
import istanbulV from './media/theme-istanbul.mp4';
import istanbulP from './media/theme-istanbul.jpg';
import parisV from './media/theme-paris.mp4';
import parisP from './media/theme-paris.jpg';
import amsterdamV from './media/theme-amsterdam.mp4';
import amsterdamP from './media/theme-amsterdam.jpg';
import cappadociaV from './media/theme-cappadocia.mp4';
import cappadociaP from './media/theme-cappadocia.jpg';
import { isV3 } from '../../game/v3/svg.ts';
import type { ThemeId } from '../../game/themes.ts';

/** Clip and poster of an item ("theme:vip"), when it has one. */
export const KZ_CLIPS: Record<string, { src: string; poster: string }> = {
  'theme:vip': { src: vipV, poster: vipP },
  'theme:istanbul': { src: istanbulV, poster: istanbulP },
  'theme:paris': { src: parisV, poster: parisP },
  'theme:amsterdam': { src: amsterdamV, poster: amsterdamP },
  'theme:cappadocia': { src: cappadociaV, poster: cappadociaP },
};

const REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Markup of an item's clip (poster only when `play` is false). Start it with `startClips`. */
export function clipHtml(id: string, play = true, cls = 'kzclip'): string {
  const c = KZ_CLIPS[id];
  // A theme redrawn for the board (game/v3) no longer looks like its clip: its shop picture shows instead.
  if (!c || (id.startsWith('theme:') && isV3(id.slice(6) as ThemeId))) return '';
  if (!play || REDUCED) return `<img class="${cls}" src="${c.poster}" alt="">`;
  return `<video class="${cls}" data-clip="${c.src}" poster="${c.poster}" muted playsinline loop preload="none" disablepictureinpicture aria-hidden="true"></video>`;
}

let io: IntersectionObserver | null = null;
const live = new Set<HTMLVideoElement>();

function play(v: HTMLVideoElement) {
  if (document.hidden || !v.isConnected || v.dataset.hold || v.dataset.done) return;
  if (!v.src) v.src = v.dataset.clip!;
  v.play().catch(() => {});
}

function observer() {
  if (io) return io;
  io = new IntersectionObserver((list) => {
    for (const e of list) {
      const v = e.target as HTMLVideoElement;
      if (!v.isConnected) { io!.unobserve(v); live.delete(v); continue; }
      if (e.isIntersecting && e.intersectionRatio >= 0.5 && !v.dataset.hold) play(v);
      else v.pause();
    }
  }, { threshold: [0, 0.5, 1] });
  document.addEventListener('visibilitychange', () => {
    for (const v of [...live]) {
      if (!v.isConnected) { io!.unobserve(v); live.delete(v); continue; }
      if (document.hidden) v.pause();
    }
    // Back in front: the observer only calls again on a change, so look at what is on screen now.
    if (!document.hidden) for (const v of live) { io!.unobserve(v); io!.observe(v); }
  });
  return io;
}

/** Plays so far of each clip with a number of plays. */
const plays = new WeakMap<HTMLVideoElement, number>();

/**
 * Starts the clips inside `root` (each once). `times`: how many times each plays through before it
 * stops on its poster (0: on and on).
 */
export function startClips(root: ParentNode, times = 0) {
  root.querySelectorAll<HTMLVideoElement>('video[data-clip]:not([data-on])').forEach((v) => {
    v.dataset.on = '1';
    if (times > 0) {
      v.loop = false;
      plays.set(v, 0);
      v.addEventListener('ended', () => {
        const n = (plays.get(v) ?? 0) + 1;
        plays.set(v, n);
        if (n < times) {
          v.currentTime = 0;
          play(v);
        } else {
          // Back to the poster, and the decoder lets go of the clip.
          v.dataset.done = '1';
          v.removeAttribute('src');
          v.load();
        }
      });
    }
    // A clip that cannot play (no decoder, missing file) keeps its poster.
    v.addEventListener('error', () => v.removeAttribute('src'), { once: true });
    live.add(v);
    observer().observe(v);
  });
}

/** Pauses every clip inside `root` (a sheet about to close). */
export function stopClips(root: ParentNode) {
  root.querySelectorAll<HTMLVideoElement>('video[data-clip]').forEach((v) => { v.pause(); io?.unobserve(v); live.delete(v); });
}

/** Holds the clips inside `root` while another sheet covers them (on), and lets them go on again (off). */
export function holdClips(root: ParentNode, on: boolean) {
  root.querySelectorAll<HTMLVideoElement>('video[data-on]').forEach((v) => {
    if (on) {
      v.dataset.hold = '1';
      v.pause();
    } else {
      delete v.dataset.hold;
      // The observer only calls again on a change: look again at whether it is on screen.
      if (live.has(v)) { io?.unobserve(v); io?.observe(v); }
    }
  });
}

/** Plays again the clips inside `root` that stopped after their number of plays (when on screen). */
export function replayClips(root: ParentNode) {
  root.querySelectorAll<HTMLVideoElement>('video[data-done]').forEach((v) => {
    delete v.dataset.done;
    plays.set(v, 0);
    if (live.has(v)) { io?.unobserve(v); io?.observe(v); }
  });
}
