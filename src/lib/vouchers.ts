import type { NusaDatabase, SupplyContract, Voucher } from './types';

const lockMap = new Map<string, Promise<unknown>>();

/**
 * In-process serializer for local/test mode.
 * In production Supabase mode, atomic row-level locking is enforced by Postgres RPC `redeem_voucher_atomic`.
 */
export async function withVoucherLock<T>(code: string, fn: () => Promise<T>): Promise<T> {
  const key = code.trim().toUpperCase();
  const prev = lockMap.get(key) || Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((res) => {
    release = res;
  });
  lockMap.set(key, prev.then(() => gate));
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (lockMap.get(key) === gate) lockMap.delete(key);
  }
}

export interface VoucherCartLine {
  sellerId: string;
  subtotalUsd: number;
  qtyKg: number;
}

export function computeDiscountForSeller(
  voucher: Pick<Voucher, 'discountType' | 'discountValue'>,
  eligibleSubtotalUsd: number
): number {
  const rawDisc =
    voucher.discountType === 'PERCENT'
      ? (eligibleSubtotalUsd * voucher.discountValue) / 100
      : voucher.discountValue;
  return Number(Math.min(eligibleSubtotalUsd * 0.9, Math.max(0, rawDisc)).toFixed(2));
}

export function evaluateVoucher(
  vouchers: Voucher[],
  rawCode: string,
  userId: string,
  subtotalUsd: number,
  totalQtyKg: number,
  sellerIdsInCart: string[],
  lines?: VoucherCartLine[]
): { ok: true; voucher: Voucher; discountUsd: number; eligibleSubtotalUsd: number } | { ok: false; error: string } {
  const code = rawCode.trim().toUpperCase();
  const v = vouchers.find((x) => x.code.toUpperCase() === code);
  if (!v || !v.active) return { ok: false, error: `Kode voucher "${code}" tidak ditemukan atau tidak aktif.` };
  if (new Date(v.expiresAt).getTime() < Date.now()) {
    return { ok: false, error: `Voucher "${code}" sudah kedaluwarsa.` };
  }
  if (sellerIdsInCart.length > 0 && !sellerIdsInCart.includes(v.sellerId)) {
    return { ok: false, error: `Voucher "${code}" hanya berlaku untuk produk dari ${v.sellerName}.` };
  }

  // Strictly scope eligible subtotal & quantity to THIS voucher's seller in multi-seller carts
  const sellerLines = lines?.filter((l) => l.sellerId === v.sellerId);
  const eligibleSubtotalUsd =
    sellerLines && sellerLines.length > 0
      ? sellerLines.reduce((s, l) => s + l.subtotalUsd, 0)
      : sellerIdsInCart.length === 1 && sellerIdsInCart[0] === v.sellerId
      ? subtotalUsd
      : sellerIdsInCart.length === 0
      ? subtotalUsd
      : 0;
  const eligibleQtyKg =
    sellerLines && sellerLines.length > 0
      ? sellerLines.reduce((s, l) => s + l.qtyKg, 0)
      : totalQtyKg;

  if (eligibleSubtotalUsd <= 0) {
    return { ok: false, error: `Voucher "${code}" hanya berlaku untuk produk dari ${v.sellerName}.` };
  }
  if (v.minQtyKg && eligibleQtyKg < v.minQtyKg) {
    return { ok: false, error: `Minimal pembelian produk ${v.sellerName} untuk voucher "${code}" adalah ${v.minQtyKg} kg.` };
  }
  if (v.usedCount >= v.maxUses) {
    return { ok: false, error: `Kuota voucher "${code}" sudah habis dipakai (${v.maxUses}/${v.maxUses}).` };
  }
  const uniqueUsers = new Set(v.redeemedUserIds);
  if (!uniqueUsers.has(userId) && uniqueUsers.size >= v.maxUsers) {
    return { ok: false, error: `Voucher "${code}" sudah mencapai batas maksimal ${v.maxUsers} pengguna.` };
  }
  const discountUsd = computeDiscountForSeller(v, eligibleSubtotalUsd);
  return { ok: true, voucher: v, discountUsd, eligibleSubtotalUsd };
}

export function redeemVoucherAtomic(db: NusaDatabase, code: string, userId: string): boolean {
  const v = (db.vouchers || []).find((x) => x.code.toUpperCase() === code.trim().toUpperCase());
  if (!v || !v.active || v.usedCount >= v.maxUses) return false;
  const unique = new Set(v.redeemedUserIds);
  if (!unique.has(userId) && unique.size >= v.maxUsers) return false;
  v.usedCount += 1;
  if (!v.redeemedUserIds.includes(userId)) v.redeemedUserIds.push(userId);
  return true;
}

/** Returns the active locked contract price for a buyer+batch pair, if remaining annual volume allows. */
export function findActiveContract(
  contracts: SupplyContract[] | undefined,
  buyerId: string,
  batchId: string,
  requestedKg = 0
): SupplyContract | undefined {
  if (!contracts || !buyerId) return undefined;
  const now = Date.now();
  return contracts.find((c) => {
    if (c.status !== 'ACTIVE' || c.buyerId !== buyerId || c.batchId !== batchId) return false;
    if (new Date(c.startDate).getTime() > now || new Date(c.endDate).getTime() < now) return false;
    const remaining = c.committedKgPerYear - (c.fulfilledKg ?? 0);
    return requestedKg > 0 ? remaining >= requestedKg : remaining > 0;
  });
}

/** Returns public sanitized active vouchers for a given seller (safe to call from Server Components). */
export function getActiveSellerVouchers(
  vouchers: Voucher[] | undefined,
  sellerId: string
): Voucher[] {
  if (!vouchers) return [];
  const nowMs = Date.now();
  return vouchers
    .filter(
      (v) =>
        v.sellerId === sellerId &&
        v.active &&
        v.usedCount < v.maxUses &&
        new Date(v.expiresAt).getTime() > nowMs
    )
    .map((v) => ({ ...v, redeemedUserIds: [] }));
}
