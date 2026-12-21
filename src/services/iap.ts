import { NativePurchases, PURCHASE_TYPE, type Transaction } from '@capgo/native-purchases';
import { IS_ANDROID, IS_NATIVE, NOADS, NOADS_PLUS, PRODUCTS, type ProductDef } from '../config.ts';
import { plusContents, type TxSource } from '../core/revenue.ts';
import { starterContents } from '../core/starter.ts';
import { grantLook } from '../core/cosmetics.ts';
import { starterLookCoins, starterOwnsLook } from './starter.ts';
import { addBoosters, addCoins } from './economy.ts';
import { commit, flush, save } from './save.ts';

/**
 * StoreKit 2 (iOS) and Google Play Billing (Android) through @capgo/native-purchases. Transactions
 * are finished only after the reward is granted and saved, so a purchase interrupted by a crash is
 * delivered on the next launch. All digital goods are sold through the store's own in-app purchase
 * only (Apple Guideline 3.1.1, Google Play payments policy). On Android a consumable must also be
 * consumed, or it cannot be bought again; a purchase not acknowledged in 3 days is refunded.
 */
const prices = new Map<string, string>();
let ready = false;
/** `goods`: the purchase's coins and boosters came with it (false: only ad-free play, see grant). */
type GrantListener = (p: ProductDef, goods: boolean) => void;
const grantListeners = new Set<GrantListener>();
/** A purchase the player started is waiting for the store (its product id): a report of it on the listener is that purchase. */
let buying: string | null = null;
/** A restore is running: what the store reports now is an old purchase. */
let restoring = false;
const adFree = (def: ProductDef) => def.kind === 'noads' || def.kind === 'noadsplus';
export const onGrant = (f: GrantListener) => grantListeners.add(f);

export async function initIap() {
  if (!IS_NATIVE) return;
  try {
    await NativePurchases.configure({ autoFinishTransactions: false });
    await NativePurchases.addListener('transactionUpdated', (tx) =>
      void handle(tx, restoring ? 'restore' : buying === tx.productIdentifier ? 'buy' : 'update'));
    const { products } = await NativePurchases.getProducts({
      productIdentifiers: PRODUCTS.map((p) => p.id),
      productType: PURCHASE_TYPE.INAPP,
    });
    for (const p of products) prices.set(p.identifier, p.priceString);
    ready = products.length > 0;
    const { transactions } = await NativePurchases.getUnfinishedTransactions();
    for (const tx of transactions) await handle(tx, 'unfinished');
    await syncEntitlements();
  } catch (e) {
    console.warn('iap init failed', e);
  }
}

export function priceOf(id: string): string | null {
  if (!IS_NATIVE) return PRODUCTS.find((p) => p.id === id)?.fallbackPrice ?? null;
  return prices.get(id) ?? null;
}

/**
 * "Remove ads" and "No ads plus" are offered only to a player who has neither (and when the store
 * knows the price): an ad-free player is never shown the pack.
 */
export function adFreeOffered(which: 'noads' | 'noadsplus'): boolean {
  return !save.noAds && !!priceOf((which === 'noads' ? NOADS : NOADS_PLUS).id);
}

export function storeReady() {
  return !IS_NATIVE || ready;
}

/**
 * Gives what a purchase holds. "No ads plus" gives its coins and boosters only once per player and
 * only for a purchase made now (core/revenue.ts plusContents); otherwise only the ad-free play.
 */
function grant(def: ProductDef, source: TxSource, purchasedAt = Date.now()) {
  if (def.kind === 'starter') return grantStarter(def, source);
  let goods = true;
  if (def.kind === 'noadsplus') {
    goods = plusContents(source, purchasedAt, Date.now(), save.plusGranted);
    if (goods) save.plusGranted = true;
  }
  if (adFree(def)) save.noAds = true;
  if (goods && def.coins) addCoins(def.coins);
  if (goods && def.boosters) addBoosters(def.boosters);
  commit();
  if (goods || source !== 'restore') grantListeners.forEach((f) => f(def, goods));
}

