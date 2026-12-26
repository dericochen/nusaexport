'use client';

import React from 'react';
import type {
  AgentRun,
  FxRate,
  HarvestLot,
  Partnership,
  ProcessedBatch,
  ProductReview,
  PublicUser,
  PurchaseOrder,
  Role,
  SupplyContract,
  Voucher,
} from '@/lib/types';

export interface AppState {
  currentUser: PublicUser | null;
  users: PublicUser[];
  partnerships: Partnership[];
  harvestLots: HarvestLot[];
  processedBatches: ProcessedBatch[];
  purchaseOrders: PurchaseOrder[];
  agentRuns: AgentRun[];
  reviews?: ProductReview[];
  vouchers?: Voucher[];
  contracts?: SupplyContract[];
  fx: FxRate;
  storageMode: 'supabase' | 'local';
}

export function formatKg(val: number) {
  return `${val.toLocaleString('id-ID')} kg`;
}

export function formatUsd(val: number) {
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatIdr(val: number) {
  return `Rp${Math.round(val).toLocaleString('id-ID')}`;
}

export function roleLabel(role: Role): string {
  if (role === 'farmer' || role === 'supplier') return 'Seller (Penjual)';
  if (role === 'exporter') return 'Seller (Eksportir)';
  if (role === 'buyer') return 'Buyer (Pembeli)';
  return 'Admin';
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    NEW: { label: 'Akun Baru', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    VERIFIED: { label: 'Terverifikasi', cls: 'bg-accent-soft text-accent border-accent/20' },
    SUSPENDED: { label: 'Nonaktif', cls: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]' },
    PENDING: { label: 'Menunggu', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    APPROVED: { label: 'Bermitra', cls: 'bg-accent-soft text-accent border-accent/20' },
    REJECTED: { label: 'Ditolak', cls: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]' },
    AVAILABLE: { label: 'Tersedia', cls: 'bg-accent-soft text-accent border-accent/20' },
    BATCHED: { label: 'Dibatch', cls: 'bg-surface-muted text-ink-secondary border-border' },
    LOCKED: { label: 'Terkunci PO', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    READY: { label: 'Siap jual', cls: 'bg-accent-soft text-accent border-accent/20' },
    RESERVED: { label: 'Direservasi', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    EXPORTED: { label: 'Terekspor', cls: 'bg-surface-muted text-ink border-border' },
    AWAITING_EXPORTER: { label: 'Konfirmasi Buyer', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    AWAITING_SUPPLIERS: { label: 'Konfirmasi Seller', cls: 'bg-[#e8eff5] text-[#224b6b] border-[#c8d8e6]' },
    APPROVED_READY: { label: 'Siap ekspor', cls: 'bg-accent-soft text-accent border-accent/20' },
    CANCELLED: { label: 'Dibatalkan', cls: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]' },
    WAITING_SELLER_CHECK: { label: 'Cek Bukti Transfer', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    DISPUTED_NOT_RECEIVED: { label: 'Sengketa (Admin)', cls: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]' },
    REFUND_REQUESTED: { label: 'Ajuan Refund', cls: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]' },
    REFUNDED: { label: 'Dana Dikembalikan', cls: 'bg-surface-muted text-ink border-border' },
    ACTIVE: { label: 'Kontrak Aktif', cls: 'bg-accent-soft text-accent border-accent/20' },
    PENDING_SELLER: { label: 'Menunggu Seller', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    PENDING_BUYER: { label: 'Menunggu Buyer', cls: 'bg-[#e8eff5] text-[#224b6b] border-[#c8d8e6]' },
    WAITING_APPROVAL: { label: 'Menunggu persetujuan', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    COMPLETED: { label: 'Selesai', cls: 'bg-accent-soft text-accent border-accent/20' },
    DONE: { label: 'Selesai', cls: 'bg-accent-soft text-accent border-accent/20' },
    FAILED: { label: 'Gagal', cls: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]' },
    UNPAID: { label: 'Escrow Belum Didanai', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    ESCROW_FUNDED: { label: 'Escrow Terdanai', cls: 'bg-accent-soft text-accent border-accent/20' },
    RELEASED: { label: 'Escrow Cair', cls: 'bg-surface-muted text-ink border-border' },
    PREPARING: { label: 'Persiapan Kargo', cls: 'bg-[#e8eff5] text-[#224b6b] border-[#c8d8e6]' },
    CUSTOMS_CLEARANCE: { label: 'Bea Cukai Ekspor', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    IN_TRANSIT: { label: 'Dalam Pengapalan', cls: 'bg-[#e8eff5] text-[#224b6b] border-[#c8d8e6]' },
    DELIVERED: { label: 'Tiba di Tujuan', cls: 'bg-accent-soft text-accent border-accent/20' },
  };
  const info = map[status] || { label: status, cls: 'bg-surface-muted text-ink-secondary border-border' };
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${info.cls}`}>
      {info.label}
    </span>
  );
}
