import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Factory,
  FileCheck2,
  Layers,
  MapPin,
  ShieldCheck,
  Sprout,
  Truck,
} from 'lucide-react';
import { getSessionUserId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function LandingPage() {
  const sessionUserId = await getSessionUserId();
  const isLoggedIn = Boolean(sessionUserId);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Quiet Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
              <Layers className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <span className="text-base font-semibold tracking-tight text-ink">NusaExport</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-ink-secondary md:flex">
            <a href="#alur" className="transition-colors hover:text-ink">Alur kerja</a>
            <a href="#peran" className="transition-colors hover:text-ink">Untuk setiap peran</a>
            <a href="#agen" className="transition-colors hover:text-ink">Agen & persetujuan</a>
          </nav>

          <div className="flex items-center gap-4">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
              >
                Buka ruang kerja
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-sm font-medium text-ink-secondary transition-colors hover:text-ink">
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
                >
                  Daftar akun
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Asymmetric Split Hero */}
        <section className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs text-accent">
              Platform B2B rantai pasok & kesiapan ekspor kopi Indonesia
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.15] tracking-tight text-ink sm:text-[44px]">
              Dari kebun petani hingga dokumen ekspor, terhubung dalam satu buku besar
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-secondary">
              NusaExport membantu petani kopi mengajukan hasil panen, supplier pengelola menggabungkan pasokan lintas kebun, dan pengekspor memilih beberapa supplier sekaligus dengan dukungan agen pengadaan otonom serta gerbang persetujuan manusia.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={isLoggedIn ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
              >
                {isLoggedIn ? 'Masuk ke dashboard' : 'Mulai daftar sekarang'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#alur"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
              >
                Lihat alur B2B
              </a>
            </div>
          </div>

          {/* Product Moment: Live-style Supply-to-Export Ledger Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-border bg-surface p-6">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <p className="font-mono text-xs text-ink-muted">PO-NUSA-2026-014</p>
                  <p className="mt-0.5 text-sm font-semibold text-ink">
                    Alokasi 2.200 kg Arabika · CIF Jerman (HS 0901.11.20)
                  </p>
                </div>
                <span className="rounded-md border border-accent/20 bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">
                  EUDR Terverifikasi
                </span>
              </div>

              {/* Signature vertical route line */}
              <div className="mt-5 space-y-4 border-l-2 border-accent/35 pl-5">
                <div className="relative">
                  <span className="absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent ring-4 ring-surface" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-muted">Tahap 1 · Kebun Petani</span>
                    <span className="font-mono text-xs text-ink-muted tabular-nums">3 lot panen</span>
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-lg border border-border bg-canvas px-3 py-2 text-xs">
                      <p className="font-mono font-medium text-ink">LOT-GYO-041</p>
                      <p className="text-ink-secondary">Aceh Tengah · 1.400 kg</p>
                      <p className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                        <MapPin className="h-3 w-3" /> 4.63, 96.84
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-canvas px-3 py-2 text-xs">
                      <p className="font-mono font-medium text-ink">LOT-TRJ-019</p>
                      <p className="text-ink-secondary">Tana Toraja · 950 kg</p>
                      <p className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                        <MapPin className="h-3 w-3" /> -3.10, 119.87
                      </p>
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <span className="absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent ring-4 ring-surface" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-muted">Tahap 2 · Multi-Supplier Pengelola</span>
                    <span className="font-mono text-xs text-accent">Gate 2 · 2/2 disetujui</span>
                  </div>
                  <div className="mt-2 space-y-1.5 rounded-lg border border-border bg-canvas p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-ink">Gayo Highland Mill · <span className="font-mono text-ink-muted">BTC-GYO-101</span></span>
                      <span className="font-mono tabular-nums text-ink">1.800 kg</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-ink">Toraja Origin Mill · <span className="font-mono text-ink-muted">BTC-TRJ-204</span></span>
                      <span className="font-mono tabular-nums text-ink">400 kg</span>
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <span className="absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent ring-4 ring-surface" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-muted">Tahap 3 · Pengekspor & Export Pack</span>
                    <span className="font-mono text-xs text-ink tabular-nums">$19,954.00</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between rounded-lg border border-border bg-canvas px-3 py-2 text-xs text-ink-secondary">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                      Gate 1 + Gate 2 selesai · SHA-256 tercatat
                    </span>
                    <span className="font-mono text-ink">PDF Siap</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works — 3 Roles */}
        <section id="peran" className="border-t border-border bg-surface py-16">
          <div className="mx-auto max-w-[1280px] px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-ink-muted">Satu jaringan, tiga peran mandiri</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Setiap pihak memiliki akun, wewenang, dan transparansi data sendiri
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              <article className="flex flex-col justify-between rounded-2xl border border-border bg-canvas p-6">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-accent">
                    <Sprout className="h-5 w-5" strokeWidth={1.6} />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-ink">Petani Kopi</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    Catat hasil panen lengkap dengan kadar air, harga kebun, dan koordinat GPS untuk bukti bebas deforestasi (EUDR). Ajukan diri langsung ke satu atau beberapa supplier pilihan Anda dan pantau status lot hingga terkunci di kontrak ekspor.
                  </p>
                </div>
                <Link
                  href="/register?role=farmer"
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
                >
                  Daftar sebagai Petani <ArrowRight className="h-4 w-4" />
                </Link>
              </article>

              <article className="flex flex-col justify-between rounded-2xl border border-border bg-canvas p-6">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-accent">
                    <Factory className="h-5 w-5" strokeWidth={1.6} />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-ink">Supplier / Pengelola</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    Seleksi pengajuan petani atau pilih beberapa petani mitra, gabungkan lot panen menjadi batch green bean dengan skor cupping dan harga FOB, ajukan kemitraan ke pengekspor, serta konfirmasi stok fisik di Gate 2.
                  </p>
                </div>
                <Link
                  href="/register?role=supplier"
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
                >
                  Daftar sebagai Supplier <ArrowRight className="h-4 w-4" />
                </Link>
              </article>

              <article className="flex flex-col justify-between rounded-2xl border border-border bg-canvas p-6">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-accent">
                    <Truck className="h-5 w-5" strokeWidth={1.6} />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-ink">Pengekspor</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    Terima pengajuan supplier dan pilih beberapa supplier sekaligus untuk memenuhi volume kontainer. Jalankan agen pengadaan untuk membagi alokasi, menghitung kurs USD/IDR, memeriksa regulasi negara tujuan, dan menerbitkan Export Pack PDF.
                  </p>
                </div>
                <Link
                  href="/register?role=exporter"
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
                >
                  Daftar sebagai Pengekspor <ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            </div>
          </div>
        </section>

        {/* Agentic + Human-in-the-Loop Workflow */}
        <section id="alur" className="border-t border-border py-16">
          <div className="mx-auto max-w-[1280px] px-6">
            <div id="agen" className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="font-mono text-xs text-ink-muted">Kolaborasi manusia dan agen AI</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                  Agen mengeksekusi pekerjaan berat, manusia memegang kendali akhir
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                  Saat pengekspor menetapkan target pengadaan, agen tidak hanya membalas teks. Agen memecah instruksi menjadi 6 langkah terprogram, tetapi wajib berhenti sebelum mengunci stok atau menerbitkan dokumen resmi.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                {[
                  {
                    icon: Layers,
                    title: '1. Alokasi lintas supplier',
                    desc: 'Memeriksa stok beberapa supplier mitra terpilih dan membagi volume otomatis berdasarkan cupping score serta asal daerah.',
                  },
                  {
                    icon: MapPin,
                    title: '2. Validasi keterlacakan EUDR',
                    desc: 'Menelusuri setiap batch kembali ke lot kebun petani untuk memastikan koordinat GPS dan status bebas deforestasi lengkap.',
                  },
                  {
                    icon: FileCheck2,
                    title: '3. Kurs live & kepatuhan negara',
                    desc: 'Mengambil kurs USD/IDR, menghitung total FOB/CIF, dan menyusun daftar dokumen wajib sesuai HS Code Jerman, Jepang, atau AS.',
                  },
                  {
                    icon: CheckCircle2,
                    title: '4. Gerbang persetujuan Gate 1 & Gate 2',
                    desc: 'PO harus disetujui Pengekspor (Gate 1) dan seluruh Supplier teralokasi (Gate 2) sebelum stok dikunci dan Export Pack PDF dibuka.',
                  },
                ].map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="rounded-xl border border-border bg-surface p-5">
                    <Icon className="h-4 w-4 text-accent" strokeWidth={1.75} />
                    <h3 className="mt-3 text-sm font-semibold text-ink">{title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Quiet CTA Band */}
        <section className="border-t border-border bg-surface py-14">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 px-6">
            <div>
              <h2 className="text-xl font-semibold text-ink">Siap menghubungkan rantai pasok kopi Anda</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Buat akun sebagai Petani, Supplier Pengelola, atau Pengekspor dalam hitungan menit.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="rounded-lg border border-border bg-canvas px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-muted"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
              >
                Buat akun gratis
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-canvas py-6">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-6 text-xs text-ink-muted">
          <span>NusaExport · Jaringan B2B Ekspor Kopi Indonesia</span>
          <span>Petani → Supplier Pengelola → Pengekspor</span>
        </div>
      </footer>
    </div>
  );
}
