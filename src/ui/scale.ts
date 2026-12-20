// 1.3.0 device sizes (tuval "cihaz boyutları"). One design unit --p: on a phone the screen's width / 390
// (the approved 390-wide design, only the height changes); from 600 wide (tablets, a foldable's inner
// screen) the width / 600, so text, buttons, icons, tap areas and gaps all grow in proportion, with no
// column limit. The game is portrait only; a landscape or odd window (iPad's resizable windows) shows
// the portrait layout in the middle, at most 3/4 of the height wide.
const root = document.documentElement;

export function applyScale() {
  const w = window.innerWidth, h = window.innerHeight;
  // Wider than portrait: keep a portrait column in the middle.
  const appw = w > h * 0.85 ? Math.min(w, Math.round(h * 0.75)) : w;
  const p = appw < 600 ? appw / 390 : appw / 600;
  root.style.setProperty('--appw', `${appw}px`);
  root.style.setProperty('--p', `${p}px`);
  // Short phones (iPhone SE: 390 × 673 in design units): smaller logo, stop name and rows, the card fits.
  root.classList.toggle('short', h / p < 720);
  // Bags shelf: 2 columns on a phone, 3 on a tablet, 4 on a foldable's squarer inner screen.
  root.style.setProperty('--bagcols', appw < 600 ? '2' : h / appw < 1.3 ? '4' : '3');
  root.classList.toggle('wide', appw >= 600);
}

export function watchScale() {
  applyScale();
  window.addEventListener('resize', applyScale);
  window.visualViewport?.addEventListener('resize', applyScale);
}
