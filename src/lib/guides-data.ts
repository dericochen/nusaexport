export interface GuideCallout {
  num: number;
  titleId: string;
  titleEn: string;
  descId: string;
  descEn: string;
}

export interface GuideStep {
  step: number;
  imagePath: string;
  headingId: string;
  headingEn: string;
  summaryId: string;
  summaryEn: string;
  callouts: GuideCallout[];
}

export const BUYER_GUIDE_STEPS: GuideStep[] = [
  {
    step: 1,
    imagePath: '/guides/buyer-1.jpg',
    headingId: 'Daftar Akun Pembeli & Konfirmasi Email',
    headingEn: 'Sign Up as Buyer & Confirm Your Email',
    summaryId:
      'Buka halaman Daftar, pilih peran Pembeli, lengkapi semua kolom wajib bertanda bintang merah (*), lalu cek kotak masuk email Anda untuk klik tautan konfirmasi sebelum mulai berbelanja.',
    summaryEn:
      'Open the Sign Up page, choose Coffee Buyer, fill in every field marked with a red asterisk (*), then open your inbox to click the confirmation link before shopping.',
    callouts: [
      {
        num: 1,
        titleId: 'Pilih Peran Pembeli & Bahasa Akun',
        titleEn: 'Select Buyer Role & Account Language',
        descId: 'Pilih "Pembeli Kopi" serta bahasa pilihan Anda (Indonesia atau English) agar tampilan dan terjemahan chat otomatis menyesuaikan.',
        descEn: 'Choose "Coffee Buyer" and your preferred language (Indonesian or English) for both UI and automatic chat translation.',
      },
      {
        num: 2,
        titleId: 'Isi Semua Kolom Wajib Bertanda Bintang Merah (*)',
        titleEn: 'Complete All Red Asterisk (*) Required Fields',
        descId: 'Nama lengkap, kota/negara domisili, nomor WhatsApp/telepon, email aktif, dan password wajib diisi agar pendaftaran bisa diproses.',
        descEn: 'Full name, city/country, phone/WhatsApp, active email, and password are required before registering.',
      },
      {
        num: 3,
        titleId: 'Klik Daftar & Cek Email Konfirmasi',
        titleEn: 'Click Sign Up & Confirm Your Email',
        descId: 'Setelah klik tombol Daftar, Anda akan diarahkan ke halaman tunggu verifikasi. Buka email dari NusaExport lalu klik tombol konfirmasi untuk langsung masuk ke Marketplace.',
        descEn: 'After clicking Sign Up, open the confirmation email from NusaExport and click the verification link to enter the Marketplace.',
      },
    ],
  },
  {
    step: 2,
    imagePath: '/guides/buyer-2.jpg',
    headingId: 'Cari Kopi dengan NusaAI & Bandingkan Harga Rp / USD',
    headingEn: 'Find Coffee with NusaAI & Compare IDR / USD Prices',
    summaryId:
      'Begitu login sebagai Pembeli, Anda langsung masuk ke Katalog Marketplace. Gunakan kolom pencarian NusaAI dengan bahasa sehari-hari, ganti tampilan harga Rupiah/USD, dan cek rating bintang tiap toko.',
    summaryEn:
      'Right after signing in, Buyers land straight on the Coffee Marketplace. Search in plain language using NusaAI, toggle Rp/USD currency, and check each store star rating.',
    callouts: [
      {
        num: 1,
        titleId: 'Pencarian Cerdas NusaAI',
        titleEn: 'NusaAI Smart Search Bar',
        descId: 'Ketik kebutuhan seperti "kopi termurah di sumatera utara" atau "arabika aceh 25 kg", lalu klik Cari Kopi.',
        descEn: 'Type natural requests like "cheapest coffee in north sumatra" or "aceh arabica 25 kg" and click Find Coffee.',
      },
      {
        num: 2,
        titleId: 'Pilih Mata Uang Rp (IDR) atau $ (USD)',
        titleEn: 'Switch Display Currency (IDR / USD)',
        descId: 'Harga kopi tampil dalam Rupiah dan USD sekaligus mengikuti kurs harian otomatis. Klik tombol Rp/USD untuk memilih tampilan utama.',
        descEn: 'Every listing shows both IDR and USD updated daily. Toggle Rp/USD to pick your primary currency.',
      },
      {
        num: 3,
        titleId: 'Rating Bintang & Tombol Beli / Coba Sampel 1 kg',
        titleEn: 'Star Rating & Buy / 1 kg Sample Buttons',
        descId: 'Lihat rating bintang (skala 1–5) sejajar di pojok kanan nama toko. Anda bisa langsung klik Beli Sekarang atau Coba 1 kg terlebih dahulu.',
        descEn: 'Check the 1–5 star rating aligned right on the store name row. Click Buy Now or order a 1 kg Sample first.',
      },
    ],
  },
  {
    step: 3,
    imagePath: '/guides/buyer-3.jpg',
    headingId: 'Cek Detail Produk, Alamat Lengkap Toko & Chat Penjual',
    headingEn: 'Inspect Product Details, Store Address & Chat Seller',
    summaryId:
      'Buka halaman produk untuk melihat foto asli kopi, harga grosir bertingkat, alamat lengkap toko penjual, jam operasional, hingga tombol Chat langsung yang dibantu Asisten NusaAI.',
    summaryEn:
      'Open any product page to inspect coffee photos, tiered wholesale discounts, full store address, operating hours, and direct Chat assisted by NusaAI.',
    callouts: [
      {
        num: 1,
        titleId: 'Alamat Lengkap Toko & Jam Operasional',
        titleEn: 'Full Store Address & Operating Hours',
        descId: 'Pastikan keaslian penjual dengan melihat alamat lengkap gudang/toko serta jam operasional resmi sebelum memesan.',
        descEn: 'Verify seller authenticity via their full store/warehouse address and operating hours.',
      },
      {
        num: 2,
        titleId: 'Harga Rupiah & USD + Diskon Grosir',
        titleEn: 'IDR & USD Prices + Bulk Discounts',
        descId: 'Pilih mode Grosir atau Sampel 1–5 kg, pilih kemasan karung/vakum, dan lihat potongan harga otomatis saat jumlah ditambah.',
        descEn: 'Choose Bulk or 1–5 kg Sample mode, pick packaging type, and watch bulk discounts apply automatically.',
      },
      {
        num: 3,
        titleId: 'Tombol Chat Penjual & Tambah Keranjang',
        titleEn: 'Chat Seller & Add to Cart Buttons',
        descId: 'Klik Chat untuk bertanya soal stok/harga (dijawab instan oleh NusaAI khusus toko tersebut) atau klik Beli Sekarang untuk cek ongkir.',
        descEn: 'Click Chat to ask about stock or pricing (instantly answered by store-locked NusaAI) or click Buy Now.',
      },
    ],
  },
  {
    step: 4,
    imagePath: '/guides/buyer-4.jpg',
    headingId: 'Isi Alamat Lengkap & Cek Ongkir Otomatis NusaAI',
    headingEn: 'Fill Shipping Address & Check Live NusaAI Shipping Rates',
    summaryId:
      'Di dalam Keranjang, lengkapi alamat pengiriman bertanda bintang merah (*), pilih pengiriman Tercepat atau Ekonomi, lalu lihat rute serta total biaya final sebelum membuat pesanan.',
    summaryEn:
      'Inside the Cart drawer, fill in required red-asterisk (*) shipping fields, choose Fastest or Economy delivery, and review the full route and final total before placing your order.',
    callouts: [
      {
        num: 1,
        titleId: 'Pilihan Pengiriman Tercepat atau Ekonomi',
        titleEn: 'Fastest or Economy Shipping Choice',
        descId: 'Pilih Tercepat (kargo udara/ekspres) atau Ekonomi (kapal laut/kurir darat hemat) sesuai kebutuhan waktu dan anggaran Anda.',
        descEn: 'Pick Fastest (air/express) or Economy (sea/economy ground courier) to fit your timeline and budget.',
      },
      {
        num: 2,
        titleId: 'Alamat Lengkap Wajib Bertanda Bintang Merah (*)',
        titleEn: 'Required Shipping Address Marked with Red (*)',
        descId: 'Isi nama penerima, no. WA, provinsi, kota, kecamatan, kode pos, dan nama jalan. Simpan alamat agar tidak perlu mengetik ulang pada pesanan berikutnya.',
        descEn: 'Fill recipient name, phone, province, city, district, postal code, and street address. Save it for 1-click future orders.',
      },
      {
        num: 3,
        titleId: 'Hitung Ongkir NusaAI & Buat Pesanan',
        titleEn: 'Calculate NusaAI Rate & Place Order',
        descId: 'NusaAI otomatis menampilkan rute pengiriman tahap demi tahap dan total biaya akhir. Jika sudah cocok, klik Buat Pesanan.',
        descEn: 'NusaAI calculates step-by-step routes and the exact landed cost. Once satisfied, click Place Order.',
      },
    ],
  },
  {
    step: 5,
    imagePath: '/guides/buyer-5.jpg',
    headingId: 'Pantau Pesanan, Transfer Bank & Chat Asisten NusaAI',
    headingEn: 'Track Orders, Upload Transfer Proof & Use NusaAI Chat',
    summaryId:
      'Masuk ke menu Dashboard untuk memantau status pesanan, mengunggah bukti transfer bank, chat lintas bahasa bersama NusaAI, serta membuat Langganan Pasokan Rutin.',
    summaryEn:
      'Open your Dashboard to track order progress, upload bank transfer receipts, chat with automatic NusaAI translation, and set up Recurring Supply Plans.',
    callouts: [
      {
        num: 1,
        titleId: 'Menu Navigasi Pembeli di Sisi Kiri',
        titleEn: 'Buyer Sidebar Navigation',
        descId: 'Gunakan menu Pesanan Saya, Chat & NusaAI, Langganan Pasokan, dan Akun & Alamat untuk mengatur seluruh aktivitas belanja Anda.',
        descEn: 'Switch between My Orders, Chat & NusaAI, Supply Plans, and Account & Addresses.',
      },
      {
        num: 2,
        titleId: 'Filter Status Pesanan & Unggah Bukti Transfer',
        titleEn: 'Order Status Tabs & Bank Transfer Proof',
        descId: 'Setelah penjual menyetujui stok, rekening resmi penjual muncul otomatis. Transfer lalu unggah foto bukti transfer untuk diverifikasi penjual & admin.',
        descEn: 'Once the seller confirms stock, their official bank account appears. Transfer and upload your receipt for verification.',
      },
      {
        num: 3,
        titleId: 'Chat Otomatis Terjemahan & Asisten Toko NusaAI',
        titleEn: 'Auto-Translated Chat & Store NusaAI Assistant',
        descId: 'Setiap balasan otomatis dari asisten toko selalu ditandai keterangan kecil "Dijawab otomatis oleh NusaAI". Jika butuh bantuan penjual langsung, NusaAI akan meneruskan pesan Anda.',
        descEn: 'Every automated reply clearly shows a caption "Answered automatically by NusaAI". Complex requests are handed off to the human seller.',
      },
    ],
  },
];

