// The shop's "Showcase" tab (docs/tasarim/kozmetik-seti.md, "Keşif" 1, option A) and the "NEW" marks
// (5). Only markup and small helpers: the shop sheet itself (ui.ts showShop) wires the buttons.
import './shop.css';
import type { ShopItem } from '../../services/panel.ts';
import { featuredId, isLookKind, newLabel, unseenNew, type DiscoverRules } from '../../core/discover.ts';

export interface ShowcaseCtx {
  items: ShopItem[];
  rules: DiscoverRules;
  owns: (id: string) => boolean;
  inUse: (id: string) => boolean;
  /** The shop's own card for an item. */
  card: (it: ShopItem) => string;
  name: (id: string) => string;
  /** The coin pack rows, as the Coins tab draws them. */
  coinRows: string;
  /** Price button of the featured card (the shop's own look). */
  priceBtn: (it: ShopItem) => string;
  canTry: (id: string) => boolean;
  /** The item's big picture (a look: a small piece of the play screen). */
  art: (id: string) => string;
  tx: { featured: string; newLooks: string; newEffects: string; allLooks: string; seeAll: string; coins: string; allPacks: string; tryShort: string };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Featured card → new looks → new effects → all looks → two coin packs. (1.3.0: looks where themes were; no clips.) */
export function showcaseHtml(c: ShowcaseCtx): string {
  const on = c.items.filter((i) => i.on || c.owns(i.id));
  const fid = featuredId(c.rules.showcase, c.items, c.owns);
  const f = fid ? c.items.find((i) => i.id === fid) : undefined;
  const feat = f ? `<div class="kzfeat" data-item="${f.id}" role="group" aria-label="${esc(c.name(f.id))}">
      <div class="kzf-art">${c.art(f.id)}<span class="kzf-tag">${esc(c.tx.featured)}</span></div>
      <div class="kzf-foot"><b>${esc(c.name(f.id))}</b><span class="kzf-btns">${c.canTry(f.id) && !c.owns(f.id) ? `<button class="kzf-try" data-try="${f.id}">${esc(c.tx.tryShort)}</button>` : ''}${c.priceBtn(f)}</span></div>
    </div>` : '';
  const row = (title: string, list: ShopItem[], more = '') => list.length
    ? `<div class="kzsec"><h3 class="cs-sec">${esc(title)}</h3>${more}</div><div class="kzrow">${list.map(c.card).join('')}</div>` : '';
  const newOnes = on.filter((i) => i.isNew && i.id !== fid);
  return `${feat}
    ${row(c.tx.newLooks, newOnes.filter((i) => isLookKind(i.kind) && !c.owns(i.id)).slice(0, 8), `<button class="kzmore" data-tab-s="look">${esc(c.tx.seeAll)} <span class="chevt">›</span></button>`)}
    ${row(c.tx.newEffects, newOnes.filter((i) => !isLookKind(i.kind)))}
    ${row(c.tx.allLooks, on.filter((i) => isLookKind(i.kind) && !i.isNew && i.id !== fid), `<button class="kzmore" data-tab-s="look">${esc(c.tx.seeAll)} <span class="chevt">›</span></button>`)}
    <div class="kzsec"><h3 class="cs-sec">${esc(c.tx.coins)}</h3></div>
    <div class="shoplist">${c.coinRows}</div>
    <button class="link kzpacks" data-tab-s="coins">${esc(c.tx.allPacks)} <span class="chevt">›</span></button>`;
}

/** "NEW" on a card (newDot on, item new, not owned, within its days). */
export const isNewCard = (rules: DiscoverRules, it: ShopItem, seen: Record<string, number>, owns: (id: string) => boolean, today: number) =>
  newLabel(rules.newDot, it, seen, owns, today);

/** New items not seen yet, of the given kinds (the Shop tab's and the shop tabs' dots). */
export const unseen = (rules: DiscoverRules, items: ShopItem[], seen: Record<string, number>, owns: (id: string) => boolean, kinds?: string[]) =>
  unseenNew(rules.newDot, items.filter((i) => !kinds || kinds.includes(i.kind)), seen, owns);

/**
 * Marks a new card seen once at least half of it has stayed on screen for a second. Returns a stop
 * function (the sheet closing). `onSeen` gets the item id.
 */
export function watchSeen(root: HTMLElement, isNew: (id: string) => boolean, onSeen: (id: string) => void): () => void {
  const timers = new Map<Element, ReturnType<typeof setTimeout>>();
  const io = new IntersectionObserver((list) => {
    for (const e of list) {
      const id = (e.target as HTMLElement).dataset.item!;
      if (e.isIntersecting && e.intersectionRatio >= 0.5) {
        if (!timers.has(e.target)) timers.set(e.target, setTimeout(() => { timers.delete(e.target); io.unobserve(e.target); onSeen(id); }, 1000));
      } else {
        clearTimeout(timers.get(e.target));
        timers.delete(e.target);
      }
    }
  }, { threshold: [0, 0.5] });
  const scan = () => root.querySelectorAll<HTMLElement>('[data-item]').forEach((el) => { if (isNew(el.dataset.item!) && !el.dataset.seenW) { el.dataset.seenW = '1'; io.observe(el); } });
  scan();
  const mo = new MutationObserver(scan);
  mo.observe(root, { childList: true, subtree: true });
  return () => { mo.disconnect(); io.disconnect(); timers.forEach(clearTimeout); timers.clear(); };
}
