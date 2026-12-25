import Link from 'next/link';
import { Coffee } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center text-ink">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-roast text-crema">
        <Coffee className="h-6 w-6" />
      </div>
      <p className="mt-4 font-mono text-xs text-caramel">404</p>
      <h1 className="mt-1 text-2xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="mt-2 max-w-md text-sm text-ink-secondary">
        Tautan yang Anda tuju tidak tersedia. Jelajahi katalog kopi Nusantara atau kembali ke halaman utama.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          href="/marketplace"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Buka Marketplace
        </Link>
        <Link
          href="/"
          className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
        >
          Beranda
        </Link>
      </div>
    </div>
  );
}