/**
 * The starter pack (core/starter.ts starterContents): its coins, boosters and look once per player; a look
 * already owned comes as its coin value. A restore or a second report of it gives nothing.
 */
function grantStarter(def: ProductDef, source: TxSource) {
  const c = starterContents(source, save.starter.granted, starterOwnsLook(), starterLookCoins());
  if (!c) return;
  save.starter = { ...save.starter, granted: true };
  addCoins(c.coins);
  addBoosters(c.boosters);
  if (c.look) save.owned = grantLook(save.owned, c.look);
  commit();
  grantListeners.forEach((f) => f(def, true));
}

async function handle(tx: Transaction, source: TxSource) {
  const def = PRODUCTS.find((p) => p.id === tx.productIdentifier);
  if (!def || tx.verificationError) return;
  if (tx.revocationDate) {
    if (adFree(def)) {
      save.noAds = false;
      commit();
    }
  } else if (!save.processedTx.includes(tx.transactionId)) {
    save.processedTx.push(tx.transactionId);
    if (save.processedTx.length > 200) save.processedTx.splice(0, save.processedTx.length - 200);
    grant(def, source, Date.parse(tx.purchaseDate));
    await flush();
  }
  await finish(tx, def);
}

/** Ends a delivered purchase: consumed (Android coin packs) or finished / acknowledged. */
async function finish(tx: Transaction, def: ProductDef) {
  if (IS_ANDROID && def.consumable && !tx.revocationDate && tx.purchaseToken) {
    await NativePurchases.consumePurchase({ purchaseToken: tx.purchaseToken }).catch(() => {});
  } else {
    await NativePurchases.finishTransaction({ transactionId: tx.transactionId }).catch(() => {});
  }
}

async function syncEntitlements() {
  const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP, onlyCurrentEntitlements: true });
  // Either "Remove ads" or "No ads plus" (only the ad-free play: its coins came with the purchase).
  const ids = PRODUCTS.filter(adFree).map((p) => p.id);
  const owned = purchases.some((p) => ids.includes(p.productIdentifier) && !p.revocationDate);
  if (owned !== save.noAds && owned) {
    save.noAds = true;
    commit();
  }
}

export type BuyResult = 'ok' | 'cancelled' | 'error';

export async function buy(id: string): Promise<BuyResult> {
  const def = PRODUCTS.find((p) => p.id === id);
  if (!def) return 'error';
  // Never sell ad-free play twice (a stale button, a double tap).
  if (adFree(def) && save.noAds) return 'cancelled';
  if (!IS_NATIVE) {
    // Browser preview: grant at once so the flow can be tried.
    grant(def, 'buy');
    return 'ok';
  }
  buying = id;
  try {
    const tx = await NativePurchases.purchaseProduct({
      productIdentifier: id,
      productType: PURCHASE_TYPE.INAPP,
      isConsumable: def.consumable,
      autoAcknowledgePurchases: false,
    });
    await handle(tx, 'buy');
    return 'ok';
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).toLowerCase();
    return msg.includes('cancel') ? 'cancelled' : 'error';
  } finally {
    buying = null;
  }
}

/** Required for the non-consumables "Remove ads" and "No ads plus" (Guideline 3.1.1). */
export type RestoreResult = 'ok' | 'none' | 'cancelled' | 'error';

/**
 * Asks the App Store for this Apple ID's purchases. 'cancelled' when the player closes the
 * sign-in sheet: the caller then says nothing (nothing was restored, even if "Remove ads" is
 * already active from the check at launch).
 */
export async function restore(): Promise<RestoreResult> {
  if (!IS_NATIVE) return save.noAds ? 'ok' : 'none';
  restoring = true;
  try {
    await NativePurchases.restorePurchases();
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).toLowerCase();
    console.warn(e);
    return msg.includes('cancel') ? 'cancelled' : 'error';
  } finally {
    // Reports the store sends right after the restore are part of it too.
    setTimeout(() => (restoring = false), 3000);
  }
  try {
    await syncEntitlements();
  } catch (e) {
    console.warn(e);
    return 'error';
  }
  return save.noAds ? 'ok' : 'none';
}
