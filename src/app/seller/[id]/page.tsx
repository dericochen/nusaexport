import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, MapPin, MessageSquare, ShieldCheck, Star } from 'lucide-react';
import CoffeeBeanLogo from '@/components/CoffeeBeanLogo';
import { getDatabase } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function SellerStorefrontPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = await getDatabase();
  const seller = db.users.find(
    (u) => u.id === id && (u.role === 'farmer' || u.role === 'supplier' || u.role === 'exporter')
  );
  if (!seller) notFound();

  const batches = db.processedBatches.filter((b) => b.supplierId === seller.id && b.status === 'READY');
  const reviews = (db.reviews || []).filter((r) => r.sellerId === seller.id);
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-[#1c1009] bg-roast/95 text-[#fffdf8] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2">
            <CoffeeBeanLogo className="h-8 w-8 shrink-0" />
            <span className="font-display text-base uppercase tracking-tight">NusaExport</span>
          </Link>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 rounded-lg bg-caramel px-3.5 py-2 text-xs font-semibold text-roast hover:bg-crema"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Katalog
          </Link>
        </div>
      </header>
      <div className="batik-band" aria-hidden="true" />

      <main className="motif-batik-kawung mx-auto max-w-[1280px] px-6 py-8">
        {/* Seller Store Profile Header */}
        <section className="mom-card rounded-2xl bg-[#fffdf8] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl uppercase text-[#1c1009] sm:text-3xl">
                  {seller.organization || seller.name}
                </h1>
                {seller.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-white">
                    <ShieldCheck className="h-3.5 w-3.5" /> Terverifikasi
                  </span>
                )}
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-ink-secondary">
                <MapPin className="h-4 w-4 text-caramel" />
                {seller.region} · Penanggung jawab: {seller.name}
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                {seller.bio || 'Penjual resmi kopi asli Indonesia di NusaExport.'}
              </p>
            </div>

            <div className="flex gap-3">
              <div className="rounded-xl border border-border bg-canvas px-4 py-3 text-center">
                <p className="font-mono text-xl font-extrabold text-ink">{batches.length}</p>
                <p className="text-[11px] text-ink-muted">Produk Siap</p>
              </div>
              <div className="rounded-xl border border-border bg-canvas px-4 py-3 text-center">
                <p className="flex items-center justify-center gap-1 font-mono text-xl font-extrabold text-[#9b2c20]">
                  <Star className="h-4 w-4 fill-caramel text-caramel" />
                  {avgRating ?? '—'}
                </p>
                <p className="text-[11px] text-ink-muted">{reviews.length} Ulasan</p>
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Link
              href={`/dashboard?tab=chat&partnerId=${encodeURIComponent(seller.id)}&draft=${encodeURIComponent(`Halo ${seller.organization || seller.name}, saya ingin bertanya soal stok kopi.`)}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              <MessageSquare className="h-3.5 w-3.5" /> Chat Penjual
            </Link>
            {seller.bankName && (
              <p className="inline-block rounded-lg border border-caramel/40 bg-[#f2e4d0] px-3 py-1.5 text-xs font-medium text-[#3f210e]">
                Mendukung Transfer Bank ({seller.bankName}). Nomor rekening lengkap ditampilkan otomatis setelah pesanan &amp; stok dikonfirmasi.
              </p>
            )}
          </div>
          <p className="mt-3 text-[11px] text-ink-muted">
            Catatan evaluasi: Katalog 50 origin dari 38 provinsi menggunakan data sintetis demonstrasi untuk Tech League 2026.
          </p>
        </section>

        {/* Store Catalog */}
        <section className="mt-8">
          <h2 className="font-display text-lg uppercase text-ink">
            Koleksi Kopi {seller.organization}
          </h2>
          {batches.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-border bg-surface p-8 text-center text-sm text-ink-secondary">
              Belum ada stok aktif saat ini.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {batches.map((b) => (
                <article key={b.id} className="overflow-hidden rounded-2xl border border-border bg-surface">
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#2e1a10]">
                    <img
                      src={b.imageUrl || '/images/slide-mill.jpg'}
                      alt={`${b.variety} ${b.region}`}
                      className="block h-full w-full object-cover object-center"
                    />
                  </div>
                  <div className="p-4">
                    <p className="font-mono text-[11px] text-ink-muted">{b.code} · {b.processMethod} · SCA {b.cuppingScore}</p>
                    <h3 className="mt-1 text-base font-semibold text-ink">{b.variety} {b.region}</h3>
                    <p className="mt-2 font-mono text-sm font-bold text-accent">
                      ${b.unitPriceUsd.toFixed(2)}/kg · Stok {b.availableKg.toLocaleString('id-ID')} kg
                    </p>
                    <Link
                      href={`/marketplace?search=${encodeURIComponent(b.code)}`}
                      className="mt-3 block w-full rounded-lg bg-accent py-2 text-center text-xs font-semibold text-white hover:bg-accent-hover"
                    >
                      Lihat &amp; Pesan di Katalog
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Reviews */}
        <section className="mt-8">
          <h2 className="font-display text-lg uppercase text-ink">
            Ulasan Pembeli ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="mt-3 rounded-xl border border-border bg-surface p-6 text-xs text-ink-secondary">
              Belum ada ulasan untuk toko ini.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-border bg-surface p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-ink">{r.buyerName}</p>
                    <p className="font-mono text-[#9b2c20]">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p>
                  </div>
                  <p className="mt-1.5 text-ink-secondary">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
