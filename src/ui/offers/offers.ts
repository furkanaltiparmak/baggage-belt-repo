// The 1.2.0 offers' markup (docs: tasarim-teklifler-1.2): the No-Ads Pack's shop card (a tap buys, as
// the shop's other rows) and its celebration, and the fail card's Rescue Pack. Only markup; ui.ts wires the buttons.
import './offers.css';
import { icon } from '../icons.ts';
import { num, t } from '../i18n.ts';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const boosters = () => `<span class="bs">${icon.crane}${icon.sorter}${icon.dock}</span>`;

export interface Pack { id: string; coins: number; boosters: number; price: string }

/** The pack's wide card at the top of the shop's Coins tab (and the Showcase's coin rows). */
export const plusCardHtml = (p: Pack) => `<button class="kzshop" data-buy="${p.id}">
  <span class="top"><span class="ic">${icon.noads}</span><span class="nm"><b>${esc(t('noAdsPlusTitle'))}</b><small>${esc(t('oneTime'))}</small></span><em>${esc(p.price)}</em></span>
  <span class="its"><span class="kzchip">${icon.noads}${esc(t('noAdsPlusShort'))}</span><span class="kzchip">${icon.coin}${num(p.coins)}</span><span class="kzchip">${boosters()}×${p.boosters}</span></span></button>`;

/** After the first purchase of the pack: a medal, "Ad-free!", and what came with it. */
export const plusCelebrationHtml = (p: Pack) => `<div class="hero kzcel"><span class="medal">${icon.noads}</span>
  <div class="ribbon gold">${esc(t('adFreeDone'))}</div><p>${esc(t('adFreeDoneSub'))}</p></div>
  <div class="panel"><div class="tiles"><div class="tile">${icon.coin}+${num(p.coins)}</div><div class="tile kzbst">${boosters()}×${p.boosters}</div></div>
  <button class="btn green" data-a="ok">${esc(t('next'))}</button></div>`;

/**
 * The fail card's Rescue Pack. `big`: no ad continue and too few coins, so the pack is the way on
 * (placed above the other buttons, its contents one per line and a full-width buy button).
 */
export function rescueCardHtml(p: Pack, big: boolean) {
  if (big) return `<div class="kzres big"><span class="hd"><b>${esc(t('rescueOffer'))}</b></span>
    <span class="its"><span class="kzchip">${icon.dock}${esc(t('rescueCont'))}</span><span class="kzchip">${icon.coin}${esc(t('coinPack', { n: num(p.coins) }))}</span><span class="kzchip">${boosters()}${esc(t('eachBooster', { n: p.boosters }))}</span></span>
    <button class="buyb" data-a="rescue">${esc(t('buy'))}<i>·</i>${esc(p.price)}</button></div>`;
  return `<button class="kzres" data-a="rescue"><span class="hd"><b>${esc(t('rescueOffer'))}</b><em>${esc(p.price)}</em></span>
    <span class="its"><span class="kzchip">${icon.dock}${esc(t('rescueCont'))}</span><span class="kzchip">${icon.coin}${num(p.coins)}</span><span class="kzchip">${boosters()}×${p.boosters}</span></span></button>`;
}
