'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Layers,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sprout,
} from 'lucide-react';
import CoffeeBeanLogo from './CoffeeBeanLogo';
import { LanguageToggle, useLang } from './LanguageProvider';
import LiveFeatureSandbox from './LiveFeatureSandbox';
import {
  BackToTopButton,
  HeaderDropdown,
  MagneticWrap,
  SpotlightTiltCard,
} from './MotionPrimitives';

const HERO_PHOTOS = [
  '/images/hero-beans.jpg',
  '/images/hero-harvest.jpg',
  '/images/hero-smile.jpg',
  '/images/hero-sort.jpg',
  '/images/hero-cherries.jpg',
];

const TICKER_ITEMS = [
  'LANGSUNG DARI PETANI INDONESIA',
  'TANPA TENGKULAK & PERANTARA',
  'BANDINGKAN PELABUHAN & BANDARA',
  'ONGKIR & PAJAK DIHITUNG OTOMATIS',
  'SIMPAN BANYAK ALAMAT KIRIM',
  'PERSETUJUAN AMAN DUA PIHAK',
];

const TWO_ROLES = [
  {
    role: 'farmer',
    num: '01',
    icon: Sprout,
    tag: 'Seller · Penjual & Petani',
    title: 'Penjual (Seller)',
    desc: 'Pasang hasil panen dan harga sendiri, kelola stok kopi langsung dari kebun, terima pesanan tanpa perantara, dan atur pengiriman dengan mudah.',
    cta: 'Daftar sebagai Seller',
    tone: 'bg-[#fffdf8] text-[#1c1009]',
  },
  {
    role: 'buyer',
    num: '02',
    icon: ShoppingBag,
    tag: 'Buyer · Pembeli',
    title: 'Pembeli (Buyer)',
    desc: 'Pilih kopi asli Nusantara dari sampel kecil hingga jumlah besar, simpan alamat seperti marketplace, lalu lihat rute & harga final otomatis sebelum membayar.',
    cta: 'Daftar sebagai Buyer',
    tone: 'bg-[#23140c] text-[#fffdf8]',
  },
];

const STEPS = [
  {
    num: '01',
    icon: Layers,
    title: 'Pilih dari banyak petani',
    desc: 'Beli dari satu kebun atau gabungkan stok beberapa penjual dalam satu keranjang.',
  },
  {
    num: '02',
    icon: MapPin,
    title: 'Pilih alamat tersimpan',
    desc: 'Simpan alamat sekali saja (bisa lebih dari satu), lalu pilih kapan pun Anda memesan.',
  },
  {
    num: '03',
    icon: FileCheck2,
    title: 'Rute & harga dihitung dulu',
    desc: 'Asisten pintar otomatis menghitung jarak, pelabuhan atau bandara, dan total harga final.',
  },
  {
    num: '04',
    icon: CheckCircle2,
    title: 'Cocok baru checkout',
    desc: 'Jika harga dan rute sudah sesuai, pesanan langsung dijalankan setelah Anda menekan setuju.',
  },
];

