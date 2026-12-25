'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Factory,
  FileCheck2,
  Layers,
  MapPin,
  ShieldCheck,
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
  code: string;
}

const SLIDES: SlideItem[] = [
  {
    id: 'harvest',
    image: '/images/slide-harvest.jpg',
    stage: '01 · Kebun Petani',
    title: 'Panen petik merah dengan koordinat kebun terverifikasi',
    caption:
      'Petani dan koperasi mencatat lot panen, kadar air, harga kebun, serta titik GPS untuk kepatuhan EUDR sebelum dijual langsung ke pembeli global maupun pengekspor.',
    origin: 'Aceh Tengah · Dataran Tinggi Gayo (1.450 mdpl)',
    metricLabel: 'Standar kadar air',
    metricValue: '11.4% – 12.0%',
    code: 'LOT-GYO-041',
  },
  {
    id: 'mill',
    image: '/images/slide-mill.jpg',
    stage: '02 · Pasca-Panen Koperasi',
    title: 'Kurasi batch green bean ekspor langsung dari hulu',
    caption:
      'Petani dan koperasi mengolah hasil panen menjadi batch Washed, Wet-Hulled, atau Honey lengkap dengan skor cupping, MOQ, dan harga borongan transparan tanpa perantara.',
    origin: 'Tana Toraja & Gayo · Fasilitas Pasca-Panen Koperasi',
    metricLabel: 'Skor cupping spesialti',
    metricValue: '85.2 – 86.8 SCA',
    code: 'BTC-TRJ-204',
  },
  {
    id: 'export',
    image: '/images/slide-export.jpg',
    stage: '03 · Pengapalan Ekspor',
    title: 'Alokasi lintas koperasi siap kontainer dan Export Pack PDF',
    caption:
      'Pembeli global dan pengekspor menggabungkan pasokan beberapa koperasi petani, menjalankan agen rute & tarif AI, melewati Gate 1 & Gate 2, hingga dokumen ekspor resmi terbit.',
    origin: 'Belawan & Tanjung Priok → Hamburg · Kyoto · Seattle',
    metricLabel: 'Kode HS & kepatuhan',
    metricValue: 'HS 0901.11 · EUDR',
    code: 'PO-NUSA-2026-014',
  },
];

const ORIGIN_TICKER = [
  'Arabika Gayo · Aceh Tengah · SCA 86.4',
  'Arabika Toraja Sesean · Sulawesi · SCA 85.2',
  'Fine Robusta Lampung Barat · Sumatra · SCA 81.8',
  'Arabika Kintamani · Bangli, Bali · EUDR Verified',
  'Liberika Gambut Tungkal · Jambi · Specialty',
  'HS 0901.11.20 · Jerman · Jepang · Amerika Serikat',
];

const LEDGER_STAGES = [
  {
    idx: 0,
    title: 'Tahap 1 · Kebun Petani',
    meta: '3 lot terverifikasi EUDR',
    detail: 'LOT-GYO-041 (1.400 kg) · LOT-TRJ-019 (950 kg)',
    badge: 'GPS 4.63, 96.84',
  },
  {
    idx: 1,
    title: 'Tahap 2 · Batch Koperasi Petani',
    meta: 'Gate 2 · 2/2 disetujui',
    detail: 'Koperasi Gayo (1.800 kg) + Koperasi Toraja (400 kg)',
    badge: 'BTC-GYO-101 · BTC-TRJ-204',
  },
  {
    idx: 2,
    title: 'Tahap 3 · Pengekspor & Export Pack',
    meta: '$19,954.00 · CIF Jerman',
    detail: 'Gate 1 + Gate 2 selesai · SHA-256 tercatat · PDF Siap',
    badge: 'PO-NUSA-2026-014',
  },
];

function Reveal({
  children,
  className = '',
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`${visible ? 'reveal-visible' : 'reveal-hidden'} ${className}`}
    >
      {children}
    </div>
  );
}

