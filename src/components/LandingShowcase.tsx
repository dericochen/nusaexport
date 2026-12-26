'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BackToTopButton,
  HeaderDropdown,
  MagneticWrap,
  SpotlightTiltCard,
} from './MotionPrimitives';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coffee,
  FileCheck2,
  Layers,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Truck,
} from 'lucide-react';

interface SlideItem {
  id: string;
  image: string;
  stage: string;
  title: string;
  caption: string;
  origin: string;
  metricLabel: string;
  metricValue: string;
}

const SLIDES: SlideItem[] = [
  {
    id: 'harvest',
    image: '/images/slide-harvest.jpg',
    stage: 'Langkah 1 · Dari Kebun Petani',
    title: 'Dipetik langsung dari kebun petani Indonesia yang jelas asalnya',
    caption:
      'Petani mencatat hasil panen, jumlah stok, dan lokasi kebunnya agar pembeli tahu persis dari mana biji kopi berasal dan petani mendapat harga yang adil.',
    origin: 'Aceh, Sulawesi, Bali, Lampung, hingga Jambi',
    metricLabel: 'Kondisi biji kopi',
    metricValue: 'Kering & Siap Kirim',
  },
  {
    id: 'mill',
    image: '/images/slide-mill.jpg',
    stage: 'Langkah 2 · Dijemur & Dipilih',
    title: 'Biji kopi disortir rapi agar kualitasnya tetap terjaga',
    caption:
      'Setelah dipanen, petani dan kelompok tani mengeringkan serta memilih biji terbaik. Harga satuan maupun harga grosir tertulis jelas sejak awal.',
    origin: 'Langsung dari petani & kelompok tani daerah',
    metricLabel: 'Kualitas rasa',
    metricValue: 'Pilihan Terbaik',
  },
  {
    id: 'export',
    image: '/images/slide-export.jpg',
    stage: 'Langkah 3 · Dikirim ke Tujuan',
    title: 'Pengiriman ke luar negeri maupun dalam negeri dihitung otomatis',
    caption:
      'Pembeli cukup memilih jumlah kopi dan negara tujuan. Sistem membantu menghitung ongkos kirim, perkiraan pajak, hingga kelengkapan surat sebelum barang dikirim.',
    origin: 'Dikirim ke Jerman, Jepang, Amerika, Singapura, & kota lain',
    metricLabel: 'Pengiriman & surat',
    metricValue: 'Dihitung Otomatis',
  },
];

const ORIGIN_TICKER = [
  'Kopi dari Aceh · Wangi rempah & lembut',
  'Kopi dari Sulawesi · Kaya rasa & manis alami',
  'Kopi dari Lampung · Mantap & cocok untuk susu',
  'Kopi dari Bali · Segar dengan sentuhan buah',
  'Kopi dari Jambi · Unik & beraroma khas',
  'Kirim mudah ke dalam negeri maupun luar negeri',
];

const JOURNEY_STAGES = [
  {
    idx: 0,
    title: '1. Kebun Petani',
    meta: 'Asal jelas',
    detail: 'Petani mencatat hasil panen dan lokasi kebun yang terverifikasi.',
    badge: 'Terlacak dari sumbernya',
  },
  {
    idx: 1,
    title: '2. Stok Siap Jual',
    meta: 'Harga transparan',
    detail: 'Kelompok tani menggabungkan hasil panen dan memasang harga yang jelas.',
    badge: 'Bisa beli satuan atau jumlah besar',
  },
  {
    idx: 2,
    title: '3. Konfirmasi & Kirim',
    meta: 'Aman dua pihak',
    detail: 'Pembeli dan petani sama-sama menyetujui pesanan sebelum barang dikirim.',
    badge: 'Ongkir & surat diurus otomatis',
  },
];

