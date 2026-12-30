import type { MetadataRoute } from 'next';
import { getDatabase } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = 'https://nusaexport.vercel.app';
  const now = new Date();
  const staticEntries: MetadataRoute.Sitemap = [
    { url: base, lastModified: now, priority: 1.0 },
    { url: `${base}/marketplace`, lastModified: now, priority: 0.9 },
    { url: `${base}/login`, lastModified: now, priority: 0.5 },
    { url: `${base}/register`, lastModified: now, priority: 0.6 },
  ];

  try {
    const db = await getDatabase();
    const productEntries: MetadataRoute.Sitemap = db.processedBatches
      .filter((b) => b.status === 'READY' && !b.archived)
      .map((b) => ({
        url: `${base}/product/${b.id}`,
        lastModified: new Date(b.createdAt || now),
        priority: 0.8,
      }));
    const sellerIds = Array.from(
      new Set(db.processedBatches.filter((b) => b.status === 'READY' && !b.archived).map((b) => b.supplierId))
    );
    const sellerEntries: MetadataRoute.Sitemap = sellerIds.map((sid) => ({
      url: `${base}/seller/${sid}`,
      lastModified: now,
      priority: 0.75,
    }));
    return [...staticEntries, ...productEntries, ...sellerEntries];
  } catch {
    return staticEntries;
  }
}
