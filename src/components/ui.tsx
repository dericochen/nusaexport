'use client';

import React from 'react';
import { useLang } from './LanguageProvider';
import type {
  AgentRun,
  FxRate,
  HarvestLot,
  NusaNotification,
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
  suspended?: boolean;
  users: PublicUser[];
  partnerships: Partnership[];
  harvestLots: HarvestLot[];
  processedBatches: ProcessedBatch[];
  purchaseOrders: PurchaseOrder[];
  agentRuns: AgentRun[];
  reviews?: ProductReview[];
  vouchers?: Voucher[];
  contracts?: SupplyContract[];
  notifications?: NusaNotification[];
  unreadChatCount?: number;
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

export function roleLabel(role: Role, lang: 'id' | 'en' = 'id'): string {
  if (lang === 'en') {
    if (role === 'farmer' || role === 'supplier') return 'Seller (Farmer / Co-op)';
    if (role === 'exporter') return 'Seller (Exporter)';
    if (role === 'buyer') return 'Buyer';
    return 'Admin';
  }
  if (role === 'farmer' || role === 'supplier') return 'Seller (Penjual)';
  if (role === 'exporter') return 'Seller (Eksportir)';
  if (role === 'buyer') return 'Buyer (Pembeli)';
  return 'Admin';
}

export function useStatusLabel(status: string): string {
  const { lang } = useLang();
  const idMap: Record<string, string> = {
    NEW: 'Akun Baru',
    VERIFIED: 'Terverifikasi',
    SUSPENDED: 'Nonaktif',
    PENDING: 'Menunggu',
    APPROVED: 'Bermitra',
    REJECTED: 'Ditolak',
    AVAILABLE: 'Tersedia',
    BATCHED: 'Dibatch',
    LOCKED: 'Terkunci PO',
    READY: 'Siap jual',
    RESERVED: 'Direservasi',
    EXPORTED: 'Terekspor',
    AWAITING_EXPORTER: 'Konfirmasi Buyer',
    AWAITING_SUPPLIERS: 'Konfirmasi Seller',
    APPROVED_READY: 'Siap ekspor',
    CANCELLED: 'Dibatalkan',
    WAITING_SELLER_CHECK: 'Cek Bukti Transfer',
    DISPUTED_NOT_RECEIVED: 'Sengketa (Admin)',
    REFUND_REQUESTED: 'Ajuan Refund',
    REFUNDED: 'Dana Dikembalikan',
    ACTIVE: 'Langganan Aktif',
    PENDING_SELLER: 'Menunggu Seller',
    PENDING_BUYER: 'Menunggu Buyer',
    WAITING_APPROVAL: 'Menunggu persetujuan',
    COMPLETED: 'Selesai',
    DONE: 'Selesai',
    FAILED: 'Gagal',
    UNPAID: 'Menunggu Pembayaran',
    ESCROW_FUNDED: 'Proteksi Transfer Aktif',
    RELEASED: 'Selesai & Cair',
    PREPARING: 'Persiapan Kargo',
    CUSTOMS_CLEARANCE: 'Bea Cukai Ekspor',
    IN_TRANSIT: 'Dalam Pengapalan',
    DELIVERED: 'Tiba di Tujuan',
  };
  const enMap: Record<string, string> = {
    NEW: 'New Account',
    VERIFIED: 'Verified',
    SUSPENDED: 'Suspended',
    PENDING: 'Pending',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    AVAILABLE: 'Available',
    BATCHED: 'Batched',
    LOCKED: 'Locked (PO)',
    READY: 'Ready',
    RESERVED: 'Reserved',
    EXPORTED: 'Exported',
    AWAITING_EXPORTER: 'Buyer Confirmation',
    AWAITING_SUPPLIERS: 'Seller Confirmation',
    APPROVED_READY: 'Ready to Ship',
    CANCELLED: 'Cancelled',
    WAITING_SELLER_CHECK: 'Verify Transfer Proof',
    DISPUTED_NOT_RECEIVED: 'Disputed (Admin)',
    REFUND_REQUESTED: 'Refund Requested',
    REFUNDED: 'Refunded',
    ACTIVE: 'Active Supply Plan',
    PENDING_SELLER: 'Awaiting Seller',
    PENDING_BUYER: 'Awaiting Buyer',
    WAITING_APPROVAL: 'Waiting Approval',
    COMPLETED: 'Completed',
    DONE: 'Done',
    FAILED: 'Failed',
    UNPAID: 'Awaiting Payment',
    ESCROW_FUNDED: 'Transfer Protected',
    RELEASED: 'Completed',
    PREPARING: 'Preparing Cargo',
    CUSTOMS_CLEARANCE: 'Customs Clearance',
    IN_TRANSIT: 'In Transit',
    DELIVERED: 'Delivered',
  };
  return (lang === 'en' ? enMap[status] : idMap[status]) || status;
}

export function StatusBadge({ status }: { status: string }) {
  const label = useStatusLabel(status);
  const clsMap: Record<string, string> = {
    NEW: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]',
    VERIFIED: 'bg-accent-soft text-accent border-accent/20',
    SUSPENDED: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]',
    PENDING: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]',
    APPROVED: 'bg-accent-soft text-accent border-accent/20',
    REJECTED: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]',
    AVAILABLE: 'bg-accent-soft text-accent border-accent/20',
    BATCHED: 'bg-surface-muted text-ink-secondary border-border',
    LOCKED: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]',
    READY: 'bg-accent-soft text-accent border-accent/20',
    RESERVED: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]',
    EXPORTED: 'bg-surface-muted text-ink border-border',
    AWAITING_EXPORTER: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]',
    AWAITING_SUPPLIERS: 'bg-[#e8eff5] text-[#224b6b] border-[#c8d8e6]',
    APPROVED_READY: 'bg-accent-soft text-accent border-accent/20',
    CANCELLED: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]',
    WAITING_SELLER_CHECK: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]',
    DISPUTED_NOT_RECEIVED: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]',
    REFUND_REQUESTED: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]',
    REFUNDED: 'bg-surface-muted text-ink border-border',
    ACTIVE: 'bg-accent-soft text-accent border-accent/20',
    PENDING_SELLER: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]',
    PENDING_BUYER: 'bg-[#e8eff5] text-[#224b6b] border-[#c8d8e6]',
    WAITING_APPROVAL: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]',
    COMPLETED: 'bg-accent-soft text-accent border-accent/20',
    DONE: 'bg-accent-soft text-accent border-accent/20',
    FAILED: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]',
    UNPAID: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]',
    ESCROW_FUNDED: 'bg-accent-soft text-accent border-accent/20',
    RELEASED: 'bg-surface-muted text-ink border-border',
    PREPARING: 'bg-[#e8eff5] text-[#224b6b] border-[#c8d8e6]',
    CUSTOMS_CLEARANCE: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]',
    IN_TRANSIT: 'bg-[#e8eff5] text-[#224b6b] border-[#c8d8e6]',
    DELIVERED: 'bg-accent-soft text-accent border-accent/20',
  };
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${clsMap[status] || 'bg-surface-muted text-ink-secondary border-border'}`}>
      {label}
    </span>
  );
}
