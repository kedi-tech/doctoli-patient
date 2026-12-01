/**
 * Pops up the two moments where an order waits on the patient, wherever they
 * are in the app:
 *
 * - the quote, the moment the pharmacy sends it (it expires);
 * - the reception QR code and PIN, the moment the courier leaves, so it is
 *   already on screen when they knock.
 *
 * Each pops once per order per launch: if the patient swipes it away, they
 * reach it again from the order's tracking screen rather than having it thrown
 * back at them on every change in the mock's feed.
 */

import { usePathname, useRouter } from 'expo-router';
import { useEffect } from 'react';

import { patientApi, subscribeToMockChanges } from '@/api/client';
import type { PatientOrderView } from '@doctoli/domain/dto';
import { OrderStatus } from '@doctoli/domain/order';
import { OnboardingStage } from '@doctoli/domain/session';
import { useSession } from '@/hooks/use-session';

type Popup = 'quote' | 'reception';

const alreadyShown = new Set<string>();

function popupFor(order: PatientOrderView): Popup | null {
  if (order.status === OrderStatus.EN_COURS_DE_LIVRAISON) return 'reception';
  if (order.status === OrderStatus.EN_ATTENTE && order.quote && !order.quote.lockedAt) {
    return 'quote';
  }
  return null;
}

export function useOrderPopups() {
  const { session } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const signedIn =
    session?.stage === OnboardingStage.COMPLETE;

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;

    const check = async () => {
      const orders = await patientApi.listOrders().catch(() => []);
      if (cancelled) return;
      for (const order of orders) {
        const popup = popupFor(order);
        if (!popup) continue;
        const key = `${order.id}:${popup}`;
        if (alreadyShown.has(key)) continue;
        alreadyShown.add(key);
        // Already looking at it (opened from the tracking screen): nothing to do.
        if (pathname.endsWith(`/order/${order.id}/${popup}`)) return;
        router.push({
          pathname: popup === 'quote' ? '/order/[id]/quote' : '/order/[id]/reception',
          params: { id: order.id },
        });
        return;
      }
    };

    check();
    const unsubscribe = subscribeToMockChanges(check);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [signedIn, pathname, router]);
}