export default function LandingShowcase({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeStage, setActiveStage] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroCardRef = useRef<HTMLDivElement | null>(null);
  const slideOverlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % LEDGER_STAGES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  // GSAP + ScrollTrigger + 3D perspective motion with reduced-motion respect
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add(
      {
        motionOk: '(prefers-reduced-motion: no-preference)',
      },
      (context) => {
        if (!context.conditions?.motionOk) return;

        // Hero staggered 3D lift entrance
        gsap.from('.hero-stagger', {
          y: 26,
          opacity: 0,
          rotateX: 12,
          transformOrigin: 'center bottom',
          duration: 0.78,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform',
        });

        // Subtle continuous 3D parallax float on hero depth badges
        gsap.to('.hero-depth-chip', {
          y: -8,
          duration: 2.6,
          stagger: 0.45,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        // Scroll-linked 3D perspective tilt into view for gallery showcase
        gsap.fromTo(
          '.gallery-3d-frame',
          {
            rotateX: 10,
            scale: 0.94,
            y: 44,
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
              start: 'top 82%',
              end: 'top 30%',
              scrub: 0.65,
            },
          }
        );

        // Role cards 3D fan-in on scroll
        gsap.from('.role-3d-card', {
          y: 38,
          opacity: 0,
          rotateY: -10,
          rotateX: 8,
          transformPerspective: 1000,
          duration: 0.72,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: '#peran',
            start: 'top 76%',
            once: true,
          },
        });

        // Agentic step cards 3D depth rise on scroll
        gsap.from('.agent-3d-card', {
          y: 28,
          opacity: 0,
          rotateX: 12,
          transformPerspective: 900,
          duration: 0.65,
          stagger: 0.09,
          ease: 'power2.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: '#agen',
            start: 'top 78%',
            once: true,
          },
        });

        // Pointer-reactive 3D tilt on Hero Supply-to-Export ledger
        const card = heroCardRef.current;
        if (card) {
          const rotXTo = gsap.quickTo(card, 'rotationX', { duration: 0.45, ease: 'power3.out' });
          const rotYTo = gsap.quickTo(card, 'rotationY', { duration: 0.45, ease: 'power3.out' });
          const onMove = (e: PointerEvent) => {
            const rect = card.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width - 0.5;
            const py = (e.clientY - rect.top) / rect.height - 0.5;
            rotYTo(px * 12);
            rotXTo(-py * 10);
          };
          const onLeave = () => {
            rotXTo(0);
            rotYTo(0);
          };
          card.addEventListener('pointermove', onMove);
          card.addEventListener('pointerleave', onLeave);
          return () => {
            card.removeEventListener('pointermove', onMove);
            card.removeEventListener('pointerleave', onLeave);
          };
        }
      },
      rootRef
    );

    return () => mm.revert();
  }, []);

  // Subtle 3D text entrance whenever active carousel slide changes
  useEffect(() => {
    if (!slideOverlayRef.current) return;
    gsap.fromTo(
      slideOverlayRef.current,
      { y: 14, opacity: 0.35, rotateX: 8, transformPerspective: 900 },
      { y: 0, opacity: 1, rotateX: 0, duration: 0.5, ease: 'power2.out' }
    );
  }, [slideIndex]);

  const currentSlide = SLIDES[slideIndex];

  return (
    <div ref={rootRef} className="min-h-screen bg-canvas text-ink">
      {/* Top Navigation on Deep Roast */}
      <header className="sticky top-0 z-30 border-b border-[#332218] bg-roast/95 text-[#f7efe4] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-caramel text-roast">
              <Coffee className="h-4 w-4" strokeWidth={2} />
            </div>
            <span className="text-base font-semibold tracking-tight text-[#fff9f0]">NusaExport</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-[#cbb9a6] md:flex">
            <Link href="/marketplace" className="font-medium text-crema transition-colors hover:text-white">
              Katalog Marketplace
            </Link>
            <a href="#galeri" className="transition-colors hover:text-[#fff9f0]">Galeri ekspor</a>
            <a href="#peran" className="transition-colors hover:text-[#fff9f0]">Peran B2B</a>
            <a href="#agen" className="transition-colors hover:text-[#fff9f0]">Agen & persetujuan</a>
          </nav>

          <div className="flex items-center gap-4">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-caramel px-4 py-2 text-sm font-medium text-roast transition-colors hover:bg-crema"
              >
                Buka ruang kerja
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
                  Daftar akun
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Espresso Roast Hero Section */}
        <section className="relative overflow-hidden bg-roast text-[#f7efe4]">
          {/* Subtle warm coffee-roast ambient depth (strictly warm neutral tones) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'radial-gradient(circle at 18% 20%, #4d2e1b 0%, transparent 48%), radial-gradient(circle at 82% 75%, #1d4230 0%, transparent 46%)',
            }}
          />

          <div className="relative mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-22">
            <div className="lg:col-span-6" style={{ perspective: '1000px' }}>
              <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-[#443022] bg-[#261810] px-3 py-1 text-xs text-crema">
                <Coffee className="h-3.5 w-3.5 text-caramel" />
                <span>Khusus Roastery & Importir Kopi Global · Langsung dari Hulu Indonesia</span>
              </div>

              <h1 className="hero-stagger mt-5 text-4xl font-semibold leading-[1.13] tracking-tight text-[#fffaf2] sm:text-[46px]">
                Beli kopi spesialti Indonesia secara borongan, rute & tarif diatur agen AI
              </h1>

              <p className="hero-stagger mt-5 max-w-xl text-base leading-relaxed text-[#cbb8a4]">
                Dibangun khusus untuk roastery dan importir kopi global (25 kg hingga kontainer penuh). Beli kopi terverifikasi langsung dari petani dan koperasi Indonesia tanpa perantara berlapis, biarkan agen menghitung rute pelabuhan, bea masuk FTA/CEPA, serta kepatuhan EUDR — sementara persetujuan akhir tetap di tangan manusia.
              </p>

              <div className="hero-stagger mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/marketplace"
                  className="inline-flex items-center gap-2 rounded-lg bg-caramel px-5 py-2.5 text-sm font-semibold text-roast transition-transform duration-200 hover:bg-crema active:scale-[0.98]"
                >
                  Belanja Borongan di Katalog
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={isLoggedIn ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#4a3526] bg-[#261810] px-5 py-2.5 text-sm font-medium text-[#f2e6d8] transition-colors hover:border-caramel/60 hover:text-white"
                >
                  {isLoggedIn ? 'Buka Dashboard' : 'Daftar Akun B2B'}
                </Link>
              </div>

              <div className="hero-stagger mt-9 grid grid-cols-3 gap-4 border-t border-[#342318] pt-6">
                <div>
                  <p className="font-mono text-xl font-semibold text-crema tabular-nums">3 Peran</p>
                  <p className="mt-0.5 text-xs text-[#a89480]">Akun mandiri B2B</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-semibold text-crema tabular-nums">6 Alat AI</p>
                  <p className="mt-0.5 text-xs text-[#a89480]">FX, EUDR & alokasi</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-semibold text-crema tabular-nums">Gate 1 & 2</p>
                  <p className="mt-0.5 text-xs text-[#a89480]">Persetujuan manusia</p>
                </div>
              </div>
            </div>

            {/* Interactive 3D Pointer-Reactive Supply-to-Export Ledger Card */}
            <div className="lg:col-span-6" style={{ perspective: '1200px' }}>
              <div
                ref={heroCardRef}
                style={{ transformStyle: 'preserve-3d' }}
                className="relative rounded-2xl border border-[#3d2a1e] bg-[#23160f]/95 p-6 shadow-2xl will-change-transform"
              >
                {/* Layered 3D Floating Depth Badges */}
                <div
                  style={{ transform: 'translateZ(36px)' }}
                  className="hero-depth-chip pointer-events-none absolute -right-3 -top-4 hidden rounded-lg border border-[#593d29] bg-[#2c1c12] px-3 py-1.5 font-mono text-[11px] text-crema shadow-xl sm:block"
                >
                  GPS 4.63, 96.84 · EUDR
                </div>
                <div
                  style={{ transform: 'translateZ(32px)' }}
                  className="hero-depth-chip pointer-events-none absolute -bottom-4 -left-3 hidden rounded-lg border border-[#2d6d4d] bg-[#163827] px-3 py-1.5 font-mono text-[11px] text-[#a5e7c4] shadow-xl sm:block"
                >
                  HS 0901.11 · 0% Duty EU/JP
                </div>

                <div className="flex items-center justify-between border-b border-[#3a281d] pb-4" style={{ transform: 'translateZ(18px)' }}>
                  <div>
                    <p className="font-mono text-xs text-caramel">PO-NUSA-2026-014</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#fff9f0]">
                      Alokasi 2.200 kg Arabika · CIF Jerman
                    </p>
                  </div>
                  <span className="rounded-md border border-[#2d6d4d] bg-[#163827] px-2.5 py-1 text-xs font-medium text-[#9be0bc]">
                    EUDR Terverifikasi
                  </span>
                </div>

                <div className="mt-5 space-y-3 border-l-2 border-[#473123] pl-5">
                  {LEDGER_STAGES.map((st) => {
                    const isActive = activeStage === st.idx;
                    return (
                      <button
                        key={st.idx}
                        type="button"
                        onClick={() => setActiveStage(st.idx)}
                        className={`relative block w-full rounded-xl border p-3.5 text-left transition-all duration-300 ${
                          isActive
                            ? 'border-caramel/70 bg-[#2f1e14] shadow-md'
                            : 'border-[#352419] bg-[#1d120c]/70 hover:border-[#4c3424]'
                        }`}
                      >
                        <span
                          className={`absolute -left-[27px] top-4 h-2.5 w-2.5 rounded-full ring-4 ring-[#23160f] transition-colors duration-300 ${
                            isActive ? 'bg-caramel' : 'bg-[#5c4232]'
                          }`}
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-crema">{st.title}</span>
                          <span className="font-mono text-[11px] text-[#b49f89] tabular-nums">{st.meta}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#e7dacb]">{st.detail}</p>
                        <p className="mt-1.5 font-mono text-[11px] text-caramel">{st.badge}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Animated Origin Marquee Strip */}
          <div className="overflow-hidden border-t border-[#342318] bg-[#140c07] py-3">
            <div className="animate-marquee gap-10">
              {[...ORIGIN_TICKER, ...ORIGIN_TICKER].map((item, i) => (
                <div key={`${item}-${i}`} className="flex shrink-0 items-center gap-3 text-xs text-[#cbb8a4]">
                  <span className="h-1.5 w-1.5 rounded-full bg-caramel" />
                  <span className="font-mono">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Coffee Export Slide Showcase */}
        <section id="galeri" className="mx-auto max-w-[1280px] px-6 py-18">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="font-mono text-xs text-caramel">Perjalanan biji kopi Indonesia</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                  Setiap tahap ekspor tercatat rapi dari hulu ke hilir
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Slide sebelumnya"
                  onClick={() => setSlideIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-ink transition-colors hover:border-caramel hover:bg-surface-muted"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Slide berikutnya"
                  onClick={() => setSlideIndex((prev) => (prev + 1) % SLIDES.length)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-ink transition-colors hover:border-caramel hover:bg-surface-muted"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </Reveal>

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
                            'linear-gradient(to top, rgba(20,12,7,0.92) 0%, rgba(20,12,7,0.42) 48%, rgba(20,12,7,0.12) 100%)',
                        }}
                      />
                    </div>
                  );
                })}

                {/* Slide Overlay Content */}
                <div ref={slideOverlayRef} className="absolute inset-x-0 bottom-0 z-20 p-6 sm:p-8">
                  <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                    <div className="max-w-2xl">
                      <span className="inline-block rounded-md border border-caramel/50 bg-[#23160f]/90 px-2.5 py-1 font-mono text-xs text-crema">
                        {currentSlide.stage}
                      </span>
                      <h3 className="mt-3 text-2xl font-semibold text-[#fffaf2] sm:text-3xl">
                        {currentSlide.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#dfd0c0]">
                        {currentSlide.caption}
                      </p>
                      <p className="mt-3 flex items-center gap-1.5 font-mono text-xs text-crema">
                        <MapPin className="h-3.5 w-3.5 text-caramel" />
                        {currentSlide.origin}
                      </p>
                    </div>

                    <div className="shrink-0 rounded-xl border border-[#4b3425] bg-[#1c120b]/90 px-4 py-3 text-left backdrop-blur-xs">
                      <p className="font-mono text-[11px] text-caramel">{currentSlide.code}</p>
                      <p className="mt-1 text-xs text-[#c8b5a2]">{currentSlide.metricLabel}</p>
                      <p className="mt-0.5 font-mono text-lg font-semibold text-[#fff9f0] tabular-nums">
                        {currentSlide.metricValue}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Slide Selector Tabs + Animated Progress Bar */}
              <div className="grid grid-cols-3 border-t border-[#352419] bg-[#180f0a]">
                {SLIDES.map((s, idx) => {
                  const active = idx === slideIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      className={`relative px-4 py-3.5 text-left transition-colors ${
                        active ? 'bg-[#261810] text-[#fff9f0]' : 'text-[#a38e7a] hover:text-[#dfd0c0]'
                      }`}
                    >
                      <p className="font-mono text-[11px] text-caramel">{s.stage}</p>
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

        {/* Direct-Trade Roles Section on Warm Parchment */}
        <section id="peran" className="border-t border-border bg-surface py-18">
          <div className="mx-auto max-w-[1280px] px-6">
            <Reveal>
              <div className="max-w-2xl">
                <p className="font-mono text-xs text-caramel">Direct trade tanpa perantara berlapis</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                  Menghubungkan langsung Petani & Koperasi dengan Pengekspor dan Pembeli Global
                </h2>
              </div>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {[
                {
                  role: 'farmer',
                  icon: Sprout,
                  tag: 'Hulu · Kebun & Pasca-Panen',
                  title: 'Petani / Koperasi',
                  desc: 'Catat lot panen beserta kadar air dan koordinat GPS EUDR, rilis batch green bean siap ekspor lengkap dengan MOQ serta harga borongan, dan konfirmasi pesanan langsung di Gate 2.',
                  cta: 'Daftar sebagai Petani / Koperasi',
                },
                {
                  role: 'exporter',
                  icon: Truck,
                  tag: 'Kontainer · Pengadaan B2B',
                  title: 'Pengekspor',
                  desc: 'Pilih beberapa petani atau koperasi sekaligus untuk memenuhi volume kontainer. Jalankan agen AI pengadaan, setujui Gate 1, dan terbitkan Export Pack PDF resmi.',
                  cta: 'Daftar sebagai Pengekspor',
                },
                {
                  role: 'buyer',
                  icon: Factory,
                  tag: 'Global · Roastery & Importir',
                  title: 'Pembeli Global',
                  desc: 'Belanja kopi spesialti Indonesia secara langsung atau borongan (25 kg hingga tonase besar) di katalog global dengan ongkir, asuransi, dan tarif bea masuk diatur agen AI.',
                  cta: 'Daftar sebagai Pembeli Global',
                },
              ].map(({ role, icon: Icon, tag, title, desc, cta }) => (
                <article
                  key={role}
                  className="role-3d-card group flex h-full flex-col justify-between rounded-2xl border border-border bg-canvas p-6 transition-all duration-300 hover:-translate-y-1 hover:border-caramel hover:shadow-lg"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-roast text-crema transition-colors group-hover:bg-accent group-hover:text-white">
                        <Icon className="h-5 w-5" strokeWidth={1.6} />
                      </div>
                      <span className="font-mono text-[11px] text-ink-muted">{tag}</span>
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
              ))}
            </div>
          </div>
        </section>

        {/* Agentic + Human-in-the-Loop Section */}
        <section id="agen" className="border-t border-border bg-canvas py-18">
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-10 px-6 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <p className="font-mono text-xs text-caramel">Otomasi agen · Kendali manusia</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Agen menyiapkan alokasi dan kepatuhan, manusia mengesahkan kontrak
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                Setiap langkah agen tercatat transparan — mulai dari kueri stok lintas petani/koperasi, validasi titik kebun EUDR, kurs USD/IDR, hingga berhenti otomatis di gerbang persetujuan manusia.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  icon: Layers,
                  title: '1. Alokasi lintas petani & koperasi',
                  desc: 'Membagi target volume otomatis ke beberapa petani/koperasi mitra berdasarkan cupping score dan ketersediaan batch.',
                },
                {
                  icon: MapPin,
                  title: '2. Validasi GPS & EUDR',
                  desc: 'Memeriksa setiap lot kebun petani yang terhubung ke batch untuk memastikan kesiapan regulasi Eropa, Jepang, dan AS.',
                },
                {
                  icon: FileCheck2,
                  title: '3. Kurs live & HS Code',
                  desc: 'Mengambil kurs USD/IDR, menghitung total FOB/CIF tertimbang, dan menyusun daftar dokumen ekspor wajib.',
                },
                {
                  icon: CheckCircle2,
                  title: '4. Persetujuan Gate 1 & Gate 2',
                  desc: 'Pembeli/Pengekspor dan seluruh petani/koperasi terkait mengesahkan alokasi masing-masing sebelum SHA-256 dan Export Pack PDF terbit.',
                },
              ].map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="agent-3d-card h-full rounded-xl border border-border bg-surface p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-caramel/70 hover:shadow-md"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <h3 className="mt-3.5 text-sm font-semibold text-ink">{title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Warm Roast CTA Band */}
        <section className="border-t border-[#342318] bg-roast py-16 text-[#f7efe4]">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 px-6">
            <div>
              <div className="flex items-center gap-2 font-mono text-xs text-caramel">
                <ShieldCheck className="h-4 w-4" />
                <span>Siap bergabung di jaringan kopi nusantara</span>
              </div>
              <h2 className="mt-2 text-2xl font-semibold text-[#fffaf2]">
                Mulai kelola kemitraan dan ekspor kopi Anda hari ini
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="rounded-lg border border-[#4c3525] bg-[#261810] px-4 py-2.5 text-sm font-medium text-[#f2e6d8] transition-colors hover:border-caramel"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-caramel px-5 py-2.5 text-sm font-semibold text-roast transition-colors hover:bg-crema"
              >
                Buat akun baru
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#2d1e15] bg-[#140c07] py-6 text-[#9e8975]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-6 text-xs">
          <span className="flex items-center gap-2">
            <Coffee className="h-3.5 w-3.5 text-caramel" />
            NusaExport · Jaringan B2B Ekspor Kopi Indonesia
          </span>
          <span>Petani & Koperasi → Pengekspor & Pembeli Global</span>
        </div>
      </footer>
    </div>
  );
}