export default function LandingShowcase({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const { t } = useLang();

  // Automatic-only background slideshow behind the hero headline (no manual controls)
  useEffect(() => {
    const timer = setInterval(() => {
      setPhotoIndex((prev) => (prev + 1) % HERO_PHOTOS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Sticky Header — Clean, no redundant Akun dropdown */}
      <header className="sticky top-0 z-30 border-b-2 border-[#1c1009] bg-[#23140c] text-[#fffdf8]">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-5 py-3">
          <Link href="/" className="flex items-center gap-2">
            <CoffeeBeanLogo className="h-9 w-9 shrink-0" />
            <span className="font-display text-lg uppercase tracking-tight text-[#fffdf8]">
              NusaExport
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            <Link
              href="/marketplace"
              className="text-sm font-bold text-[#f0c674] transition-colors hover:text-white"
            >
              Katalog Kopi
            </Link>
            <HeaderDropdown
              label="Jelajahi"
              items={[
                { href: '#masalah', title: 'Kenapa NusaExport?', desc: 'Solusi nyata untuk petani & pembeli' },
                { href: '#keunggulan', title: 'Pembeda Utama', desc: 'Beda dari marketplace & web ekspor biasa' },
                { href: '#uji-coba', title: 'Uji Coba Langsung', desc: 'Tes AI & cek ongkir nyata tanpa daftar' },
                { href: '#peran', title: 'Buyer & Seller', desc: 'Dua akun sederhana tanpa ribet' },
                { href: '#cara-kerja', title: 'Cara Kerja', desc: 'Pilih alamat, cek harga, lalu pesan' },
              ]}
            />
          </nav>

          <div className="flex items-center gap-2.5">
            <LanguageToggle compact />
            {isLoggedIn ? (
              <MagneticWrap strength={0.16}>
                <Link
                  href="/dashboard"
                  className="mom-card-sm inline-flex items-center gap-1.5 rounded-lg bg-[#d99a4e] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-[#1c1009] transition-colors hover:bg-[#f0c674]"
                >
                  Dashboard <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </MagneticWrap>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wide text-[#f3e6d3] transition-colors hover:text-[#f0c674]"
                >
                  Masuk
                </Link>
                <MagneticWrap strength={0.16}>
                  <Link
                    href="/register"
                    className="mom-card-sm inline-flex items-center rounded-lg bg-[#d99a4e] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-[#1c1009] transition-colors hover:bg-[#f0c674]"
                  >
                    Daftar Gratis
                  </Link>
                </MagneticWrap>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Full-Bleed Hero with Automatic-Only Coffee Photo Slideshow Behind Headline */}
        <section className="relative flex min-h-[540px] items-center overflow-hidden border-b-2 border-[#1c1009] bg-[#2e1a10] text-[#fffdf8] sm:min-h-[600px] lg:min-h-[650px]">
          {/* Auto Background Slideshow — no arrows, no dots, no manual switching */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden bg-[#2e1a10]">
            {HERO_PHOTOS.map((src, idx) => {
              const active = idx === photoIndex;
              return (
                <div
                  key={src}
                  className={`absolute inset-0 overflow-hidden transition-opacity duration-1000 ${
                    active ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  <img
                    src={src}
                    alt=""
                    width={1280}
                    height={720}
                    loading="eager"
                    decoding="async"
                    onError={(e) => {
                      const el = e.currentTarget;
                      if (!el.src.endsWith('/images/hero-beans.jpg')) {
                        el.src = '/images/hero-beans.jpg';
                      }
                    }}
                    className={`block h-full w-full object-cover object-center ${
                      active ? 'animate-ken-burns' : 'scale-[1.03]'
                    }`}
                  />
                </div>
              );
            })}
            {/* Rich roasted-coffee dark scrim for crisp headline legibility */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(28,16,9,0.72) 0%, rgba(28,16,9,0.68) 45%, rgba(28,16,9,0.88) 100%)',
              }}
            />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-[1180px] px-5 py-20 text-center sm:py-24 lg:py-28">
            <span className="hero-welcome-1 mom-pill inline-flex items-center gap-2 rounded-full bg-[#f0c674] px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-[#1c1009]">
              <CoffeeBeanLogo className="h-4 w-4" />
              Perdagangan Langsung Kopi Nusantara
            </span>

            <h1 className="font-display mx-auto mt-6 max-w-5xl text-4xl uppercase leading-[1.08] text-[#fffdf8] drop-shadow-sm sm:text-5xl lg:text-6xl">
              <span className="hero-welcome-1 block">
                {t('Dari Petani ke Tangan Anda,', 'From Indonesian Farms to Your Door,')}
              </span>
              <span className="hero-welcome-2 relative mt-2 inline-block pb-2">
                <span className="hero-gold-shimmer">
                  {t('Tanpa Tengkulak & Tanpa Biaya Tersembunyi.', 'Zero Middlemen & Zero Hidden Fees.')}
                </span>
                <span
                  aria-hidden="true"
                  className="hero-underline-sweep absolute inset-x-0 bottom-0 h-1.5 rounded-full bg-[#d99a4e]"
                />
              </span>
            </h1>

            <p className="hero-welcome-3 mx-auto mt-6 max-w-2xl text-base font-medium leading-relaxed text-[#f6ebdc] sm:text-lg">
              Petani Indonesia tidak lagi dirugikan rantai perantara yang panjang, dan pembeli tidak lagi bingung soal ongkir serta pajak lintas negara. Semua biaya dan asal kebun terlihat terang sejak awal.
            </p>

            <div className="hero-welcome-4 mt-9 flex flex-wrap items-center justify-center gap-4">
              <MagneticWrap>
                <Link
                  href="/marketplace"
                  className="mom-card inline-flex items-center gap-2 rounded-xl bg-[#d99a4e] px-7 py-3.5 text-sm font-extrabold uppercase tracking-wide text-[#1c1009] transition-colors hover:bg-[#f0c674]"
                >
                  Jelajahi Katalog Kopi <ArrowRight className="h-4 w-4" />
                </Link>
              </MagneticWrap>
              <MagneticWrap strength={0.14}>
                <Link
                  href={isLoggedIn ? '/dashboard' : '/register'}
                  className="mom-card inline-flex items-center gap-2 rounded-xl bg-[#fffdf8] px-7 py-3.5 text-sm font-extrabold uppercase tracking-wide text-[#1c1009] transition-colors hover:bg-[#efe3d0]"
                >
                  {isLoggedIn ? 'Buka Akun Saya' : 'Buat Akun Sekarang'}
                </Link>
              </MagneticWrap>
            </div>
          </div>
        </section>

        {/* Woven Batik & Ulos Border Band */}
        <div className="batik-band" aria-hidden="true" />

        {/* Warm Ochre Marquee Strip */}
        <div className="overflow-hidden border-b-2 border-[#1c1009] bg-[#d99a4e] py-3 text-[#1c1009]">
          <div className="animate-marquee gap-10">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
              <div key={`${item}-${i}`} className="flex shrink-0 items-center gap-3">
                <span className="h-2.5 w-2.5 rotate-45 bg-[#9b2c20]" />
                <span className="font-display text-xs uppercase tracking-wider">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Research-Backed Problem → Solution Band with Batik Kawung motif */}
        <section id="masalah" className="motif-batik-kawung scroll-mt-20 py-20">
          <div className="mx-auto max-w-[1320px] px-5">
          <div className="max-w-3xl">
            <span className="mom-pill inline-block rounded-full bg-[#9b2c20] px-3.5 py-1 text-xs font-extrabold uppercase text-[#fffdf8]">
              Masalah Nyata Yang Kami Selesaikan
            </span>
            <h2 className="font-display mt-3 text-3xl uppercase sm:text-4xl">
              Kenapa Banyak Petani &amp; Pembeli Kopi Kesulitan?
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                num: '01',
                problem: 'Terlalu Banyak Perantara',
                solution:
                  'Petani menjual langsung ke pembeli tanpa tengkulak berlapis, sehingga petani mendapat harga layak dan pembeli tahu persis asal kebunnya.',
              },
              {
                num: '02',
                problem: 'Ongkir & Pajak Tidak Jelas',
                solution:
                  'Biaya kirim antar kota maupun luar negeri sering mengejutkan di akhir. Sistem kami menghitung ongkir, bea masuk, dan pajak sebelum Anda membeli.',
              },
              {
                num: '03',
                problem: 'Sulit Urus Rute Pengiriman',
                solution:
                  'Asisten pintar otomatis membandingkan pelabuhan dan bandara terdekat dari alamat Anda sehingga Anda cukup memilih opsi terbaik.',
              },
            ].map((item) => (
              <SpotlightTiltCard key={item.num} className="mom-card rounded-2xl bg-[#fffdf8]">
                <div className="p-6">
                  <span className="font-display text-2xl text-[#9b2c20]">{item.num}</span>
                  <h3 className="font-display mt-3 text-lg uppercase text-[#1c1009]">
                    {item.problem}
                  </h3>
                  <p className="mt-2.5 text-sm font-medium leading-relaxed text-ink-secondary">
                    {item.solution}
                  </p>
                </div>
              </SpotlightTiltCard>
            ))}
          </div>
          </div>
        </section>

        {/* Comparison Table + Interactive Live Trial Sandbox */}
        <LiveFeatureSandbox />

        {/* Simplified 2-Role Section: Buyer & Seller with Ulos Batak motif */}
        <section id="peran" className="motif-ulos-batak scroll-mt-20 border-t-2 border-[#1c1009] py-20">
          <div className="mx-auto max-w-[1320px] px-5">
            <span className="mom-pill inline-block rounded-full bg-[#23140c] px-3.5 py-1 text-xs font-extrabold uppercase text-[#f0c674]">
              Dua Akun Sederhana
            </span>
            <h2 className="font-display mt-3 text-3xl uppercase sm:text-4xl">
              Cukup Pilih: Pembeli Atau Penjual
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              {TWO_ROLES.map(({ role, num, icon: Icon, tag, title, desc, cta, tone }) => (
                <SpotlightTiltCard key={role} className={`mom-card rounded-2xl ${tone}`}>
                  <article className="flex h-full flex-col justify-between p-8">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-display text-3xl opacity-75">{num}</span>
                        <div className="mom-pill flex h-11 w-11 items-center justify-center rounded-xl bg-[#f0c674] text-[#1c1009]">
                          <Icon className="h-5 w-5" strokeWidth={2.2} />
                        </div>
                      </div>
                      <p className="mt-5 text-xs font-bold uppercase opacity-75">{tag}</p>
                      <h3 className="font-display mt-1 text-2xl uppercase">{title}</h3>
                      <p className="mt-3 text-sm font-medium leading-relaxed opacity-90">{desc}</p>
                    </div>
                    <Link
                      href={`/register?role=${role}`}
                      className="mt-7 inline-flex items-center gap-2 text-sm font-extrabold uppercase underline-offset-4 hover:underline"
                    >
                      {cta} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </article>
                </SpotlightTiltCard>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works with Batik Parang / Songket motif */}
        <section id="cara-kerja" className="motif-songket-parang scroll-mt-20 border-t-2 border-[#1c1009] py-20">
          <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-start gap-10 px-5 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="mom-pill inline-block rounded-full bg-[#d99a4e] px-3.5 py-1 text-xs font-extrabold uppercase text-[#1c1009]">
                Cara Kerja
              </span>
              <h2 className="font-display mt-3 text-3xl uppercase sm:text-4xl">
                Pilih Alamat, Cek Harga, Baru Checkout
              </h2>
              <p className="mt-4 text-sm font-medium leading-relaxed text-ink-secondary">
                Seperti belanja di marketplace favorit Anda: cukup masuk ke akun, simpan alamat sekali, biarkan sistem menghitung rute dan biaya final secara otomatis, lalu bayar bila sudah cocok.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {STEPS.map(({ num, icon: Icon, title, desc }) => (
                <SpotlightTiltCard key={num} className="mom-card-sm rounded-xl bg-[#fffdf8]">
                  <div className="p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f2e4d0] text-[#5c3318]">
                        <Icon className="h-4 w-4" strokeWidth={2.2} />
                      </div>
                      <span className="font-display text-lg text-[#9b2c20]">{num}</span>
                    </div>
                    <h3 className="font-display mt-3.5 text-sm uppercase">{title}</h3>
                    <p className="mt-1.5 text-xs font-medium leading-relaxed text-ink-secondary">
                      {desc}
                    </p>
                  </div>
                </SpotlightTiltCard>
              ))}
            </div>
          </div>
        </section>

        {/* Closing Ulos-Patterned Espresso CTA */}
        <div className="batik-band" aria-hidden="true" />
        <section className="ulos-surface border-t border-[#1c1009] py-16 text-[#fffdf8]">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-6 px-5">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase text-[#f0c674]">
                <ShieldCheck className="h-4 w-4" /> Siap Mulai?
              </div>
              <h2 className="font-display mt-2 text-2xl uppercase sm:text-4xl">
                Pesan Kopi Nusantara Atau Jual Hasil Panen Hari Ini.
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="mom-card-sm rounded-xl bg-[#fffdf8] px-5 py-3 text-sm font-extrabold uppercase text-[#1c1009] hover:bg-[#efe3d0]"
              >
                Masuk
              </Link>
              <MagneticWrap>
                <Link
                  href="/register"
                  className="mom-card-sm inline-flex items-center gap-2 rounded-xl bg-[#d99a4e] px-6 py-3 text-sm font-extrabold uppercase text-[#1c1009] hover:bg-[#f0c674]"
                >
                  Daftar Gratis <ArrowRight className="h-4 w-4" />
                </Link>
              </MagneticWrap>
            </div>
          </div>
        </section>
      </main>

      <footer className="motif-tenun-footer border-t-2 border-[#1c1009] py-6 text-[#d5bfa3]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 px-5 text-xs font-semibold">
          <span className="flex items-center gap-2">
            <CoffeeBeanLogo className="h-5 w-5" />
            NusaExport · Perdagangan Langsung Kopi Nusantara
          </span>
          <span>Dari kebun petani Indonesia langsung ke tangan Anda</span>
        </div>
      </footer>

      <BackToTopButton />
    </div>
  );
}
