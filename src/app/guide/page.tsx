'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, BookOpen, FileDown, ShoppingBag, Store } from 'lucide-react';
import CoffeeBeanLogo from '@/components/CoffeeBeanLogo';
import { LanguageToggle, useLang } from '@/components/LanguageProvider';
import { BUYER_GUIDE_STEPS, SELLER_GUIDE_STEPS } from '@/lib/guides-data';

function GuideViewerInner() {
  const params = useSearchParams();
  const { lang, t } = useLang();
  const initial = params.get('role') === 'seller' ? 'seller' : 'buyer';
  const [role, setRole] = useState<'buyer' | 'seller'>(initial);
  const steps = role === 'seller' ? SELLER_GUIDE_STEPS : BUYER_GUIDE_STEPS;

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <section className="rounded-2xl border border-border bg-roast p-6 text-[#fffdf8] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-xs text-caramel">
              <BookOpen className="h-3.5 w-3.5" />
              {t('Panduan Lengkap Bergambar', 'Step-by-Step Visual Guide')}
            </p>
            <h1 className="mt-1 font-display text-2xl uppercase sm:text-3xl">
              {role === 'seller'
                ? t('Cara Pakai Akun Penjual (Seller)', 'How to Use Your Seller Account')
                : t('Cara Pakai Akun Pembeli (Buyer)', 'How to Use Your Buyer Account')}
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-crema sm:text-sm">
              {t(
                'Ikuti setiap gambar layar dan panah merah bernomor (1, 2, 3) di bawah ini. Cocok untuk pengguna baru yang baru pertama kali mencoba NusaExport.',
                'Follow each real screenshot and numbered red arrow (1, 2, 3) below. Designed to be effortless even for first-time users.'
              )}
            </p>
          </div>
          <a
            href={`/api/guides/${role}?lang=${lang}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-caramel px-4 py-2.5 text-xs font-bold text-roast shadow-sm hover:bg-crema"
          >
            <FileDown className="h-4 w-4" />
            {role === 'seller'
              ? t('Unduh PDF Panduan Seller', 'Download Seller PDF Guide')
              : t('Unduh PDF Panduan Buyer', 'Download Buyer PDF Guide')}
          </a>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRole('buyer')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              role === 'buyer'
                ? 'bg-[#fffdf8] text-roast'
                : 'border border-crema/30 bg-white/10 text-crema hover:bg-white/20'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" /> {t('Panduan Pembeli (Buyer)', 'Buyer Guide')}
          </button>
          <button
            type="button"
            onClick={() => setRole('seller')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              role === 'seller'
                ? 'bg-[#fffdf8] text-roast'
                : 'border border-crema/30 bg-white/10 text-crema hover:bg-white/20'
            }`}
          >
            <Store className="h-3.5 w-3.5" /> {t('Panduan Penjual (Seller)', 'Seller Guide')}
          </button>
        </div>
      </section>

      <div className="space-y-8">
        {steps.map((s) => (
          <article key={`${role}-${s.step}`} className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <div className="border-b border-border bg-canvas px-5 py-4 sm:px-6">
              <span className="inline-block rounded-full bg-[#b93222] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                {t(`LANGKAH ${s.step} DARI ${steps.length}`, `STEP ${s.step} OF ${steps.length}`)}
              </span>
              <h2 className="mt-2 text-lg font-bold text-ink sm:text-xl">
                {lang === 'en' ? s.headingEn : s.headingId}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                {lang === 'en' ? s.summaryEn : s.summaryId}
              </p>
            </div>

            <div className="p-4 sm:p-6">
              <div className="overflow-hidden rounded-xl border-2 border-[#b93222]/35 bg-[#2e1a10] shadow-md">
                <img
                  src={s.imagePath}
                  alt={lang === 'en' ? s.headingEn : s.headingId}
                  className="block w-full object-cover"
                />
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                {s.callouts.map((c) => (
                  <div key={c.num} className="rounded-xl border border-border bg-canvas p-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#b93222] font-mono text-xs font-bold text-white">
                        {c.num}
                      </span>
                      <h3 className="text-xs font-bold text-ink sm:text-sm">
                        {lang === 'en' ? c.titleEn : c.titleId}
                      </h3>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                      {lang === 'en' ? c.descEn : c.descId}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}

export default function VisualGuidePage() {
  const { t } = useLang();
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-[#1c1009] bg-roast/95 text-[#fffdf8] backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <CoffeeBeanLogo className="h-8 w-8 shrink-0" />
            <span className="font-display text-base uppercase tracking-tight">NusaExport</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <LanguageToggle compact />
            <Link
              href="/marketplace"
              className="rounded-lg border border-crema/35 bg-[#3a2214] px-3 py-1.5 text-xs font-medium text-crema hover:border-caramel"
            >
              {t('Marketplace', 'Marketplace')}
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 rounded-lg bg-caramel px-3 py-1.5 text-xs font-semibold text-roast hover:bg-crema"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {t('Dashboard', 'Dashboard')}
            </Link>
          </div>
        </div>
      </header>
      <div className="batik-band" aria-hidden="true" />
      <Suspense fallback={<div className="p-10 text-center text-sm text-ink-secondary">{t('Memuat panduan...', 'Loading guide...')}</div>}>
        <GuideViewerInner />
      </Suspense>
    </div>
  );
}
