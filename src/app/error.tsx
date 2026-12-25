'use client';

import Link from 'next/link';
import { Coffee } from 'lucide-react';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center text-ink">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-roast text-crema">
        <Coffee className="h-6 w-6" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold">Terjadi kendala pada halaman</h1>
      <p className="mt-2 max-w-md text-sm text-ink-secondary">
        Sistem mengalami kesalahan tak terduga. Silakan coba muat ulang atau kembali ke beranda NusaExport.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Coba lagi
        </button>
        <Link
          href="/"
          className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
        >
          Kembali ke beranda
        </Link>
      </div>
    </div>
  );
}
