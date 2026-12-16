/**
 * A tap at the very edge of a button that shrinks or sinks while pressed (:active scale/translate in
 * style.css) still reaches that button. The browser takes the click's target from where the finger
 * lifts, tested against the pressed (smaller) box: a tap within 2–3 px of the edge, or on a .btn's top
 * band, landed on the bar behind it and did nothing (seen on Android at the tab bar's bottom edge).
 *
 * At press the tapped control is remembered. If the click then goes to something round it (an
 * ancestor or a neighbour) while the finger lifted inside the control's own, unpressed box, that click
 * is stopped and the control is clicked instead. A finger that slid off the control still clicks
 * nothing, as before.
 */
const TAPPABLE = 'button, a[href], [role="button"], [data-a], [data-go], [data-tab], [data-tab-s], [data-item], [data-lv], [data-b]';

let pressed: HTMLElement | null = null;
let upX = 0;
let upY = 0;

export function initPressHit() {
  window.addEventListener('pointerdown', (e) => {
    pressed = e.isPrimary ? ((e.target as Element | null)?.closest?.(TAPPABLE) as HTMLElement | null) : null;
  }, { capture: true, passive: true });
  // A press that turned into a scroll clicks nothing.
  window.addEventListener('pointercancel', () => (pressed = null), { capture: true, passive: true });
  window.addEventListener('pointerup', (e) => {
    upX = e.clientX;
    upY = e.clientY;
  }, { capture: true, passive: true });
  window.addEventListener('click', (e) => {
    const el = pressed;
    pressed = null;
    const target = e.target as Node | null;
    // (detail 0: a click from the keyboard or a script, not a tap.)
    if (!el || !el.isConnected || !target || el.contains(target) || !e.isTrusted || e.detail === 0) return;
    // The control's own box, without its pressed transform (:active may still be on at this point).
    const was = el.style.transform;
    el.style.transform = 'none';
    const r = el.getBoundingClientRect();
    el.style.transform = was;
    if (upX < r.left || upX > r.right || upY < r.top || upY > r.bottom) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (!(el as HTMLButtonElement).disabled) el.click();
  }, { capture: true });
}
