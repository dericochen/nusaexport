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
import { ScrollProgressBar, ScrollReveal } from './ScrollEffects';

const HERO_PHOTOS = [
  '/images/hero-beans.jpg',
  '/images/hero-harvest.jpg',
  '/images/hero-smile.jpg',
  '/images/hero-sort.jpg',
  '/images/hero-cherries.jpg',
];

export default function LandingShowcase({
  isLoggedIn,
  userRole = null,
}: {
  isLoggedIn: boolean;
  userRole?: string | null;
}) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const { t } = useLang();

  // Automatic-only background slideshow behind the hero headline
  useEffect(() => {
    const timer = setInterval(() => {
      setPhotoIndex((prev) => (prev + 1) % HERO_PHOTOS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const tickerItems = [
    t('LANGSUNG DARI PETANI INDONESIA', 'DIRECT FROM INDONESIAN FARMERS'),
    t('50 KOPI DARI 38 PROVINSI', '50 COFFEES ACROSS 38 PROVINCES'),
    t('BANDINGKAN PELABUHAN & BANDARA', 'COMPARE SEAPORTS & AIRPORTS'),
    t('ONGKIR & PAJAK DIHITUNG OTOMATIS', 'AUTO SHIPPING & TAX ESTIMATES'),
    t('CHAT & ASISTEN TOKO NUSAAI', 'NUSAAI CHAT & STORE ASSISTANT'),
    t('LANGGANAN PASOKAN KOPI RUTIN', 'RECURRING COFFEE SUPPLY PLANS'),
  ];

  const problems = [
    {
      num: '01',
      problem: t('Terlalu Banyak Perantara', 'Too Many Middlemen'),
      solution: t(
        'Petani menjual langsung ke pembeli tanpa tengkulak berlapis, sehingga petani mendapat harga layak dan pembeli tahu persis asal kebunnya.',
        'Farmers sell straight to buyers with no broker layers, giving farmers fair pay and buyers verified farm-level origin.'
      ),
    },
    {
      num: '02',
      problem: t('Ongkir & Pajak Tidak Jelas', 'Unclear Shipping & Taxes'),
      solution: t(
        'Biaya kirim antar kota maupun luar negeri sering mengejutkan di akhir. Sistem kami menghitung ongkir, bea masuk, dan pajak sebelum Anda membeli.',
        'Domestic and international fees rarely show up early. We calculate freight, import duty, and tax before you buy.'
      ),
    },
    {
      num: '03',
      problem: t('Sulit Urus Rute Pengiriman', 'Hard to Pick Shipping Routes'),
      solution: t(
        'Asisten pintar otomatis membandingkan pelabuhan dan bandara terdekat dari alamat Anda sehingga Anda cukup memilih opsi terbaik.',
        'Our smart agent compares nearby seaports, airports, or land couriers from your exact address so you just pick the best option.'
      ),
    },
  ];

  const twoRoles = [
    {
      role: 'farmer',
      num: '01',
      icon: Sprout,
      tag: t('Seller · Penjual & Petani', 'Seller · Farmers & Mills'),
      title: t('Penjual (Seller)', 'Seller Account'),
      desc: t(
        'Pasang hasil panen dan harga sendiri, kelola stok kopi langsung dari kebun, buat voucher nego, kontrak harga tetap, dan verifikasi pembayaran dengan aman.',
        'List harvests at your own price, manage stock straight from the farm, create promo vouchers, lock annual contracts, and verify bank transfers transparently.'
      ),
      cta: t('Daftar sebagai Seller', 'Sign up as Seller'),
      tone: 'bg-[#fffdf8] text-[#1c1009]',
    },
    {
      role: 'buyer',
      num: '02',
      icon: ShoppingBag,
      tag: t('Buyer · Pembeli', 'Buyer · Roasters & Importers'),
      title: t('Pembeli (Buyer)', 'Buyer Account'),
      desc: t(
        'Pilih kopi asli dari 38 provinsi (satuan hingga jumlah besar), simpan alamat lengkap, chat lintas bahasa otomatis, dan cek total harga final sebelum bayar.',
        'Source coffee across 38 provinces (samples to bulk), save multiple addresses, chat in any language with auto-translate, and check exact landed cost before paying.'
      ),
      cta: t('Daftar sebagai Buyer', 'Sign up as Buyer'),
      tone: 'bg-[#23140c] text-[#fffdf8]',
    },
  ];

  const steps = [
    {
      num: '01',
      icon: Layers,
      title: t('Pilih dari 38 provinsi', 'Pick from 38 provinces'),
      desc: t(
        'Beli dari satu kebun atau gabungkan stok beberapa penjual dalam satu keranjang.',
        'Order from a single farm or combine multiple sellers into one cart.'
      ),
    },
    {
      num: '02',
      icon: MapPin,
      title: t('Pilih alamat tersimpan', 'Select saved address'),
      desc: t(
        'Simpan alamat sekali saja (Provinsi hingga Kelurahan), lalu pilih kapan pun Anda memesan.',
        'Save full addresses once (province down to village/district) and pick them anytime.'
      ),
    },
    {
      num: '03',
      icon: FileCheck2,
      title: t('Rute & harga dihitung dulu', 'Preview route & total first'),
      desc: t(
        'Asisten pintar otomatis menghitung jarak, pelabuhan/bandara atau kurir darat, dan pajak.',
        'Our agent calculates real distance, port/airport or land couriers, and tax upfront.'
      ),
    },
    {
      num: '04',
      icon: CheckCircle2,
      title: t('Cocok baru checkout', 'Approve only when it fits'),
      desc: t(
        'Jika harga dan rute sudah sesuai, pesanan langsung dibuat dengan verifikasi bukti transfer.',
        'Once the price and route look right, place the order with transparent transfer verification.'
      ),
    },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-canvas text-ink">
      <ScrollProgressBar />

      {/* Sticky Responsive Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[#1c1009] bg-[#23140c] text-[#fffdf8]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-5">
          <Link href="/" className="flex items-center gap-2">
            <CoffeeBeanLogo className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
            <span className="font-display text-base uppercase tracking-tight text-[#fffdf8] sm:text-lg">
              NusaExport
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            <Link
              href="/marketplace"
              className="text-sm font-bold text-[#f0c674] transition-colors hover:text-white"
            >
              {t('Katalog Kopi', 'Coffee Catalog')}
            </Link>
            <HeaderDropdown
              label={t('Jelajahi', 'Explore')}
              items={[
                { href: '#masalah', title: t('Kenapa NusaExport?', 'Why NusaExport?'), desc: t('Solusi nyata untuk petani & pembeli', 'Real solutions for farmers & buyers') },
                { href: '#keunggulan', title: t('Pembeda Utama', 'Key Differences'), desc: t('Beda dari marketplace & web ekspor biasa', 'vs ordinary marketplaces & export sites') },
                { href: '#uji-coba', title: t('Animasi Alur', 'Auto Demo'), desc: t('Lihat cara kerja otomatis 15 detik', '15-second automatic walkthrough') },
                { href: '#peran', title: 'Buyer & Seller', desc: t('Dua akun sederhana tanpa ribet', 'Two simple accounts, zero clutter') },
                { href: '#cara-kerja', title: t('Cara Kerja', 'How It Works'), desc: t('Pilih alamat, cek harga, lalu pesan', 'Address, live quote, then checkout') },
              ]}
            />
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <LanguageToggle compact />
            {isLoggedIn ? (
              <MagneticWrap strength={0.16}>
                <Link
                  href={userRole === 'buyer' || userRole === 'exporter' ? '/marketplace' : '/dashboard'}
                  className="mom-card-sm inline-flex items-center gap-1.5 rounded-lg bg-[#d99a4e] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#1c1009] transition-colors hover:bg-[#f0c674] sm:px-4 sm:py-2 sm:text-xs"
                >
                  {userRole === 'buyer' || userRole === 'exporter'
                    ? t('Marketplace', 'Marketplace')
                    : userRole === 'admin'
                    ? 'Control Panel'
                    : t('Pesanan Masuk', 'Incoming Orders')}{' '}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </MagneticWrap>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-2 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#f3e6d3] transition-colors hover:text-[#f0c674] sm:px-3 sm:py-2 sm:text-xs"
                >
                  {t('Masuk', 'Sign In')}
                </Link>
                <MagneticWrap strength={0.16}>
                  <Link
                    href="/register"
                    className="mom-card-sm inline-flex items-center rounded-lg bg-[#d99a4e] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#1c1009] transition-colors hover:bg-[#f0c674] sm:px-4 sm:py-2 sm:text-xs"
                  >
                    {t('Daftar', 'Join')}
                  </Link>
                </MagneticWrap>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Full-Bleed Hero with Automatic-Only Coffee Photo Slideshow */}
        <section className="relative flex min-h-[460px] items-center overflow-hidden border-b-2 border-[#1c1009] bg-[#2e1a10] text-[#fffdf8] sm:min-h-[580px] lg:min-h-[650px]">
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
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(28,16,9,0.72) 0%, rgba(28,16,9,0.68) 45%, rgba(28,16,9,0.88) 100%)',
              }}
            />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-[1180px] px-4 py-14 text-center sm:px-6 sm:py-24 lg:py-28">
            <span className="hero-welcome-1 mom-pill inline-flex items-center gap-2 rounded-full bg-[#f0c674] px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#1c1009] sm:px-4 sm:text-xs">
              <CoffeeBeanLogo className="h-4 w-4" />
              {t('Perdagangan Langsung Kopi Nusantara', 'Direct-Trade Indonesian Coffee')}
            </span>

            <h1 className="font-display mx-auto mt-5 max-w-5xl break-words text-2xl uppercase leading-[1.12] text-[#fffdf8] drop-shadow-sm sm:mt-6 sm:text-5xl lg:text-6xl">
              <span className="hero-welcome-1 block">
                {t('Dari Petani ke Tangan Anda,', 'From Indonesian Farms to Your Door,')}
              </span>
              <span className="hero-welcome-2 relative mt-2 inline-block pb-2">
                <span className="hero-gold-shimmer">
                  {t('Tanpa Tengkulak & Tanpa Biaya Tersembunyi.', 'Zero Middlemen & Zero Hidden Fees.')}
                </span>
                <span
                  aria-hidden="true"
                  className="hero-underline-sweep absolute inset-x-0 bottom-0 h-1 rounded-full bg-[#d99a4e] sm:h-1.5"
                />
              </span>
            </h1>

            <p className="hero-welcome-3 mx-auto mt-5 max-w-2xl text-sm font-medium leading-relaxed text-[#f6ebdc] sm:mt-6 sm:text-lg">
              {t(
                'Petani Indonesia tidak lagi dirugikan rantai perantara yang panjang, dan pembeli tidak lagi bingung soal ongkir serta pajak lintas negara. Semua biaya dan asal kebun terlihat terang sejak awal.',
                'Indonesian farmers earn directly without broker chains, while buyers see real shipping, routes, and taxes upfront before placing any order.'
              )}
            </p>

            <div className="hero-welcome-4 mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-9 sm:flex-row sm:items-center sm:gap-4">
              <MagneticWrap className="w-full sm:w-auto">
                <Link
                  href="/marketplace"
                  className="mom-card inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d99a4e] px-6 py-3 text-xs font-extrabold uppercase tracking-wide text-[#1c1009] transition-colors hover:bg-[#f0c674] sm:w-auto sm:px-7 sm:py-3.5 sm:text-sm"
                >
                  {t('Jelajahi Katalog Kopi', 'Explore Coffee Catalog')} <ArrowRight className="h-4 w-4" />
                </Link>
              </MagneticWrap>
              <MagneticWrap strength={0.14} className="w-full sm:w-auto">
                <Link
                  href={isLoggedIn ? '/dashboard' : '/register'}
                  className="mom-card inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#fffdf8] px-6 py-3 text-xs font-extrabold uppercase tracking-wide text-[#1c1009] transition-colors hover:bg-[#efe3d0] sm:w-auto sm:px-7 sm:py-3.5 sm:text-sm"
                >
                  {isLoggedIn ? t('Buka Akun Saya', 'Open Dashboard') : t('Buat Akun Sekarang', 'Create Free Account')}
                </Link>
              </MagneticWrap>
            </div>
          </div>
        </section>

        <div className="batik-band" aria-hidden="true" />

        {/* Warm Ochre Marquee Strip */}
        <div className="overflow-hidden border-b-2 border-[#1c1009] bg-[#d99a4e] py-2.5 text-[#1c1009] sm:py-3">
          <div className="animate-marquee gap-8 sm:gap-10">
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <div key={`${item}-${i}`} className="flex shrink-0 items-center gap-3">
                <span className="h-2 w-2 rotate-45 bg-[#9b2c20] sm:h-2.5 sm:w-2.5" />
                <span className="font-display text-[11px] uppercase tracking-wider sm:text-xs">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Problem -> Solution Band */}
        <section id="masalah" className="motif-batik-kawung scroll-mt-20 py-14 sm:py-20">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-5">
            <ScrollReveal className="max-w-3xl">
              <span className="mom-pill inline-block rounded-full bg-[#9b2c20] px-3.5 py-1 text-[11px] font-extrabold uppercase text-[#fffdf8] sm:text-xs">
                {t('Masalah Nyata Yang Kami Selesaikan', 'Real Problems We Solve')}
              </span>
              <h2 className="font-display mt-3 text-2xl uppercase sm:text-4xl">
                {t(
                  'Kenapa Banyak Petani & Pembeli Kopi Kesulitan?',
                  'Why Do Farmers & Coffee Buyers Struggle?'
                )}
              </h2>
            </ScrollReveal>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-10 sm:gap-6 md:grid-cols-3">
              {problems.map((item, idx) => (
                <ScrollReveal key={item.num} delayMs={idx * 90}>
                  <SpotlightTiltCard className="mom-card h-full rounded-2xl bg-[#fffdf8]">
                    <div className="p-5 sm:p-6">
                      <span className="font-display text-2xl text-[#9b2c20]">{item.num}</span>
                      <h3 className="font-display mt-3 text-base uppercase text-[#1c1009] sm:text-lg">
                        {item.problem}
                      </h3>
                      <p className="mt-2.5 text-sm font-medium leading-relaxed text-ink-secondary">
                        {item.solution}
                      </p>
                    </div>
                  </SpotlightTiltCard>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Comparison Table + Auto-Playing Animated Demo */}
        <LiveFeatureSandbox />

        {/* Simplified 2-Role Section: Buyer & Seller */}
        <section id="peran" className="motif-ulos-batak scroll-mt-20 border-t-2 border-[#1c1009] py-14 sm:py-20">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-5">
            <ScrollReveal>
              <span className="mom-pill inline-block rounded-full bg-[#23140c] px-3.5 py-1 text-[11px] font-extrabold uppercase text-[#f0c674] sm:text-xs">
                {t('Dua Akun Sederhana', 'Two Simple Roles')}
              </span>
              <h2 className="font-display mt-3 text-2xl uppercase sm:text-4xl">
                {t('Cukup Pilih: Pembeli Atau Penjual', 'Just Choose: Buyer Or Seller')}
              </h2>
            </ScrollReveal>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-10 sm:gap-6 md:grid-cols-2">
              {twoRoles.map(({ role, num, icon: Icon, tag, title, desc, cta, tone }, idx) => (
                <ScrollReveal key={role} delayMs={idx * 110}>
                  <SpotlightTiltCard className={`mom-card h-full rounded-2xl ${tone}`}>
                    <article className="flex h-full flex-col justify-between p-6 sm:p-8">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-display text-3xl opacity-75">{num}</span>
                          <div className="mom-pill flex h-11 w-11 items-center justify-center rounded-xl bg-[#f0c674] text-[#1c1009]">
                            <Icon className="h-5 w-5" strokeWidth={2.2} />
                          </div>
                        </div>
                        <p className="mt-5 text-xs font-bold uppercase opacity-75">{tag}</p>
                        <h3 className="font-display mt-1 text-xl uppercase sm:text-2xl">{title}</h3>
                        <p className="mt-3 text-sm font-medium leading-relaxed opacity-90">{desc}</p>
                      </div>
                      <Link
                        href={`/register?role=${role}`}
                        className="mt-6 inline-flex items-center gap-2 text-sm font-extrabold uppercase underline-offset-4 hover:underline sm:mt-7"
                      >
                        {cta} <ArrowRight className="h-4 w-4" />
                      </Link>
                    </article>
                  </SpotlightTiltCard>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="cara-kerja" className="motif-songket-parang scroll-mt-20 border-t-2 border-[#1c1009] py-14 sm:py-20">
          <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-start gap-8 px-4 sm:gap-10 sm:px-5 lg:grid-cols-12">
            <ScrollReveal className="lg:col-span-5">
              <span className="mom-pill inline-block rounded-full bg-[#d99a4e] px-3.5 py-1 text-[11px] font-extrabold uppercase text-[#1c1009] sm:text-xs">
                {t('Cara Kerja', 'How It Works')}
              </span>
              <h2 className="font-display mt-3 text-2xl uppercase sm:text-4xl">
                {t('Pilih Alamat, Cek Harga, Baru Checkout', 'Pick Address, Check Quote, Then Checkout')}
              </h2>
              <p className="mt-4 text-sm font-medium leading-relaxed text-ink-secondary">
                {t(
                  'Seperti belanja di marketplace favorit Anda: cukup masuk ke akun, simpan alamat sekali, biarkan sistem menghitung rute dan biaya final secara otomatis, lalu bayar bila sudah cocok.',
                  'Just like your favorite marketplace: sign in, save your address once, let our system calculate routes and total cost automatically, and check out only when you agree.'
                )}
              </p>
            </ScrollReveal>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {steps.map(({ num, icon: Icon, title, desc }, idx) => (
                <ScrollReveal key={num} delayMs={idx * 75}>
                  <SpotlightTiltCard className="mom-card-sm h-full rounded-xl bg-[#fffdf8]">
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
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        <div className="batik-band" aria-hidden="true" />
        <section className="ulos-surface border-t border-[#1c1009] py-12 text-[#fffdf8] sm:py-16">
          <ScrollReveal className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-5">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase text-[#f0c674]">
                <ShieldCheck className="h-4 w-4" /> {t('Siap Mulai?', 'Ready to Start?')}
              </div>
              <h2 className="font-display mt-2 text-xl uppercase sm:text-4xl">
                {t(
                  'Pesan Kopi Nusantara Atau Jual Hasil Panen Hari Ini.',
                  'Order Indonesian Coffee Or List Your Harvest Today.'
                )}
              </h2>
            </div>
            <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
              <Link
                href="/login"
                className="mom-card-sm flex-1 rounded-xl bg-[#fffdf8] px-5 py-3 text-center text-xs font-extrabold uppercase text-[#1c1009] hover:bg-[#efe3d0] sm:flex-none sm:text-sm"
              >
                {t('Masuk', 'Sign In')}
              </Link>
              <MagneticWrap className="flex-1 sm:flex-none">
                <Link
                  href="/register"
                  className="mom-card-sm inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d99a4e] px-6 py-3 text-xs font-extrabold uppercase text-[#1c1009] hover:bg-[#f0c674] sm:w-auto sm:text-sm"
                >
                  {t('Daftar Gratis', 'Join Free')} <ArrowRight className="h-4 w-4" />
                </Link>
              </MagneticWrap>
            </div>
          </ScrollReveal>
        </section>
      </main>

      <footer className="motif-tenun-footer border-t-2 border-[#1c1009] py-6 text-[#d5bfa3]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 px-4 text-xs font-semibold sm:px-5">
          <span className="flex items-center gap-2">
            <CoffeeBeanLogo className="h-5 w-5" />
            {t('NusaExport · Perdagangan Langsung Kopi Nusantara', 'NusaExport · Direct-Trade Indonesian Coffee')}
          </span>
          <span>{t('Dari kebun petani Indonesia langsung ke tangan Anda', 'Straight from Indonesian farms to your door')}</span>
        </div>
      </footer>

      <BackToTopButton />
    </div>
  );
}
