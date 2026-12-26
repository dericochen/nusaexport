import { ImageResponse } from 'next/og';

export const alt = 'NusaExport — Perdagangan Langsung Kopi Nusantara';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          backgroundColor: '#23140c',
          backgroundImage:
            'radial-gradient(circle at 85% 20%, rgba(217,154,78,0.28), transparent 45%)',
          padding: '64px',
          color: '#fffdf8',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            color: '#f0c674',
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: 2,
          }}
        >
          NUSAEXPORT · 38 PROVINSI
        </div>
        <div
          style={{
            marginTop: 24,
            fontSize: 64,
            fontWeight: 900,
            lineHeight: 1.08,
            maxWidth: 960,
          }}
        >
          Dari Petani Kopi Indonesia Langsung ke Tangan Anda
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: 26,
            color: '#e8d7c0',
            maxWidth: 920,
          }}
        >
          Cari AI · Ongkir &amp; Pajak Nyata · Chat Terjemahan · Kontrak Harga Tetap 1 Tahun
        </div>
      </div>
    ),
    { ...size }
  );
}
