'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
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
import {
  BackToTopButton,
  HeaderDropdown,
  MagneticWrap,
  SpotlightTiltCard,
} from './MotionPrimitives';

type VariationId = 'v1' | 'v2' | 'v3' | 'v4' | 'v5';

const VARIATIONS: Array<{ id: VariationId; short: string; label: string }> = [
  { id: 'v1', short: 'V1', label: 'Poster' },
  { id: 'v2', short: 'V2', label: 'Split Vault' },
  { id: 'v3', short: 'V3', label: 'Mint Kinetic' },
  { id: 'v4', short: 'V4', label: 'Ticket Guide' },
  { id: 'v5', short: 'V5', label: 'Bento' },
];

const SLIDES = [
  {
    id: 'harvest',
    image: '/images/slide-harvest.jpg',
    num: '01',
    stage: 'Dari Kebun Petani',
    title: 'Dipetik langsung dari kebun Indonesia yang jelas asalnya',
    caption:
      'Petani mencatat hasil panen, jumlah stok, dan lokasi kebunnya agar pembeli tahu asal kopi dan petani mendapat harga yang adil.',
    origin: 'Aceh, Sulawesi, Bali, Lampung & Jambi',
    badge: 'Asal Terverifikasi',
  },
  {
    id: 'mill',
    image: '/images/slide-mill.jpg',
    num: '02',
    stage: 'Dijemur & Dipilih',
    title: 'Biji kopi disortir rapi supaya rasanya selalu konsisten',
    caption:
      'Setelah dipanen, kelompok tani mengeringkan serta memilih biji terbaik. Harga satuan maupun harga jumlah besar tertulis jelas sejak awal.',
    origin: 'Langsung dari petani & kelompok tani daerah',
    badge: 'Kualitas Pilihan',
  },
  {
    id: 'export',
    image: '/images/slide-export.jpg',
    num: '03',
    stage: 'Dikirim ke Tujuan',
    title: 'Ongkir ke dalam maupun luar negeri dihitung otomatis',
    caption:
      'Pilih alamat tujuan lengkap, bandingkan pelabuhan atau bandara terdekat, lalu cek perkiraan pajak dan surat pengiriman sebelum membayar.',
    origin: 'Dalam negeri & luar negeri (Jerman, Jepang, AS, dll.)',
    badge: 'Siap Kirim Global',
  },
];

const TICKER_ITEMS = [
  'LANGSUNG DARI PETANI INDONESIA',
  'TANPA PERANTARA BERLAPIS',
  'BANDINGKAN PELABUHAN & BANDARA',
  'ONGKIR & PAJAK DIHITUNG OTOMATIS',
  'PERSETUJUAN AMAN DUA PIHAK',
  'BELI SAMPEL ATAU JUMLAH BESAR',
];

const ROLES = [
  {
    role: 'farmer',
    num: '01',
    icon: Sprout,
    tag: 'Penjual & Kebun',
    title: 'Petani / Kelompok Tani',
    desc: 'Catat hasil panen, pasang harga sendiri, tampilkan kopi di katalog, dan terima pesanan langsung dari pembeli.',
    cta: 'Daftar sebagai Petani',
    tone: 'bg-white text-ink',
  },
  {
    role: 'exporter',
    num: '02',
    icon: Truck,
    tag: 'Pengirim Besar',
    title: 'Pengekspor',
    desc: 'Gabungkan kopi dari beberapa petani untuk pesanan besar. Biarkan asisten pintar menyiapkan biaya dan daftar surat kirim.',
    cta: 'Daftar sebagai Pengekspor',
    tone: 'bg-[#1ce585] text-[#0a140f]',
  },
  {
    role: 'buyer',
    num: '03',
    icon: ShoppingBag,
    tag: 'Pembeli & Usaha',
    title: 'Pembeli Kopi',
    desc: 'Pesan kopi asli Indonesia mulai dari sampel kecil untuk mencoba rasa hingga jumlah besar dengan ongkos kirim transparan.',
    cta: 'Daftar sebagai Pembeli',
    tone: 'bg-[#00592b] text-white',
  },
];

