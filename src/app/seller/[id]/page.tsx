import { notFound } from 'next/navigation';
import SellerStorefrontClient from '@/components/SellerStorefrontClient';
import { fetchUsdIdrRate } from '@/lib/agent';
import { getDatabase } from '@/lib/store';
import { getActiveSellerVouchers } from '@/lib/vouchers';

export const dynamic = 'force-dynamic';

export default async function SellerStorefrontPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [db, fx] = await Promise.all([getDatabase(), fetchUsdIdrRate()]);
  const seller = db.users.find(
    (u) => u.id === id && (u.role === 'farmer' || u.role === 'supplier' || u.role === 'exporter')
  );
  if (!seller) notFound();

  const batches = db.processedBatches.filter(
    (b) => b.supplierId === seller.id && b.status === 'READY' && !b.archived
  );
  const reviews = (db.reviews || []).filter((r) => r.sellerId === seller.id);
  const vouchers = getActiveSellerVouchers(db.vouchers, seller.id);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <SellerStorefrontClient
      seller={{
        id: seller.id,
        name: seller.name,
        organization: seller.organization,
        region: seller.region,
        businessAddress: seller.businessAddress,
        storeHours: seller.storeHours,
        aiAutoReply: seller.aiAutoReply !== false,
        bio: seller.bio,
        verified: seller.verified,
        bankName: seller.bankName,
      }}
      batches={batches}
      reviews={reviews}
      vouchers={vouchers}
      avgRating={avgRating}
      fxRate={fx.rate}
    />
  );
}
