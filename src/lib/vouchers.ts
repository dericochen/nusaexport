import type { NusaDatabase, SupplyContract, Voucher } from './types';

const lockMap = new Map<string, Promise<unknown>>();

/**
 * Serializes voucher checks/redemptions per code so two concurrent checkouts
 * cannot both claim the last remaining use (race-condition protection).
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

export function evaluateVoucher(
  vouchers: Voucher[],
  rawCode: string,
  userId: string,
  subtotalUsd: number,
  totalQtyKg: number,
  sellerIdsInCart: string[]
): { ok: true; voucher: Voucher; discountUsd: number } | { ok: false; error: string } {
  const code = rawCode.trim().toUpperCase();
  const v = vouchers.find((x) => x.code.toUpperCase() === code);
  if (!v || !v.active) return { ok: false, error: `Kode voucher "${code}" tidak ditemukan atau tidak aktif.` };
  if (new Date(v.expiresAt).getTime() < Date.now()) {
    return { ok: false, error: `Voucher "${code}" sudah kedaluwarsa.` };
  }
  if (sellerIdsInCart.length > 0 && !sellerIdsInCart.includes(v.sellerId)) {
    return { ok: false, error: `Voucher "${code}" hanya berlaku untuk produk dari ${v.sellerName}.` };
  }
  if (v.minQtyKg && totalQtyKg < v.minQtyKg) {
    return { ok: false, error: `Minimal pembelian untuk voucher "${code}" adalah ${v.minQtyKg} kg.` };
  }
  if (v.usedCount >= v.maxUses) {
    return { ok: false, error: `Kuota voucher "${code}" sudah habis dipakai (${v.maxUses}/${v.maxUses}).` };
  }
  const uniqueUsers = new Set(v.redeemedUserIds);
  if (!uniqueUsers.has(userId) && uniqueUsers.size >= v.maxUsers) {
    return { ok: false, error: `Voucher "${code}" sudah mencapai batas maksimal ${v.maxUsers} pengguna.` };
  }
  const rawDisc =
    v.discountType === 'PERCENT' ? (subtotalUsd * v.discountValue) / 100 : v.discountValue;
  const discountUsd = Number(Math.min(subtotalUsd * 0.9, Math.max(0, rawDisc)).toFixed(2));
  return { ok: true, voucher: v, discountUsd };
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

/** Returns the active locked contract price for a buyer+batch pair, if any. */
export function findActiveContract(
  contracts: SupplyContract[] | undefined,
  buyerId: string,
  batchId: string
): SupplyContract | undefined {
  if (!contracts || !buyerId) return undefined;
  const now = Date.now();
  return contracts.find(
    (c) =>
      c.status === 'ACTIVE' &&
      c.buyerId === buyerId &&
      c.batchId === batchId &&
      new Date(c.startDate).getTime() <= now &&
      new Date(c.endDate).getTime() >= now
  );
}
