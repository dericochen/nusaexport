import type { Metadata } from 'next';
import { Archivo_Black, JetBrains_Mono, Manrope } from 'next/font/google';
import { LanguageProvider } from '@/components/LanguageProvider';
import './globals.css';

const archivoBlack = Archivo_Black({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-archivo-black',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-manrope',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://nusaexport.vercel.app'),
  title: 'NusaExport — Belanja & Kirim Kopi Asli Indonesia',
  description:
    'Beli kopi asli Indonesia langsung dari petani 38 provinsi dengan pencarian AI, kontrak harga tetap, ongkos kirim otomatis, dan verifikasi transfer transparan.',
  openGraph: {
    title: 'NusaExport — Direct-Trade Indonesian Coffee Marketplace',
    description:
      '50+ origins across all 38 Indonesian provinces. AI search, live port/courier comparison, bank transfer dispute protection, auto-translated chat & annual fixed-price contracts.',
    url: 'https://nusaexport.vercel.app',
    siteName: 'NusaExport',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NusaExport — Kopi Asli Indonesia Tanpa Perantara',
    description:
      'Direct-trade Indonesian coffee marketplace with AI logistics, vouchers, chat translation & fixed-price contracts.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${archivoBlack.variable} ${manrope.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-canvas font-sans text-ink">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
