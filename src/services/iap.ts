import { NativePurchases, PURCHASE_TYPE, type Transaction } from '@capgo/native-purchases';
import { IS_ANDROID, IS_NATIVE, PRODUCTS, type ProductDef } from '../config.ts';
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
type GrantListener = (p: ProductDef) => void;
const grantListeners = new Set<GrantListener>();
export const onGrant = (f: GrantListener) => grantListeners.add(f);

export async function initIap() {
  if (!IS_NATIVE) return;
  try {
    await NativePurchases.configure({ autoFinishTransactions: false });
    await NativePurchases.addListener('transactionUpdated', (tx) => void handle(tx));
    const { products } = await NativePurchases.getProducts({
      productIdentifiers: PRODUCTS.map((p) => p.id),
      productType: PURCHASE_TYPE.INAPP,
    });
    for (const p of products) prices.set(p.identifier, p.priceString);
    ready = products.length > 0;
    const { transactions } = await NativePurchases.getUnfinishedTransactions();
    for (const tx of transactions) await handle(tx);
    await syncEntitlements();
  } catch (e) {
    console.warn('iap init failed', e);
  }
}

export function priceOf(id: string): string | null {
  if (!IS_NATIVE) return PRODUCTS.find((p) => p.id === id)?.fallbackPrice ?? null;
  return prices.get(id) ?? null;
}

export function storeReady() {
  return !IS_NATIVE || ready;
}

function grant(def: ProductDef) {
  if (def.kind === 'noads') save.noAds = true;
  if (def.coins) addCoins(def.coins);
  if (def.boosters) addBoosters(def.boosters);
  commit();
  grantListeners.forEach((f) => f(def));
}

async function handle(tx: Transaction) {
  const def = PRODUCTS.find((p) => p.id === tx.productIdentifier);
  if (!def || tx.verificationError) return;
  if (tx.revocationDate) {
    if (def.kind === 'noads') {
      save.noAds = false;
      commit();
    }
  } else if (!save.processedTx.includes(tx.transactionId)) {
    save.processedTx.push(tx.transactionId);
    if (save.processedTx.length > 200) save.processedTx.splice(0, save.processedTx.length - 200);
    grant(def);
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
  const noads = PRODUCTS.find((p) => p.kind === 'noads')!;
  const owned = purchases.some((p) => p.productIdentifier === noads.id && !p.revocationDate);
  if (owned !== save.noAds && owned) {
    save.noAds = true;
    commit();
  }
}

export type BuyResult = 'ok' | 'cancelled' | 'error';

export async function buy(id: string): Promise<BuyResult> {
  const def = PRODUCTS.find((p) => p.id === id);
  if (!def) return 'error';
  if (!IS_NATIVE) {
    // Browser preview: grant at once so the flow can be tried.
    grant(def);
    return 'ok';
  }
  try {
    const tx = await NativePurchases.purchaseProduct({
      productIdentifier: id,
      productType: PURCHASE_TYPE.INAPP,
      isConsumable: def.consumable,
      autoAcknowledgePurchases: false,
    });
    await handle(tx);
    return 'ok';
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).toLowerCase();
    return msg.includes('cancel') ? 'cancelled' : 'error';
  }
}

/** Required for the non-consumable "Remove ads" (Guideline 3.1.1). */
export type RestoreResult = 'ok' | 'none' | 'cancelled' | 'error';

/**
 * Asks the App Store for this Apple ID's purchases. 'cancelled' when the player closes the
 * sign-in sheet: the caller then says nothing (nothing was restored, even if "Remove ads" is
 * already active from the check at launch).
 */
export async function restore(): Promise<RestoreResult> {
  if (!IS_NATIVE) return save.noAds ? 'ok' : 'none';
  try {
    await NativePurchases.restorePurchases();
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).toLowerCase();
    console.warn(e);
    return msg.includes('cancel') ? 'cancelled' : 'error';
  }
  try {
    await syncEntitlements();
  } catch (e) {
    console.warn(e);
    return 'error';
  }
  return save.noAds ? 'ok' : 'none';
}