const STEPS = [
  {
    num: '01',
    icon: Layers,
    title: 'Pilih dari banyak petani',
    desc: 'Pilih satu kebun atau gabungkan stok dari beberapa petani dalam satu kali pesan.',
  },
  {
    num: '02',
    icon: MapPin,
    title: 'Asal kebun jelas',
    desc: 'Setiap produk menampilkan daerah asal dan catatan kebun agar benar-benar terpercaya.',
  },
  {
    num: '03',
    icon: FileCheck2,
    title: 'Cek ongkir & pajak dulu',
    desc: 'Isi alamat lengkap Anda, bandingkan pelabuhan atau bandara, lalu lihat total biaya yang jujur.',
  },
  {
    num: '04',
    icon: CheckCircle2,
    title: 'Setuju dua pihak baru jalan',
    desc: 'Pembeli dan petani sama-sama mengonfirmasi sebelum pembayaran diteruskan dan kopi dikirim.',
  },
];

export default function LandingShowcase({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [variation, setVariation] = useState<VariationId>('v1');
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setSlideIndex((i) => (i + 1) % SLIDES.length), 6500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setActiveStage((i) => (i + 1) % 3), 3400);
    return () => clearInterval(t);
  }, []);

  const currentSlide = SLIDES[slideIndex];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Sticky Bold Banknote Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[#0a140f] bg-[#003d1d] text-white">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-5 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="mom-pill flex h-9 w-9 items-center justify-center rounded-lg bg-[#1ce585] text-[#0a140f]">
              <Coffee className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <span className="font-display text-lg uppercase tracking-tight text-white">
              NusaExport
            </span>
          </Link>

          <nav className="hidden items-center gap-5 md:flex">
            <Link
              href="/marketplace"
              className="text-sm font-bold text-[#1ce585] transition-colors hover:text-white"
            >
              Katalog Kopi
            </Link>
            <HeaderDropdown
              label="Jelajahi"
              items={[
                { href: '#galeri', title: 'Perjalanan Kopi', desc: 'Dari kebun hingga sampai tujuan' },
                { href: '#peran', title: 'Pilih Peran', desc: 'Petani, pengekspor, atau pembeli' },
                { href: '#cara-kerja', title: 'Cara Kerja', desc: 'Hitung ongkir dulu baru pesan' },
              ]}
            />
            <HeaderDropdown
              label="Akun"
              items={[
                { href: '/login', title: 'Masuk', desc: 'Lanjutkan pesanan atau kelola stok' },
                { href: '/register', title: 'Daftar Gratis', desc: 'Buat akun baru dalam 1 menit' },
                { href: '/forgot-password', title: 'Lupa Password', desc: 'Pulihkan akun lewat email' },
              ]}
            />
          </nav>

          <div className="flex items-center gap-2.5">
            {isLoggedIn ? (
              <MagneticWrap strength={0.16}>
                <Link
                  href="/dashboard"
                  className="mom-card-sm inline-flex items-center gap-1.5 rounded-lg bg-[#1ce585] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-[#0a140f] transition-colors hover:bg-white"
                >
                  Akun Saya <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </MagneticWrap>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wide text-white/90 hover:text-[#1ce585]"
                >
                  Masuk
                </Link>
                <MagneticWrap strength={0.16}>
                  <Link
                    href="/register"
                    className="mom-card-sm inline-flex items-center gap-1.5 rounded-lg bg-[#1ce585] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-[#0a140f] transition-colors hover:bg-white"
                  >
                    Daftar Gratis
                  </Link>
                </MagneticWrap>
              </>
            )}
          </div>
        </div>

        {/* Clean 5-Variation Live Switcher Bar */}
        <div className="border-t border-[#1ce585]/25 bg-[#002e16] px-5 py-1.5">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-bold uppercase tracking-wider text-[#9ef7c8]">
              Pilih Variasi Tata Letak (Museum of Money Style):
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {VARIATIONS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVariation(v.id)}
                  className={`rounded-md border px-2.5 py-0.5 font-bold transition-all ${
                    variation === v.id
                      ? 'border-[#0a140f] bg-[#1ce585] text-[#0a140f]'
                      : 'border-[#1ce585]/35 bg-transparent text-[#9ef7c8] hover:border-[#1ce585]'
                  }`}
                >
                  {v.short} · {v.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* ================= VARIATION 1: POSTER STACK ================= */}
        {variation === 'v1' && (
          <section className="animate-fade-rise border-b-2 border-[#0a140f] bg-[#00592b] text-white">
            <div className="mx-auto max-w-[1320px] px-5 py-16 text-center lg:py-22">
              <span className="mom-pill inline-flex items-center gap-2 rounded-full bg-[#1ce585] px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-[#0a140f]">
                <Coffee className="h-3.5 w-3.5" /> Belanja Kopi Langsung Dari Petani
              </span>

              <h1 className="font-display mx-auto mt-6 max-w-5xl text-4xl uppercase leading-[1.03] text-white sm:text-6xl lg:text-7xl">
                Kopi Asli Indonesia, <span className="text-[#1ce585]">Ongkir Otomatis.</span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base font-medium leading-relaxed text-[#e3f7eb] sm:text-lg">
                Pesan dari kebun langsung — jumlah kecil maupun besar. Bandingkan pelabuhan & bandara terdekat, cek pajak dengan jujur, lalu setujui bersama petani sebelum dikirim.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <MagneticWrap>
                  <Link
                    href="/marketplace"
                    className="mom-card inline-flex items-center gap-2 rounded-xl bg-[#1ce585] px-7 py-3.5 text-sm font-extrabold uppercase tracking-wide text-[#0a140f] transition-colors hover:bg-white"
                  >
                    Lihat Katalog Kopi <ArrowRight className="h-4 w-4" />
                  </Link>
                </MagneticWrap>
                <MagneticWrap strength={0.14}>
                  <Link
                    href={isLoggedIn ? '/dashboard' : '/register'}
                    className="mom-card inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-extrabold uppercase tracking-wide text-[#0a140f] transition-colors hover:bg-[#f5c518]"
                  >
                    {isLoggedIn ? 'Buka Dashboard' : 'Buat Akun Baru'}
                  </Link>
                </MagneticWrap>
              </div>

              <div className="mx-auto mt-12 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  ['01', 'Tanpa Perantara', 'Harga adil langsung ke petani'],
                  ['02', 'Hitung Dulu', 'Cocok ongkir baru bayar'],
                  ['03', 'Multi-Rute', 'Pilih laut atau udara termurah'],
                ].map(([n, t, s]) => (
                  <div key={n} className="mom-card-sm rounded-xl bg-[#003d1d] p-4 text-left">
                    <span className="font-mono text-xs font-bold text-[#1ce585]">{n}</span>
                    <p className="mt-1 font-display text-base uppercase text-white">{t}</p>
                    <p className="mt-0.5 text-xs text-[#cdecd9]">{s}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ================= VARIATION 2: SPLIT VAULT ================= */}
        {variation === 'v2' && (
          <section className="animate-fade-rise border-b-2 border-[#0a140f] bg-[#003d1d] text-white">
            <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-10 px-5 py-16 lg:grid-cols-12 lg:py-22">
              <div className="lg:col-span-6">
                <span className="mom-pill inline-flex items-center gap-2 rounded-full bg-[#f5c518] px-3.5 py-1 text-xs font-extrabold uppercase text-[#0a140f]">
                  Langsung Dari Sumbernya
                </span>
                <h1 className="font-display mt-5 text-4xl uppercase leading-[1.06] sm:text-5xl lg:text-6xl">
                  Beli Kopi Nusantara <span className="text-[#1ce585]">Tanpa Ribet.</span>
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-[#daf5e5]">
                  Tidak perlu bingung soal bea cukai atau ongkos kirim luar negeri. Pilih negara, provinsi, dan kota Anda — asisten pintar menghitung semuanya sebelum Anda menekan setuju.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <MagneticWrap>
                    <Link
                      href="/marketplace"
                      className="mom-card inline-flex items-center gap-2 rounded-xl bg-[#1ce585] px-6 py-3 text-sm font-extrabold uppercase text-[#0a140f] hover:bg-white"
                    >
                      Mulai Belanja <ArrowRight className="h-4 w-4" />
                    </Link>
                  </MagneticWrap>
                  <Link
                    href="/register"
                    className="mom-card inline-flex items-center gap-2 rounded-xl bg-[#00592b] px-6 py-3 text-sm font-extrabold uppercase text-white hover:bg-[#004a24]"
                  >
                    Daftar Gratis
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <SpotlightTiltCard className="mom-card rounded-2xl bg-white p-6 text-ink">
                  <div className="flex items-center justify-between border-b-2 border-[#0a140f] pb-3">
                    <p className="font-display text-sm uppercase">Tiket Perjalanan Kopi</p>
                    <span className="mom-pill rounded-full bg-[#1ce585] px-2.5 py-0.5 text-[11px] font-extrabold uppercase">
                      Terverifikasi
                    </span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {SLIDES.map((st, idx) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setActiveStage(idx)}
                        className={`mom-card-sm block w-full rounded-xl p-4 text-left transition-colors ${
                          activeStage === idx ? 'bg-[#1ce585]' : 'bg-[#f2f7f3] hover:bg-[#d6f9e5]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm uppercase">
                            {st.num} · {st.stage}
                          </span>
                          <span className="font-mono text-[11px] font-bold">{st.badge}</span>
                        </div>
                        <p className="mt-1 text-xs font-medium text-[#0a140f]/85">{st.caption}</p>
                      </button>
                    ))}
                  </div>
                </SpotlightTiltCard>
              </div>
            </div>
          </section>
        )}

        {/* ================= VARIATION 3: MINT KINETIC ================= */}
        {variation === 'v3' && (
          <section className="animate-fade-rise border-b-2 border-[#0a140f] bg-[#1ce585] text-[#0a140f]">
            <div className="mx-auto max-w-[1320px] px-5 py-14 lg:py-18">
              <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
                <div className="max-w-3xl">
                  <span className="mom-pill inline-block rounded-full bg-[#0a140f] px-3.5 py-1 text-xs font-extrabold uppercase text-[#1ce585]">
                    Edisi Cepat · Katalog Langsung
                  </span>
                  <h1 className="font-display mt-4 text-4xl uppercase leading-[1.02] sm:text-6xl">
                    Pilih Kopinya. Cek Ongkirnya. Kirim!
                  </h1>
                </div>
                <MagneticWrap>
                  <Link
                    href="/marketplace"
                    className="mom-card inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#00592b] px-7 py-4 text-sm font-extrabold uppercase text-white hover:bg-[#0a140f]"
                  >
                    Buka Katalog <ArrowRight className="h-4 w-4" />
                  </Link>
                </MagneticWrap>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
                {SLIDES.map((s) => (
                  <SpotlightTiltCard key={s.id} className="mom-card overflow-hidden rounded-2xl bg-white">
                    <div className="relative h-48 border-b-2 border-[#0a140f]">
                      <img src={s.image} alt={s.title} className="h-full w-full object-cover" />
                      <span className="mom-pill absolute left-3 top-3 rounded-md bg-[#f5c518] px-2 py-0.5 font-mono text-xs font-extrabold text-[#0a140f]">
                        {s.num}
                      </span>
                    </div>
                    <div className="p-4">
                      <p className="text-xs font-bold uppercase text-[#00592b]">{s.stage}</p>
                      <h3 className="mt-1 font-display text-base uppercase leading-snug text-[#0a140f]">
                        {s.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-ink-secondary">{s.origin}</p>
                    </div>
                  </SpotlightTiltCard>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ================= VARIATION 4: TICKET GUIDE ================= */}
        {variation === 'v4' && (
          <section className="animate-fade-rise border-b-2 border-[#0a140f] bg-[#f2f7f3] text-[#0a140f]">
            <div className="mx-auto max-w-[1320px] px-5 py-16 lg:py-22">
              <div className="mom-card rounded-3xl bg-white p-8 sm:p-12">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#0a140f] pb-5">
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#00592b]">
                    Tiket Masuk · NusaExport Indonesia
                  </span>
                  <span className="mom-pill rounded-full bg-[#1ce585] px-3 py-0.5 text-xs font-extrabold uppercase">
                    Terbuka Untuk Semua
                  </span>
                </div>

                <div className="mt-8 grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-8">
                    <h1 className="font-display text-4xl uppercase leading-[1.04] sm:text-6xl">
                      Dari Kebun Petani Ke Meja Anda Di Mana Saja.
                    </h1>
                  </div>
                  <div className="space-y-4 lg:col-span-4">
                    <p className="text-sm font-medium leading-relaxed text-ink-secondary">
                      Semua biaya tertulis terang sejak awal: harga kopi, ongkos kirim ke pelabuhan/bandara pilihan, hingga pajak tujuan.
                    </p>
                    <MagneticWrap className="w-full">
                      <Link
                        href="/marketplace"
                        className="mom-card flex w-full items-center justify-center gap-2 rounded-xl bg-[#00592b] px-5 py-3.5 text-sm font-extrabold uppercase text-[#1ce585] hover:bg-[#0a140f]"
                      >
                        Lihat Harga Sekarang <ArrowRight className="h-4 w-4" />
                      </Link>
                    </MagneticWrap>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= VARIATION 5: BENTO VAULT ================= */}
        {variation === 'v5' && (
          <section className="animate-fade-rise border-b-2 border-[#0a140f] bg-[#0a140f] py-12 text-white">
            <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-4 px-5 lg:grid-cols-12">
              <div className="mom-card flex flex-col justify-between rounded-2xl bg-[#00592b] p-8 lg:col-span-7">
                <div>
                  <span className="mom-pill inline-block rounded-full bg-[#1ce585] px-3 py-1 text-xs font-extrabold uppercase text-[#0a140f]">
                    Bento Vault · NusaExport
                  </span>
                  <h1 className="font-display mt-5 text-3xl uppercase leading-[1.05] sm:text-5xl">
                    Belanja Kopi Indonesia Dengan Hitungan Pasti.
                  </h1>
                  <p className="mt-4 max-w-lg text-sm font-medium text-[#d8f5e3]">
                    Pilih negara sampai kecamatan, bandingkan biaya antar pelabuhan & bandara, baru putuskan beli.
                  </p>
                </div>
                <div className="mt-8 flex flex-wrap gap-3">
                  <MagneticWrap>
                    <Link
                      href="/marketplace"
                      className="mom-card-sm inline-flex items-center gap-2 rounded-xl bg-[#1ce585] px-6 py-3 text-sm font-extrabold uppercase text-[#0a140f] hover:bg-white"
                    >
                      Buka Katalog <ArrowRight className="h-4 w-4" />
                    </Link>
                  </MagneticWrap>
                  <Link
                    href="/register"
                    className="mom-card-sm inline-flex items-center rounded-xl bg-white px-6 py-3 text-sm font-extrabold uppercase text-[#0a140f] hover:bg-[#f5c518]"
                  >
                    Daftar Akun
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 lg:col-span-5">
                <div className="mom-card relative col-span-2 h-52 overflow-hidden rounded-2xl bg-white">
                  <img
                    src="/images/slide-export.jpg"
                    alt="Pengiriman kopi Indonesia"
                    className="h-full w-full object-cover"
                  />
                  <span className="mom-pill absolute bottom-3 left-3 rounded-lg bg-[#f5c518] px-3 py-1 text-xs font-extrabold uppercase text-[#0a140f]">
                    Kirim Seluruh Dunia
                  </span>
                </div>
                <div className="mom-card rounded-2xl bg-[#1ce585] p-5 text-[#0a140f]">
                  <p className="font-display text-2xl">100%</p>
                  <p className="mt-1 text-xs font-bold">Langsung dari kebun petani terverifikasi</p>
                </div>
                <div className="mom-card rounded-2xl bg-white p-5 text-[#0a140f]">
                  <p className="font-display text-2xl">2-3 Opsi</p>
                  <p className="mt-1 text-xs font-bold">Perbandingan pelabuhan & bandara otomatis</p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* High-Energy Electric Mint Marquee Ticker */}
        <div className="overflow-hidden border-b-2 border-[#0a140f] bg-[#1ce585] py-3 text-[#0a140f]">
          <div className="animate-marquee gap-10">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
              <div key={`${item}-${i}`} className="flex shrink-0 items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0a140f]" />
                <span className="font-display text-xs uppercase tracking-wider">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Visual Story Carousel */}
        <section id="galeri" className="scroll-mt-24 mx-auto max-w-[1320px] px-5 py-18">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="mom-pill inline-block rounded-full bg-[#f5c518] px-3 py-0.5 text-xs font-extrabold uppercase text-[#0a140f]">
                Galeri Perjalanan
              </span>
              <h2 className="font-display mt-3 text-3xl uppercase sm:text-4xl">
                Bagaimana Kopi Sampai Ke Tangan Anda
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Sebelumnya"
                onClick={() => setSlideIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length)}
                className="mom-card-sm flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#0a140f] hover:bg-[#1ce585]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Berikutnya"
                onClick={() => setSlideIndex((i) => (i + 1) % SLIDES.length)}
                className="mom-card-sm flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#0a140f] hover:bg-[#1ce585]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="mom-card mt-7 overflow-hidden rounded-2xl bg-[#003d1d]">
            <div className="relative aspect-[16/9] max-h-[520px] w-full overflow-hidden">
              {SLIDES.map((s, idx) => (
                <div
                  key={s.id}
                  className={`absolute inset-0 transition-opacity duration-700 ${
                    idx === slideIndex ? 'z-10 opacity-100' : 'z-0 opacity-0'
                  }`}
                >
                  <img
                    src={s.image}
                    alt={s.title}
                    className={`h-full w-full object-cover ${idx === slideIndex ? 'animate-ken-burns' : ''}`}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(0,30,14,0.92) 0%, rgba(0,30,14,0.45) 50%, rgba(0,30,14,0.1) 100%)',
                    }}
                  />
                </div>
              ))}

              <div className="absolute inset-x-0 bottom-0 z-20 p-6 sm:p-8">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                  <div className="max-w-2xl">
                    <span className="mom-pill inline-block rounded-md bg-[#1ce585] px-2.5 py-1 text-xs font-extrabold uppercase text-[#0a140f]">
                      {currentSlide.num} · {currentSlide.stage}
                    </span>
                    <h3 className="font-display mt-3 text-2xl uppercase text-white sm:text-3xl">
                      {currentSlide.title}
                    </h3>
                    <p className="mt-2 text-sm font-medium text-[#e5f6ec]">{currentSlide.caption}</p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#9ef7c8]">
                      <MapPin className="h-3.5 w-3.5 text-[#1ce585]" /> {currentSlide.origin}
                    </p>
                  </div>
                  <div className="mom-card-sm shrink-0 rounded-xl bg-white px-4 py-3 text-[#0a140f]">
                    <p className="text-[11px] font-bold uppercase text-[#00592b]">Status</p>
                    <p className="font-display text-sm uppercase">{currentSlide.badge}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 divide-y-2 divide-[#0a140f] border-t-2 border-[#0a140f] bg-white sm:grid-cols-3 sm:divide-x-2 sm:divide-y-0">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  className={`relative px-4 py-3.5 text-left transition-colors ${
                    idx === slideIndex ? 'bg-[#d6f9e5] text-[#0a140f]' : 'bg-white text-ink-secondary hover:bg-[#f2f7f3]'
                  }`}
                >
                  <p className="font-mono text-xs font-bold text-[#00592b]">{s.num}</p>
                  <p className="font-display text-xs uppercase">{s.stage}</p>
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-[#e2efe7]">
                    {idx === slideIndex && (
                      <div key={`p-${slideIndex}`} className="animate-slide-progress h-full bg-[#00592b]" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Roles Posters Section */}
        <section id="peran" className="scroll-mt-24 border-t-2 border-[#0a140f] bg-white py-18">
          <div className="mx-auto max-w-[1320px] px-5">
            <span className="mom-pill inline-block rounded-full bg-[#00592b] px-3.5 py-1 text-xs font-extrabold uppercase text-[#1ce585]">
              Pilih Peran Anda
            </span>
            <h2 className="font-display mt-3 text-3xl uppercase sm:text-4xl">
              Satu Tempat Untuk Semua Pihak
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {ROLES.map(({ role, num, icon: Icon, tag, title, desc, cta, tone }) => (
                <SpotlightTiltCard key={role} className={`mom-card rounded-2xl ${tone}`}>
                  <article className="flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-display text-2xl opacity-75">{num}</span>
                        <div className="mom-pill flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0a140f]">
                          <Icon className="h-5 w-5" strokeWidth={2} />
                        </div>
                      </div>
                      <p className="mt-4 text-xs font-bold uppercase opacity-75">{tag}</p>
                      <h3 className="font-display mt-1 text-xl uppercase">{title}</h3>
                      <p className="mt-2.5 text-sm font-medium leading-relaxed opacity-90">{desc}</p>
                    </div>
                    <Link
                      href={`/register?role=${role}`}
                      className={`mt-6 inline-flex items-center gap-1.5 text-sm font-extrabold uppercase underline-offset-4 hover:underline`}
                    >
                      {cta} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </article>
                </SpotlightTiltCard>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Ticket Grid */}
        <section id="cara-kerja" className="scroll-mt-24 border-t-2 border-[#0a140f] bg-canvas py-18">
          <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-start gap-10 px-5 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="mom-pill inline-block rounded-full bg-[#1ce585] px-3.5 py-1 text-xs font-extrabold uppercase text-[#0a140f]">
                Cara Kerja
              </span>
              <h2 className="font-display mt-3 text-3xl uppercase sm:text-4xl">
                Urusan Rumit Dibantu Otomatis
              </h2>
              <p className="mt-4 text-sm font-medium leading-relaxed text-ink-secondary">
                Tidak perlu hafal aturan kirim atau pajak negara tujuan. Sistem merangkum semuanya dengan jelas, dan baru berjalan setelah Anda tekan setuju.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {STEPS.map(({ num, icon: Icon, title, desc }) => (
                <SpotlightTiltCard key={num} className="mom-card-sm rounded-xl bg-white">
                  <div className="p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#d6f9e5] text-[#00592b]">
                        <Icon className="h-4 w-4" strokeWidth={2.2} />
                      </div>
                      <span className="font-display text-lg text-[#00592b]">{num}</span>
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

        {/* Closing Poster CTA */}
        <section className="border-t-2 border-[#0a140f] bg-[#00592b] py-16 text-white">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-6 px-5">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase text-[#1ce585]">
                <ShieldCheck className="h-4 w-4" /> Siap Mulai?
              </div>
              <h2 className="font-display mt-2 text-2xl uppercase sm:text-4xl">
                Pesan Kopi Asli Atau Jual Hasil Kebun Sekarang.
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="mom-card-sm rounded-xl bg-white px-5 py-3 text-sm font-extrabold uppercase text-[#0a140f] hover:bg-[#f5c518]"
              >
                Masuk
              </Link>
              <MagneticWrap>
                <Link
                  href="/register"
                  className="mom-card-sm inline-flex items-center gap-2 rounded-xl bg-[#1ce585] px-6 py-3 text-sm font-extrabold uppercase text-[#0a140f] hover:bg-white"
                >
                  Daftar Gratis <ArrowRight className="h-4 w-4" />
                </Link>
              </MagneticWrap>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-[#0a140f] bg-[#002e16] py-6 text-[#b8e8cc]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 px-5 text-xs font-semibold">
          <span className="flex items-center gap-2">
            <Coffee className="h-3.5 w-3.5 text-[#1ce585]" />
            NusaExport · Belanja & Kirim Kopi Asli Indonesia
          </span>
          <span>Dari kebun petani langsung ke tangan pembeli</span>
        </div>
      </footer>

      <BackToTopButton />
    </div>
  );
}