export default function LandingShowcase({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeStage, setActiveStage] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroCardRef = useRef<HTMLDivElement | null>(null);
  const slideOverlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % JOURNEY_STAGES.length);
    }, 3400);
    return () => clearInterval(timer);
  }, []);

  // Safe GSAP 3D animations: text & cards ALWAYS stay visible (never trapped at opacity: 0)
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Gentle vertical + 3D lift on hero text without hiding content
      gsap.fromTo(
        '.hero-stagger',
        { y: 18, rotateX: 6, transformPerspective: 1000 },
        {
          y: 0,
          rotateX: 0,
          duration: 0.7,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );

      // Gentle floating depth badges on hero 3D card
      gsap.to('.hero-depth-chip', {
        y: -7,
        duration: 2.6,
        stagger: 0.5,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      // Scroll-linked 3D perspective lift on gallery showcase (stays opacity: 1)
      gsap.fromTo(
        '.gallery-3d-frame',
        {
          rotateX: 8,
          scale: 0.96,
          y: 28,
          transformPerspective: 1200,
          transformOrigin: 'center top',
        },
        {
          rotateX: 0,
          scale: 1,
          y: 0,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '#galeri',
            start: 'top 90%',
            end: 'top 35%',
            scrub: 0.5,
          },
        }
      );

      // Subtle 3D tilt-in for role cards (immediateRender: false keeps them always visible)
      gsap.fromTo(
        '.role-3d-card',
        { y: 26, rotateX: 8, transformPerspective: 1000 },
        {
          y: 0,
          rotateX: 0,
          duration: 0.65,
          stagger: 0.1,
          ease: 'power2.out',
          immediateRender: false,
          clearProps: 'transform',
          scrollTrigger: {
            trigger: '#peran',
            start: 'top 85%',
            once: true,
          },
        }
      );

      // Subtle 3D lift-in for how-it-works cards
      gsap.fromTo(
        '.step-3d-card',
        { y: 22, rotateX: 7, transformPerspective: 900 },
        {
          y: 0,
          rotateX: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power2.out',
          immediateRender: false,
          clearProps: 'transform',
          scrollTrigger: {
            trigger: '#cara-kerja',
            start: 'top 85%',
            once: true,
          },
        }
      );

      // Pointer-reactive 3D tilt on Hero journey card
      const card = heroCardRef.current;
      let removeListeners: (() => void) | undefined;
      if (card) {
        const rotXTo = gsap.quickTo(card, 'rotationX', { duration: 0.45, ease: 'power3.out' });
        const rotYTo = gsap.quickTo(card, 'rotationY', { duration: 0.45, ease: 'power3.out' });
        const onMove = (e: PointerEvent) => {
          const rect = card.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width - 0.5;
          const py = (e.clientY - rect.top) / rect.height - 0.5;
          rotYTo(px * 10);
          rotXTo(-py * 8);
        };
        const onLeave = () => {
          rotXTo(0);
          rotYTo(0);
        };
        card.addEventListener('pointermove', onMove);
        card.addEventListener('pointerleave', onLeave);
        removeListeners = () => {
          card.removeEventListener('pointermove', onMove);
          card.removeEventListener('pointerleave', onLeave);
        };
      }

      ScrollTrigger.refresh();
      return () => {
        removeListeners?.();
      };
    }, rootRef);

    return () => mm.revert();
  }, []);

  // Crisp 3D slide caption transition without hiding text
  useEffect(() => {
    const el = slideOverlayRef.current;
    if (!el) return;
    gsap.fromTo(
      el,
      { y: 12, rotateX: 5, transformPerspective: 900 },
      { y: 0, rotateX: 0, duration: 0.45, ease: 'power2.out', clearProps: 'transform' }
    );
  }, [slideIndex]);

  const currentSlide = SLIDES[slideIndex];

  return (
    <div ref={rootRef} className="min-h-screen bg-canvas text-ink">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#332218] bg-roast/95 text-[#f7efe4] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-caramel text-roast">
              <Coffee className="h-4 w-4" strokeWidth={2} />
            </div>
            <span className="text-base font-semibold tracking-tight text-[#fff9f0]">NusaExport</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-[#cbb9a6] md:flex">
            <Link href="/marketplace" className="font-medium text-crema transition-colors hover:text-white">
              Lihat Katalog Kopi
            </Link>
            <HeaderDropdown
              label="Jelajahi"
              items={[
                { href: '#galeri', title: 'Cerita Perjalanan', desc: 'Tahapan dari kebun petani ke tujuan Anda' },
                { href: '#peran', title: 'Pilih Peran Anda', desc: 'Untuk petani, pengekspor, dan pembeli' },
                { href: '#cara-kerja', title: 'Cara Kerja', desc: 'Ongkir otomatis & persetujuan dua pihak' },
              ]}
            />
            <HeaderDropdown
              label="Akses Akun"
              items={[
                { href: '/login', title: 'Masuk Akun', desc: 'Lanjutkan pesanan atau kelola stok Anda' },
                { href: '/register', title: 'Daftar Gratis', desc: 'Buat akun petani, pengekspor, atau pembeli' },
                { href: '/forgot-password', title: 'Lupa Password', desc: 'Pulihkan akun lewat verifikasi email' },
              ]}
            />
          </nav>

          <div className="flex items-center gap-4">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-caramel px-4 py-2 text-sm font-medium text-roast transition-colors hover:bg-crema"
              >
                Buka Akun Saya
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-sm font-medium text-[#d8c7b4] transition-colors hover:text-white">
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-lg bg-caramel px-4 py-2 text-sm font-medium text-roast transition-colors hover:bg-crema"
                >
                  Daftar Gratis
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-roast text-[#f7efe4]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'radial-gradient(circle at 18% 20%, #4d2e1b 0%, transparent 48%), radial-gradient(circle at 82% 75%, #1d4230 0%, transparent 46%)',
            }}
          />

          <div className="relative mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-24">
            <div className="lg:col-span-6" style={{ perspective: '1000px' }}>
              <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-[#443022] bg-[#261810] px-3.5 py-1.5 text-xs text-crema">
                <Coffee className="h-3.5 w-3.5 text-caramel" />
                <span>Belanja kopi langsung dari petani Indonesia</span>
              </div>

              <h1 className="hero-stagger mt-5 text-4xl font-semibold leading-[1.15] tracking-tight text-[#fffaf2] sm:text-[46px]">
                Beli kopi asli Indonesia langsung dari petani, pengiriman dihitung otomatis
              </h1>

              <p className="hero-stagger mt-5 max-w-xl text-base leading-relaxed text-[#d7c6b4]">
                Tidak perlu bingung soal urusan kirim ke luar negeri atau cari perantara. Anda bisa memesan kopi dalam jumlah kecil maupun besar langsung dari petani Indonesia. Asisten pintar kami membantu menghitung ongkos kirim, pajak, dan surat-surat — Anda cukup memeriksa lalu menyetujui.
              </p>

              <div className="hero-stagger mt-8 flex flex-wrap items-center gap-3">
                <MagneticWrap>
                  <Link
                    href="/marketplace"
                    className="inline-flex items-center gap-2 rounded-lg bg-caramel px-5 py-2.5 text-sm font-semibold text-roast transition-all duration-200 hover:bg-crema hover:shadow-lg active:scale-[0.98]"
                  >
                    Lihat Katalog Kopi
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </MagneticWrap>
                <MagneticWrap strength={0.14}>
                  <Link
                    href={isLoggedIn ? '/dashboard' : '/register'}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#4a3526] bg-[#261810] px-5 py-2.5 text-sm font-medium text-[#f2e6d8] transition-colors hover:border-caramel/60 hover:text-white"
                  >
                    {isLoggedIn ? 'Buka Dashboard' : 'Buat Akun Baru'}
                  </Link>
                </MagneticWrap>
              </div>

              <div className="hero-stagger mt-9 grid grid-cols-3 gap-4 border-t border-[#342318] pt-6">
                <div>
                  <p className="text-lg font-semibold text-crema">Tanpa Perantara</p>
                  <p className="mt-0.5 text-xs text-[#cbb8a4]">Langsung dari kebun</p>
                </div>
                <div>
                  <p className="text-lg font-semibold text-crema">Biaya Jelas</p>
                  <p className="mt-0.5 text-xs text-[#cbb8a4]">Ongkir dihitung otomatis</p>
                </div>
                <div>
                  <p className="text-lg font-semibold text-crema">Aman & Jujur</p>
                  <p className="mt-0.5 text-xs text-[#cbb8a4]">Disetujui dua pihak</p>
                </div>
              </div>
            </div>

            {/* Interactive 3D Pointer-Reactive Journey Card */}
            <div className="lg:col-span-6" style={{ perspective: '1200px' }}>
              <div
                ref={heroCardRef}
                style={{ transformStyle: 'preserve-3d' }}
                className="relative rounded-2xl border border-[#3d2a1e] bg-[#23160f]/95 p-6 shadow-2xl will-change-transform"
              >
                <div
                  style={{ transform: 'translateZ(30px)' }}
                  className="hero-depth-chip pointer-events-none absolute -right-2 -top-4 hidden rounded-lg border border-[#593d29] bg-[#2c1c12] px-3 py-1.5 text-xs font-medium text-crema shadow-xl sm:block"
                >
                  Asal Kebun Jelas & Terverifikasi
                </div>
                <div
                  style={{ transform: 'translateZ(26px)' }}
                  className="hero-depth-chip pointer-events-none absolute -bottom-4 -left-2 hidden rounded-lg border border-[#2d6d4d] bg-[#163827] px-3 py-1.5 text-xs font-medium text-[#a5e7c4] shadow-xl sm:block"
                >
                  Ongkir & Pajak Diurus Otomatis
                </div>

                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3a281d] pb-4"
                  style={{ transform: 'translateZ(14px)' }}
                >
                  <div>
                    <p className="text-xs font-medium text-caramel">Contoh alur pesanan</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#fff9f0]">
                      Pesan kopi dari kebun hingga sampai tujuan
                    </p>
                  </div>
                  <span className="rounded-md border border-[#2d6d4d] bg-[#163827] px-2.5 py-1 text-xs font-medium text-[#9be0bc]">
                    Terverifikasi
                  </span>
                </div>

                <div className="mt-5 space-y-3 border-l-2 border-[#473123] pl-5">
                  {JOURNEY_STAGES.map((st) => {
                    const isActive = activeStage === st.idx;
                    return (
                      <button
                        key={st.idx}
                        type="button"
                        onClick={() => setActiveStage(st.idx)}
                        className={`relative block w-full rounded-xl border p-3.5 text-left transition-all duration-300 ${
                          isActive
                            ? 'border-caramel/75 bg-[#2f1e14] shadow-md'
                            : 'border-[#352419] bg-[#1d120c]/80 hover:border-[#4c3424]'
                        }`}
                      >
                        <span
                          className={`absolute -left-[27px] top-4 h-2.5 w-2.5 rounded-full ring-4 ring-[#23160f] transition-colors duration-300 ${
                            isActive ? 'bg-caramel' : 'bg-[#5c4232]'
                          }`}
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-crema">{st.title}</span>
                          <span className="text-[11px] text-[#cbb8a4]">{st.meta}</span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#efe4d6]">{st.detail}</p>
                        <p className="mt-1.5 text-[11px] font-medium text-caramel">{st.badge}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Warm Marquee Strip */}
          <div className="overflow-hidden border-t border-[#342318] bg-[#140c07] py-3.5">
            <div className="animate-marquee gap-10">
              {[...ORIGIN_TICKER, ...ORIGIN_TICKER].map((item, i) => (
                <div key={`${item}-${i}`} className="flex shrink-0 items-center gap-3 text-xs text-[#d6c5b3]">
                  <span className="h-1.5 w-1.5 rounded-full bg-caramel" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Visual Story Carousel */}
        <section id="galeri" className="scroll-mt-20 mx-auto max-w-[1280px] px-6 py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-caramel">Perjalanan kopi Indonesia</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Lihat bagaimana kopi sampai dari kebun ke tangan Anda
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Gambar sebelumnya"
                onClick={() => setSlideIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-ink transition-colors hover:border-caramel hover:bg-surface-muted"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Gambar berikutnya"
                onClick={() => setSlideIndex((prev) => (prev + 1) % SLIDES.length)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-ink transition-colors hover:border-caramel hover:bg-surface-muted"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-7" style={{ perspective: '1200px' }}>
            <div className="gallery-3d-frame overflow-hidden rounded-2xl border border-border bg-roast shadow-xl will-change-transform">
              <div className="relative aspect-[16/9] max-h-[540px] w-full overflow-hidden">
                {SLIDES.map((s, idx) => {
                  const active = idx === slideIndex;
                  return (
                    <div
                      key={s.id}
                      className={`absolute inset-0 transition-opacity duration-700 ${
                        active ? 'z-10 opacity-100' : 'z-0 opacity-0'
                      }`}
                    >
                      <img
                        src={s.image}
                        alt={s.title}
                        className={`h-full w-full object-cover ${active ? 'animate-ken-burns' : ''}`}
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(to top, rgba(20,12,7,0.92) 0%, rgba(20,12,7,0.48) 50%, rgba(20,12,7,0.12) 100%)',
                        }}
                      />
                    </div>
                  );
                })}

                {/* Slide Overlay Content — always crisp & opaque */}
                <div ref={slideOverlayRef} className="absolute inset-x-0 bottom-0 z-20 p-6 sm:p-8">
                  <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                    <div className="max-w-2xl">
                      <span className="inline-block rounded-md border border-caramel/55 bg-[#23160f]/95 px-2.5 py-1 text-xs font-medium text-crema">
                        {currentSlide.stage}
                      </span>
                      <h3 className="mt-3 text-2xl font-semibold text-[#fffaf2] sm:text-3xl">
                        {currentSlide.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#f0e3d5]">
                        {currentSlide.caption}
                      </p>
                      <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-crema">
                        <MapPin className="h-3.5 w-3.5 text-caramel" />
                        {currentSlide.origin}
                      </p>
                    </div>

                    <div className="shrink-0 rounded-xl border border-[#4b3425] bg-[#1c120b]/95 px-4 py-3 text-left">
                      <p className="text-xs text-[#cbb8a4]">{currentSlide.metricLabel}</p>
                      <p className="mt-0.5 text-base font-semibold text-[#fff9f0]">
                        {currentSlide.metricValue}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Slide Selector Tabs */}
              <div className="grid grid-cols-1 divide-y divide-[#352419] border-t border-[#352419] bg-[#180f0a] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {SLIDES.map((s, idx) => {
                  const active = idx === slideIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      className={`relative px-4 py-3.5 text-left transition-colors ${
                        active ? 'bg-[#261810] text-[#fff9f0]' : 'text-[#b5a08c] hover:text-[#f0e3d5]'
                      }`}
                    >
                      <p className="text-[11px] font-medium text-caramel">{s.stage}</p>
                      <p className="mt-0.5 truncate text-xs font-medium">{s.title}</p>
                      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-[#322117]">
                        {active && (
                          <div key={`bar-${slideIndex}`} className="animate-slide-progress h-full bg-caramel" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Roles Section — Plain Indonesian, always visible */}
        <section id="peran" className="scroll-mt-20 border-t border-border bg-surface py-20">
          <div className="mx-auto max-w-[1280px] px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-caramel">Pilih sesuai kebutuhan Anda</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Satu tempat untuk petani, penjual, dan pembeli kopi
              </h2>
              <p className="mt-2 text-sm text-ink-secondary">
                Siapa pun bisa mulai dengan mudah — baik Anda ingin menjual hasil kebun, mengirim kopi ke luar negeri, atau sekadar membeli untuk usaha kedai Anda.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {[
                {
                  role: 'farmer',
                  icon: Sprout,
                  tag: 'Penjual & Kebun',
                  title: 'Petani / Kelompok Tani',
                  desc: 'Catat hasil panen, pasang harga sendiri, tampilkan kopi di katalog, dan terima pesanan langsung dari pembeli tanpa banyak perantara.',
                  cta: 'Daftar sebagai Petani',
                },
                {
                  role: 'exporter',
                  icon: Truck,
                  tag: 'Pengirim Jumlah Besar',
                  title: 'Pengekspor',
                  desc: 'Gabungkan kopi dari beberapa petani sekaligus untuk pesanan besar. Biarkan asisten pintar menyiapkan hitungan biaya dan daftar surat pengiriman.',
                  cta: 'Daftar sebagai Pengekspor',
                },
                {
                  role: 'buyer',
                  icon: ShoppingBag,
                  tag: 'Pembeli & Pemilik Usaha',
                  title: 'Pembeli Kopi',
                  desc: 'Pesan kopi asli Indonesia mulai dari sampel kecil untuk mencoba rasa, hingga pembelian dalam jumlah besar dengan ongkos kirim yang jelas.',
                  cta: 'Daftar sebagai Pembeli',
                },
              ].map(({ role, icon: Icon, tag, title, desc, cta }) => (
                <SpotlightTiltCard
                  key={role}
                  className="role-3d-card group rounded-2xl border border-border bg-canvas hover:border-caramel hover:shadow-lg"
                >
                  <article className="flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-roast text-crema transition-colors group-hover:bg-accent group-hover:text-white">
                          <Icon className="h-5 w-5" strokeWidth={1.6} />
                        </div>
                        <span className="text-xs font-medium text-ink-muted">{tag}</span>
                      </div>
                      <h3 className="mt-5 text-lg font-semibold text-ink">{title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{desc}</p>
                    </div>
                    <Link
                      href={`/register?role=${role}`}
                      className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent transition-colors hover:text-accent-hover"
                    >
                      {cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </article>
                </SpotlightTiltCard>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Section — Plain, Friendly Indonesian */}
        <section id="cara-kerja" className="scroll-mt-20 border-t border-border bg-canvas py-20">
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-start gap-10 px-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-caramel">Cara kerja yang sederhana</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Urusan rumit dibantu otomatis, keputusan tetap di tangan Anda
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                Anda tidak perlu hafal aturan bea cukai atau cara menghitung ongkos kirim luar negeri. Sistem kami merangkum semuanya dalam bahasa yang jelas, dan baru berjalan setelah Anda menekan tombol setuju.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  icon: Layers,
                  title: '1. Pilih kopi dari banyak petani',
                  desc: 'Anda bisa memilih satu petani saja atau menggabungkan stok dari beberapa kebun dalam satu kali pesan.',
                },
                {
                  icon: MapPin,
                  title: '2. Asal kebun dipastikan jelas',
                  desc: 'Setiap pesanan menampilkan daerah asal dan catatan kebun supaya Anda yakin kopi benar-benar terpercaya.',
                },
                {
                  icon: FileCheck2,
                  title: '3. Ongkir & surat dihitung otomatis',
                  desc: 'Masukkan alamat tujuan Anda, lalu sistem langsung menghitung total harga, biaya kirim, dan dokumen yang dibutuhkan.',
                },
                {
                  icon: CheckCircle2,
                  title: '4. Disetujui kedua belah pihak',
                  desc: 'Pembeli dan petani sama-sama mengonfirmasi pesanan sebelum pembayaran diteruskan dan kopi dikirimkan.',
                },
              ].map(({ icon: Icon, title, desc }) => (
                <SpotlightTiltCard
                  key={title}
                  className="step-3d-card h-full rounded-xl border border-border bg-surface hover:border-caramel/70 hover:shadow-md"
                >
                  <div className="p-5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
                      <Icon className="h-4 w-4" strokeWidth={1.75} />
                    </div>
                    <h3 className="mt-3.5 text-sm font-semibold text-ink">{title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{desc}</p>
                  </div>
                </SpotlightTiltCard>
              ))}
            </div>
          </div>
        </section>

        {/* Closing Call to Action */}
        <section className="border-t border-[#342318] bg-roast py-16 text-[#f7efe4]">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 px-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-caramel">
                <ShieldCheck className="h-4 w-4" />
                <span>Siap mencoba?</span>
              </div>
              <h2 className="mt-2 text-2xl font-semibold text-[#fffaf2]">
                Mulai jelajahi kopi asli Indonesia atau jual hasil kebun Anda hari ini
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="rounded-lg border border-[#4c3525] bg-[#261810] px-4 py-2.5 text-sm font-medium text-[#f2e6d8] transition-colors hover:border-caramel"
              >
                Masuk
              </Link>
              <MagneticWrap>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-lg bg-caramel px-5 py-2.5 text-sm font-semibold text-roast transition-colors hover:bg-crema"
                >
                  Daftar Gratis
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </MagneticWrap>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#2d1e15] bg-[#140c07] py-6 text-[#b5a08c]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-6 text-xs">
          <span className="flex items-center gap-2">
            <Coffee className="h-3.5 w-3.5 text-caramel" />
            NusaExport · Belanja & Kirim Kopi Asli Indonesia
          </span>
          <span>Dari kebun petani langsung ke tangan pembeli</span>
        </div>
      </footer>
      <BackToTopButton />
    </div>
  );
}