export const SELLER_GUIDE_STEPS: GuideStep[] = [
  {
    step: 1,
    imagePath: '/guides/seller-1.jpg',
    headingId: 'Halaman Utama Penjual: Langsung ke Pesanan Masuk',
    headingEn: 'Seller Homepage: Directly to Incoming Orders',
    summaryId:
      'Begitu login sebagai Penjual, Anda langsung melihat halaman Pesanan Masuk agar tidak pernah melewatkan pesanan baru, konfirmasi stok, cek bukti transfer, maupun input nomor resi.',
    summaryEn:
      'Right after signing in, Sellers land directly on Incoming Orders so you never miss stock confirmations, transfer checks, or shipping updates.',
    callouts: [
      {
        num: 1,
        titleId: 'Menu Utama Pesanan Masuk',
        titleEn: 'Incoming Orders Home Menu',
        descId: 'Angka penanda di samping menu menunjukkan jumlah pesanan baru yang menunggu konfirmasi stok dari toko Anda.',
        descEn: 'The badge count highlights new orders awaiting your stock confirmation.',
      },
      {
        num: 2,
        titleId: 'Konfirmasi Stok & Cek Bukti Transfer Pembeli',
        titleEn: 'Confirm Stock & Check Buyer Transfer Proof',
        descId: 'Klik "Konfirmasi Stok Siap" untuk membuka pembayaran pembeli. Setelah pembeli unggah bukti transfer, klik "Dana Masuk" atau ajukan sanggahan dengan bukti mutasi bank jika dana belum masuk.',
        descEn: 'Click "Confirm Stock Ready" to unlock payment. Once paid, verify funds received or submit bank statement proof to Admin if funds did not arrive.',
      },
      {
        num: 3,
        titleId: 'Input Resi, Cetak Label & Lihat Toko Saya',
        titleEn: 'Enter Tracking, Print Label & Preview Store',
        descId: 'Masukkan nomor resi/ekspedisi dan majukan status ke Pengiriman agar pesanan terkunci dari pembatalan sepihak. Klik "Lihat Toko Saya" kapan saja untuk meninjau etalase.',
        descEn: 'Enter tracking numbers and advance shipping status (which locks buyer cancellation). Click "Preview My Storefront" anytime.',
      },
    ],
  },
  {
    step: 2,
    imagePath: '/guides/seller-2.jpg',
    headingId: 'Kelola Produk, Stok & Harga Kopi (Rp & USD)',
    headingEn: 'Manage Coffee Products, Stock & Dual Pricing',
    summaryId:
      'Buka menu Produk & Stok untuk melihat semua kopi yang tayang di toko Anda, mengubah harga/stok, mengarsipkan produk sementara, atau menayangkan kopi panen baru.',
    summaryEn:
      'Open Products & Stock to manage live coffee listings, update stock or pricing, archive items temporarily, or publish new harvest stock.',
    callouts: [
      {
        num: 1,
        titleId: 'Daftar Produk Toko Anda',
        titleEn: 'Your Store Product Table',
        descId: 'Tampilkan nama kopi, rating bintang, stok tersedia, serta harga otomatis dalam Rupiah & USD mengikuti kurs harian.',
        descEn: 'Review product names, star ratings, stock levels, and live daily IDR/USD pricing at a glance.',
      },
      {
        num: 2,
        titleId: 'Tombol Arsip, Ubah & Hapus Produk',
        titleEn: 'Archive, Edit & Delete Buttons',
        descId: 'Klik ikon pensil untuk mengubah harga/stok, ikon arsip untuk menyembunyikan produk sementara saat stok habis, atau ikon hapus.',
        descEn: 'Click the pencil icon to edit price/stock, archive icon to pause out-of-stock items, or trash icon to delete.',
      },
      {
        num: 3,
        titleId: 'Form Tayangkan Produk Kopi Baru',
        titleEn: 'Publish New Coffee Product Form',
        descId: 'Pilih catatan panen, tentukan harga jual, minimal beli, diskon grosir, harga sampel 1 kg, dan foto produk (otomatis terpotong rapi 16:9).',
        descEn: 'Pick recorded harvest stock, set prices, bulk discounts, 1 kg sample price, and upload a cover photo (auto-cropped 16:9).',
      },
    ],
  },
  {
    step: 3,
    imagePath: '/guides/seller-3.jpg',
    headingId: 'Atur Alamat Lengkap Toko, Rekening & Asisten Chat NusaAI',
    headingEn: 'Configure Store Address, Bank Account & NusaAI Assistant',
    summaryId:
      'Buka menu Profil Toko & NusaAI untuk mengisi alamat lengkap toko (tampil di etalase publik), rekening bank penerima transfer, jam operasional, dan info FAQ untuk Asisten Chat NusaAI.',
    summaryEn:
      'Open Store & NusaAI to fill your full store address (displayed publicly), payout bank account, operating hours, and store FAQ notes for NusaAI.',
    callouts: [
      {
        num: 1,
        titleId: 'Alamat Lengkap Toko / Gudang (Wajib *)',
        titleEn: 'Full Store / Warehouse Address (Required *)',
        descId: 'Isi alamat jalan, kecamatan, kota, dan kode pos toko Anda. Alamat lengkap ini langsung tampil di halaman profil toko dan halaman produk.',
        descEn: 'Enter your complete street address, city, and postal code. This displays directly on your storefront and product pages.',
      },
      {
        num: 2,
        titleId: 'Pengaturan Asisten Chat NusaAI & Jam Operasional',
        titleEn: 'NusaAI Store Chat Assistant & Operating Hours',
        descId: 'Aktifkan balasan otomatis NusaAI, isi jam operasional toko, dan tambahkan info FAQ. NusaAI HANYA menjawab informasi toko Anda sendiri dan akan mengarahkan pembeli menunggu jika butuh balasan langsung Anda.',
        descEn: 'Enable NusaAI auto-reply, set operating hours, and add FAQ notes. NusaAI is strictly locked to your store data only.',
      },
      {
        num: 3,
        titleId: 'Rekening Bank Penerima Transfer',
        titleEn: 'Bank Account for Receiving Transfers',
        descId: 'Isi Nama Bank, Nomor Rekening, dan Nama Pemilik Rekening agar pembeli dapat langsung mentransfer pembayaran setelah stok dikonfirmasi.',
        descEn: 'Fill Bank Name, Account Number, and Account Holder Name so buyers know where to transfer after stock confirmation.',
      },
    ],
  },
  {
    step: 4,
    imagePath: '/guides/seller-4.jpg',
    headingId: 'Buat Voucher Diskon & Langganan Pasokan Rutin',
    headingEn: 'Create Discount Vouchers & Recurring Supply Plans',
    summaryId:
      'Gunakan Voucher Diskon untuk memberi potongan harga khusus hasil negosiasi dengan batas pemakaian yang aman dari bentrok, serta Langganan Pasokan untuk pelanggan kedai/roastery rutin.',
    summaryEn:
      'Issue Discount Vouchers with safe usage limits after negotiation, and set up Recurring Supply Plans for repeat coffee shop or roastery buyers.',
    callouts: [
      {
        num: 1,
        titleId: 'Kode Voucher & Besaran Diskon',
        titleEn: 'Voucher Code & Discount Amount',
        descId: 'Buat kode mudah diingat (contoh: NEGO10), pilih diskon persen (%) atau potongan USD, serta minimal berat pembelian.',
        descEn: 'Enter a custom code (e.g., NEGO10), select percentage or fixed USD discount, and set minimum order weight.',
      },
      {
        num: 2,
        titleId: 'Batas Pemakaian & Perlindungan Checkout Bersamaan',
        titleEn: 'Usage Caps & Simultaneous Checkout Protection',
        descId: 'Atur berapa kali voucher boleh dipakai dan berapa pembeli unik yang berhak. Jika diset 1× pakai dan 2 pembeli checkout bersamaan, sistem otomatis menolak pembeli kedua.',
        descEn: 'Set max total uses and max unique buyers. Simultaneous checkouts cannot exceed your configured limit.',
      },
      {
        num: 3,
        titleId: 'Langganan Pasokan Rutin di Menu Sebelah',
        titleEn: 'Recurring Supply Plans Menu',
        descId: 'Buka menu Langganan Pasokan untuk menyetujui jadwal kirim bulanan/per panen dengan harga terjaga (±25% harga katalog) dan skema pembayaran jelas.',
        descEn: 'Open Supply Plans to approve monthly or harvest-based deliveries with fair price guardrails and clear payment terms.',
      },
    ],
  },
  {
    step: 5,
    imagePath: '/guides/seller-5.jpg',
    headingId: 'Tampilan Halaman Toko Publik & Chat Terjemahan NusaAI',
    headingEn: 'Public Storefront Profile & NusaAI Translated Chat',
    summaryId:
      'Pembeli dapat mengunjungi halaman toko publik Anda untuk melihat alamat lengkap, jam operasional, status Asisten NusaAI, koleksi kopi dengan rating bintang, dan memulai chat langsung.',
    summaryEn:
      'Buyers can visit your public storefront to see your full address, operating hours, NusaAI Assistant badge, star-rated coffee catalog, and start chatting.',
    callouts: [
      {
        num: 1,
        titleId: 'Identitas Toko, Alamat Lengkap & Jam Operasional',
        titleEn: 'Store Identity, Full Address & Hours',
        descId: 'Semua informasi profil yang Anda isi langsung tampil rapi di bagian atas toko sehingga pembeli dalam dan luar negeri lebih percaya.',
        descEn: 'Your verified badge, full store address, and operating hours appear prominently at the top of your storefront.',
      },
      {
        num: 2,
        titleId: 'Badge Asisten Chat NusaAI & Tombol Chat Penjual',
        titleEn: 'NusaAI Assistant Badge & Direct Chat Button',
        descId: 'Pembeli dapat langsung klik Chat Penjual. Pesan bahasa asing otomatis diterjemahkan oleh NusaAI ke Bahasa Indonesia di akun Anda.',
        descEn: 'Buyers click Chat Seller to message you; foreign-language messages are auto-translated by NusaAI into your language.',
      },
      {
        num: 3,
        titleId: 'Koleksi Produk Kopi & Rating Bintang',
        titleEn: 'Coffee Catalog & 1–5 Star Ratings',
        descId: 'Setiap produk tampil bersih dengan foto 16:9, rating bintang (1–5) di pojok kanan nama toko, dan harga Rupiah & USD sekaligus.',
        descEn: 'Every listing displays a crisp 16:9 photo, 1–5 star rating aligned right on the store row, and dual IDR/USD pricing.',
      },
    ],
  },
];
