/**
 * The sans-ordonnance basket.
 *
 * Kept in module state rather than in a screen, because two screens own it
 * now: the catalogue adds to it and the cart edits it, and they sit in
 * different route groups — the catalogue is a tab, the cart is a pushed
 * screen. Passing it back and forth through route params would mean the two
 * copies could disagree, which for a basket means a patient paying for a line
 * they thought they had removed.
 *
 * It is deliberately *not* persisted. A basket is a few taps to rebuild, and
 * restoring yesterday's one on launch is how someone ends up ordering
 * medicines twice.
 */

import { useCallback, useSyncExternalStore } from 'react';

/** Catalogue item id → quantity. Items at zero are removed, never kept at 0. */
export type Basket = Readonly<Record<string, number>>;

const EMPTY: Basket = {};

let basket: Basket = EMPTY;
const subscribers = new Set<() => void>();

function emit(): void {
  subscribers.forEach((notify) => notify());
}

function subscribe(notify: () => void): () => void {
  subscribers.add(notify);
  return () => {
    subscribers.delete(notify);
  };
}

/** Static web renders have no basket yet; the same empty object keeps the
 *  server and first client snapshot identical. */
function serverSnapshot(): Basket {
  return EMPTY;
}

export function basketCount(basket: Basket): number {
  return Object.values(basket).reduce((total, quantity) => total + quantity, 0);
}

export function useBasket() {
  const current = useSyncExternalStore(subscribe, () => basket, serverSnapshot);

  const setQuantity = useCallback((itemId: string, quantity: number) => {
    const next = { ...basket };
    if (quantity <= 0) delete next[itemId];
    else next[itemId] = quantity;
    basket = next;
    emit();
  }, []);

  const add = useCallback(
    (itemId: string) => setQuantity(itemId, (basket[itemId] ?? 0) + 1),
    [setQuantity],
  );

  const remove = useCallback(
    (itemId: string) => setQuantity(itemId, (basket[itemId] ?? 0) - 1),
    [setQuantity],
  );

  const clear = useCallback(() => {
    basket = EMPTY;
    emit();
  }, []);

  return { basket: current, count: basketCount(current), add, remove, setQuantity, clear };
}
