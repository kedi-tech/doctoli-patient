import { useSyncExternalStore } from 'react';

import { listVouchers, subscribeVouchers } from '@/api/data';
import type { CareVoucher } from '@doctoli/domain/care-voucher';

/** The member's care vouchers, kept in step with the mock store. */
/** The mock caches the array and replaces it only on change, so the snapshot is stable. */
export function useVouchers(): CareVoucher[] {
  return useSyncExternalStore(subscribeVouchers, listVouchers, listVouchers);
}
