import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProductDetailClient from '@/components/ProductDetailClient';
import { fetchUsdIdrRate } from '@/lib/agent';
import { getDatabase } from '@/lib/store';
import { getActiveSellerVouchers } from '@/lib/vouchers';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const db = await getDatabase();
  const batch = db.processedBatches.find((b) => b.id === id);
  if (!batch) {
    return { title: 'Produk Tidak Ditemukan — NusaExport' };
  }
  const title = `${batch.variety} ${batch.region} (${batch.processMethod}) — NusaExport`;
  const description = `${batch.variety} langsung dari ${batch.processorName} (${batch.region}). Harga mulai $${batch.unitPriceUsd}/kg · Min. order ${batch.minOrderKg} kg · Stok ${batch.availableKg} kg. ${batch.tastingNotes || ''}`.trim();
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: batch.imageUrl.startsWith('http') || batch.imageUrl.startsWith('/') ? [batch.imageUrl] : [],
      type: 'website',
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [db, fx] = await Promise.all([getDatabase(), fetchUsdIdrRate()]);
  const batch = db.processedBatches.find((b) => b.id === id && !b.archived);
  if (!batch) notFound();

  const seller = db.users.find((u) => u.id === batch.supplierId);
  const reviews = (db.reviews || []).filter((r) => r.batchId === batch.id);
  const sellerVouchers = getActiveSellerVouchers(db.vouchers, batch.supplierId);

  const relatedBatches = db.processedBatches
    .filter(
      (b) =>
        b.id !== batch.id &&
        b.status === 'READY' &&
        !b.archived &&
        (b.variety === batch.variety || b.supplierId === batch.supplierId)
    )
    .slice(0, 4);

  const soldKg = db.purchaseOrders
    .filter((po) => po.status !== 'CANCELLED' && po.status !== 'REJECTED')
    .flatMap((po) => po.allocations)
    .filter((a) => a.batchId === batch.id)
    .reduce((sum, a) => sum + a.allocatedKg, 0);

  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
      : null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${batch.variety} ${batch.region} — ${batch.processMethod}`,
    sku: batch.code,
    description: batch.tastingNotes || `${batch.variety} green coffee from ${batch.region}, Indonesia.`,
    image: batch.imageUrl,
    brand: { '@type': 'Brand', name: batch.processorName },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      price: batch.unitPriceUsd,
      availability:
        batch.availableKg > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    ...(avgRating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: avgRating,
            reviewCount: reviews.length,
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient
        batch={batch}
        seller={
          seller
            ? {
                id: seller.id,
                name: seller.name,
                organization: seller.organization,
                region: seller.region,
                businessAddress: seller.businessAddress,
                storeHours: seller.storeHours,
                aiAutoReply: seller.aiAutoReply !== false,
                bio: seller.bio,
                verified: seller.verified,
              }
            : {
                id: batch.supplierId,
                name: batch.processorName,
                organization: batch.processorName,
                region: batch.region,
                businessAddress: undefined,
                storeHours: undefined,
                aiAutoReply: true,
                bio: '',
                verified: batch.verifiedListing,
              }
        }
        reviews={reviews}
        vouchers={sellerVouchers}
        relatedBatches={relatedBatches}
        soldKg={soldKg}
        fxRate={fx.rate}
      />
    </>
  );
}
