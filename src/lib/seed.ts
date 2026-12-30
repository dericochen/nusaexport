import { hashPassword } from './auth.ts';
import { buildNationalCatalog, REGIONAL_SELLERS_20 } from './catalog50.ts';
import type { NusaDatabase, UserAccount } from './types';

function seedHash(password: string): string {
  // Always use per-user random salt (salt:hash) for every seeded account
  return hashPassword(password);
}

export const ADMIN_INITIAL_PASSWORD = process.env.ADMIN_SEED_PASSWORD || 'Nusa#74Kp9mVx!28';

export function createSeedData(): NusaDatabase {
  const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
  const adminPass = seedHash(ADMIN_INITIAL_PASSWORD);

  const sellerUsers: UserAccount[] = REGIONAL_SELLERS_20.map((s, idx) => ({
    id: s.id,
    username: s.username,
    email: s.email,
    passwordHash: seedHash(s.initialPassword),
    name: s.name,
    organization: s.organization,
    role: 'supplier',
    region: s.region,
    bio: s.bio,
    phone: s.phone,
    businessAddress: s.businessAddress,
    storeHours: s.storeHours,
    aiAutoReply: true,
    storeFaqNotes: s.storeFaqNotes,
    bankName: s.bankName,
    bankAccountNo: s.bankAccountNo,
    bankAccountName: s.organization,
    preferredLang: 'id',
    emailVerified: true,
    verified: true,
    verificationStatus: 'VERIFIED',
    createdAt: daysAgo(30 - idx),
  }));

  const catalog = buildNationalCatalog(daysAgo);

  return {
    users: [
      // Single Platform Admin for Verification & Dispute Control Center
      {
        id: 'usr-adm-1',
        username: 'adminkopi123',
        email: 'adminkopi123@nusaexport.id',
        passwordHash: adminPass,
        name: 'Administrator NusaExport',
        organization: 'NusaExport Control Center',
        role: 'admin',
        region: 'Jakarta, Indonesia',
        bio: 'Pengelola verifikasi akun, kurasi etalase katalog kopi, dan pengawasan transaksi ekspor.',
        preferredLang: 'id',
        emailVerified: true,
        verified: true,
        verificationStatus: 'VERIFIED',
        createdAt: daysAgo(60),
      },
      // 20 Verified Regional Seller Accounts across 20 Indonesian Cities
      ...sellerUsers,
    ],
    // Clean slate: zero pre-seeded history (orders, chats, reviews, partnerships, vouchers, contracts)
    partnerships: [],
    harvestLots: catalog.harvestLots,
    processedBatches: catalog.processedBatches,
    purchaseOrders: [],
    agentRuns: [],
    vouchers: [],
    chatMessages: [],
    reviews: [],
    contracts: [],
  };
}
