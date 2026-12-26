import { jsPDF } from 'jspdf';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ role: string }> }
) {
  const { role } = await context.params;
  const norm = role.toLowerCase();
  if (norm !== 'buyer' && norm !== 'seller') {
    return NextResponse.json({ error: 'Panduan hanya tersedia untuk role buyer atau seller.' }, { status: 400 });
  }
  const isSeller = norm === 'seller';

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const title = isSeller
    ? 'Panduan Pengguna Akun SELLER (Penjual / Petani)'
    : 'Panduan Pengguna Akun BUYER (Pembeli / Importir)';
  const filename = isSeller
    ? 'Panduan_Seller_NusaExport.pdf'
    : 'Panduan_Buyer_NusaExport.pdf';

  // Header band
  doc.setFillColor(35, 20, 12);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(240, 198, 116);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('NusaExport', 14, 15);
  doc.setTextColor(255, 253, 248);
  doc.setFontSize(12);
  doc.text(title, 14, 24);
  doc.setFontSize(8);
  doc.setTextColor(213, 191, 163);
  doc.text('Perdagangan Langsung Kopi Nusantara · https://nusaexport.vercel.app', 14, 30);

  const sections = isSeller
    ? [
        [
          '1. Lengkapi Profil Usaha & Rekening Bank',
          'Buka menu Profil di Dashboard. Isi Nama Usaha, Wilayah, No. Telepon, dan Rekening Bank (Nama Bank, No. Rekening, Nama Pemilik). Rekening ini tampil otomatis kepada Buyer saat pembayaran transfer.',
        ],
        [
          '2. Kelola Hasil Panen & Rilis Produk ke Katalog',
          'Catat lot panen beserta kadar air, berat, varietas, dan titik koordinat kebun (EUDR). Lalu rilis batch produk ke katalog lengkap dengan MOQ, harga eceran/grosir, sampel, serta foto (otomatis dipotong rapi 16:9).',
        ],
        [
          '3. Buat Voucher Nego & Batas Pemakaian',
          'Masuk tab Voucher di Dashboard Seller. Atur kode voucher, diskon (% atau USD), batas jumlah pakai (maxUses), batas jumlah pengguna (maxUsers), dan masa berlaku. Sistem otomatis menolak checkout bersamaan jika kuota sudah habis.',
        ],
        [
          '4. Verifikasi Pembayaran Transfer & Sengketa',
          'Saat Buyer mengunggah foto bukti transfer, sistem mencatat tanggal dan jam transaksi secara otomatis. Jika dana belum masuk, Seller WAJIB mengisi form sanggahan beserta foto/screenshot mutasi rekening agar diperiksa Admin secara adil.',
        ],
        [
          '5. Kirim Pesanan & Kunci Pembatalan',
          'Perbarui status pengiriman (Packing / Preparing -> Bea Cukai -> Dalam Pengiriman -> Terkirim) beserta nomor resi/BL. Setelah status masuk Packing, Buyer tidak dapat membatalkan pesanan secara sepihak.',
        ],
        [
          '6. Chat Terjemahan AI & Kontrak Harga Tetap 1 Tahun',
          'Gunakan tab Chat untuk negosiasi lintas negara (pesan otomatis diterjemahkan sesuai bahasa akun). Di tab Kontrak, Seller atau Buyer dapat mengajukan harga tetap selama 1 tahun — aktif hanya jika KEDUA pihak menyetujui.',
        ],
      ]
    : [
        [
          '1. Pilih Bahasa & Simpan Alamat Pengiriman',
          'Pilih bahasa akun (Indonesia / English) di menu Profil. Simpan satu atau beberapa alamat lengkap (Negara -> Provinsi -> Kota -> Kecamatan -> Kelurahan -> Kode Pos) agar tidak perlu mengetik ulang saat belanja.',
        ],
        [
          '2. Cari Kopi dengan AI Bahasa Santai',
          'Di Katalog Kopi (/marketplace), ketik kebutuhan seperti "kopi arabika aceh 15 kg" lalu klik Cari dengan AI. Jika stok tidak memenuhi semua syarat, sistem jujur menampilkan alternatif terdekat beserta selisihnya.',
        ],
        [
          '3. Pakai Voucher Nego & Cek Ongkir Nyata',
          'Masukkan kode voucher dari hasil negosiasi dengan Seller di keranjang. Pilih alamat tersimpan untuk menghitung jarak nyata (km), kurs USD/IDR terbaru, pajak, serta membandingkan pelabuhan/bandara dunia atau kurir darat Indonesia (JNE JTR, J&T Cargo, Ninja Xpress, Pos).',
        ],
        [
          '4. Pembayaran Transfer & Unggah Bukti',
          'Transfer sesuai nominal pesanan ke rekening resmi Seller yang tampil di Dashboard, lalu unggah foto bukti transfer. Waktu transaksi dicatat otomatis oleh sistem dan dapat dilihat oleh Seller maupun Admin.',
        ],
        [
          '5. Batal Pesanan, Refund & Ulasan Produk',
          'Pesanan hanya bisa dibatalkan sebelum Seller mengubah status ke Packing/Pengiriman. Jika ada kendala setelah transfer/terima barang, ajukan Refund dengan melampirkan bukti foto untuk ditinjau Admin. Setelah barang diterima (DELIVERED), beri rating 1–5 bintang dan ulasan.',
        ],
        [
          '6. Chat Terjemahan Otomatis & Kontrak Harga Tetap',
          'Gunakan tab Chat untuk berdiskusi langsung dengan Seller (bahasa otomatis diterjemahkan AI). Untuk kebutuhan rutin, ajukan Kontrak Harga Tetap 1 Tahun di tab Kontrak — jika disetujui kedua pihak, harga Anda tetap terkunci meskipun harga katalog berubah.',
        ],
      ];

  let y = 46;
  for (const [heading, body] of sections) {
    doc.setFillColor(248, 242, 232);
    doc.roundedRect(14, y - 5, 182, 32, 3, 3, 'F');
    doc.setDrawColor(217, 154, 78);
    doc.setLineWidth(0.5);
    doc.roundedRect(14, y - 5, 182, 32, 3, 3, 'S');
    doc.setTextColor(92, 51, 24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(heading, 19, y + 2);
    doc.setTextColor(40, 30, 24);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const wrapped = doc.splitTextToSize(body, 172);
    doc.text(wrapped, 19, y + 9);
    y += 37;
  }

  doc.setFontSize(8.5);
  doc.setTextColor(120, 100, 85);
  doc.text(`Dicetak otomatis dari NusaExport pada ${new Date().toLocaleDateString('id-ID')}.`, 14, 286);

  const arrayBuffer = doc.output('arraybuffer');
  return new NextResponse(new Uint8Array(arrayBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
