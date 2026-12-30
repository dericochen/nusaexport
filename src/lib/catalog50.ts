import type { CoffeeVariety, HarvestLot, ProcessedBatch, ProcessMethod, UserAccount } from './types';

/** Real, unbranded CC-licensed & user-uploaded coffee photographs (no AI-generated images). */
export const REAL_COFFEE_IMAGES = [
  '/images/hero-beans.jpg',
  '/images/hero-cherries.jpg',
  '/images/hero-harvest.jpg',
  '/images/hero-sort.jpg',
  '/images/coffee/coffee-01.jpg',
  '/images/coffee/coffee-02.jpg',
  '/images/coffee/coffee-04.jpg',
  '/images/coffee/coffee-06.jpg',
  '/images/coffee/coffee-07.jpg',
  '/images/coffee/coffee-10.jpg',
  '/images/coffee/coffee-11.jpg',
  '/images/coffee/coffee-12.jpg',
  '/images/coffee/coffee-13.jpg',
  '/images/coffee/coffee-14.jpg',
  '/images/coffee/coffee-16.jpg',
  '/images/coffee/coffee-17.jpg',
  '/images/coffee/coffee-18.jpg',
  '/images/coffee/coffee-23.jpg',
];

export interface RegionalSellerSpec {
  id: string;
  username: string;
  email: string;
  initialPassword: string;
  name: string;
  organization: string;
  city: string;
  region: string;
  businessAddress: string;
  storeHours: string;
  storeFaqNotes: string;
  phone: string;
  bankName: string;
  bankAccountNo: string;
  bio: string;
  provinces: string[];
}

/** 20 verified Indonesian coffee seller accounts from 20 diverse cities covering all 38 provinces. */
export const REGIONAL_SELLERS_20: RegionalSellerSpec[] = [
  {
    id: 'usr-sel-01',
    username: 'kopi_takengon',
    email: 'takengon@nusaexport.id',
    initialPassword: 'Takengon#2026',
    name: 'Rahmat Gayo',
    organization: 'Koperasi Gayo Takengon',
    city: 'Takengon',
    region: 'Takengon, Aceh',
    businessAddress: 'Jl. Lebe Kader No. 48, Kec. Lut Tawar, Kab. Aceh Tengah, Aceh 24511',
    storeHours: 'Senin - Sabtu, 08:00 - 17:00 WIB',
    storeFaqNotes: 'Tersedia sampel 1 kg dan kirim grosir via darat maupun laut dari Pelabuhan Belawan. Sortir petik merah dan siap kirim 1-2 hari kerja setelah transfer terkonfirmasi.',
    phone: '+62 812-6101-2001',
    bankName: 'BCA',
    bankAccountNo: '7120010001',
    bio: 'Koperasi petani Arabika Gayo dataran tinggi 1.450 mdpl di Aceh Tengah & Bener Meriah, siap kirim sampel maupun ekspor.',
    provinces: ['Aceh'],
  },
  {
    id: 'usr-sel-02',
    username: 'kopi_medan',
    email: 'medan@nusaexport.id',
    initialPassword: 'Medan#2026',
    name: 'Rizal Nasution',
    organization: 'Mandailing & Toba Highland Mill',
    city: 'Medan',
    region: 'Medan, Sumatera Utara',
    businessAddress: 'Jl. K.L. Yos Sudarso Km 11,5 No. 22, Medan Deli, Kota Medan, Sumatera Utara 20241',
    storeHours: 'Senin - Sabtu, 08:30 - 17:30 WIB',
    storeFaqNotes: 'Gudang dekat Pelabuhan Belawan, mendukung pengiriman cepat domestik dan ekspor luar negeri. Bisa beli sampel 1 kg sebelum order borongan.',
    phone: '+62 812-6101-2002',
    bankName: 'Mandiri',
    bankAccountNo: '1060010002',
    bio: 'Pengelola green bean Arabika Mandailing Natal dan Lintong Humbang Hasundutan berbasis hub Pelabuhan Belawan Medan.',
    provinces: ['Sumatera Utara'],
  },
  {
    id: 'usr-sel-03',
    username: 'kopi_padang',
    email: 'padang@nusaexport.id',
    initialPassword: 'Padang#2026',
    name: 'Hendra Putra',
    organization: 'Koperasi Solok Minang Roasters',
    city: 'Padang',
    region: 'Padang, Sumatera Barat',
    businessAddress: 'Jl. Raya Alahan Panjang Km 4, Lembah Gumanti, Solok / Hub Jl. Khatib Sulaiman No. 19, Padang, Sumatera Barat 25135',
    storeHours: 'Senin - Sabtu, 08:00 - 17:00 WIB',
    storeFaqNotes: 'Kopi panen terbaru Solok Radjo & Agam, dikemas karung goni atau plastik kedap udara sesuai pilihan di halaman produk.',
    phone: '+62 812-6101-2003',
    bankName: 'BNI',
    bankAccountNo: '0280010003',
    bio: 'Produsen Arabika Solok Radjo dan Fine Robusta Agam Bukittinggi dengan standar sortir Grade 1 ekspor.',
    provinces: ['Sumatera Barat'],
  },
  {
    id: 'usr-sel-04',
    username: 'kopi_pekanbaru',
    email: 'pekanbaru@nusaexport.id',
    initialPassword: 'Pekanbaru#2026',
    name: 'Syahrul Anwar',
    organization: 'Riau Liberika Gambut Nusantara',
    city: 'Pekanbaru',
    region: 'Pekanbaru, Riau',
    businessAddress: 'Jl. Soekarno Hatta No. 104, Kec. Marpoyan Damai, Kota Pekanbaru, Riau 28282',
    storeHours: 'Senin - Sabtu, 08:00 - 17:00 WIB',
    storeFaqNotes: 'Spesialis Liberika Meranti & Robusta Bintan. Siap kirim ke seluruh Indonesia dan negara tujuan Asia/Eropa.',
    phone: '+62 812-6101-2004',
    bankName: 'BRI',
    bankAccountNo: '0340010004',
    bio: 'Spesialis kopi Liberika lahan gambut Meranti dan Robusta Kepulauan Riau beraroma nangka khas untuk pasar Asia.',
    provinces: ['Riau', 'Kepulauan Riau'],
  },
  {
    id: 'usr-sel-05',
    username: 'kopi_jambi',
    email: 'jambi@nusaexport.id',
    initialPassword: 'Jambi#2026',
    name: 'Dedi Kurniawan',
    organization: 'Koperasi Alam Kerinci Jambi',
    city: 'Jambi',
    region: 'Jambi, Jambi',
    businessAddress: 'Jl. Raya Kayu Aro No. 15, Kerinci / Gudang Jl. Jend. Sudirman No. 61, Kota Jambi, Jambi 36138',
    storeHours: 'Senin - Sabtu, 08:00 - 16:30 WIB',
    storeFaqNotes: 'Kopi asli kaki Gunung Kerinci & Liberika Tanjung Jabung. Siap kirim sampel maupun partai besar dengan dokumen lengkap.',
    phone: '+62 812-6101-2005',
    bankName: 'BCA',
    bankAccountNo: '7120010005',
    bio: 'Pengolah Arabika Honey Kayu Aro kaki Gunung Kerinci dan Liberika Tanjung Jabung Barat dengan catatan asal kebun lengkap.',
    provinces: ['Jambi'],
  },
  {
    id: 'usr-sel-06',
    username: 'kopi_palembang',
    email: 'palembang@nusaexport.id',
    initialPassword: 'Palembang#2026',
    name: 'Arif Pratama',
    organization: 'Dempo & Semendo Coffee Mill',
    city: 'Palembang',
    region: 'Palembang, Sumatera Selatan',
    businessAddress: 'Jl. Kol. H. Burlian Km 7 No. 88, Kec. Sukarami, Kota Palembang, Sumatera Selatan 30152',
    storeHours: 'Senin - Sabtu, 08:00 - 17:00 WIB',
    storeFaqNotes: 'Stok besar Robusta Pagar Alam, Kepahiang & Arabika Semendo. Diskon grosir otomatis mulai pembelian 100 kg.',
    phone: '+62 812-6101-2006',
    bankName: 'Mandiri',
    bankAccountNo: '1130010006',
    bio: 'Sentra Fine Robusta Pagar Alam, Arabika Semendo, serta kopi Bangka Belitung & Bengkulu dengan kapasitas kontainer.',
    provinces: ['Sumatera Selatan', 'Kepulauan Bangka Belitung', 'Bengkulu'],
  },
  {
    id: 'usr-sel-07',
    username: 'kopi_lampung',
    email: 'lampung@nusaexport.id',
    initialPassword: 'Lampung#2026',
    name: 'Budi Santoso',
    organization: 'Lampung Fine Mill Liwa',
    city: 'Bandar Lampung',
    region: 'Bandar Lampung, Lampung',
    businessAddress: 'Jl. Soekarno Hatta Bypass No. 55, Kec. Panjang, Kota Bandar Lampung, Lampung 35241',
    storeHours: 'Senin - Sabtu, 08:00 - 17:00 WIB',
    storeFaqNotes: 'Gudang dekat Pelabuhan Panjang, siap kirim darat ke Jawa/Sumatera dan kapal laut untuk ekspor.',
    phone: '+62 812-6101-2007',
    bankName: 'BNI',
    bankAccountNo: '0280010007',
    bio: 'Pemasok utama Fine Robusta petik merah Lampung Barat dan Arabika Ulubelu dengan fasilitas pengeringan solar dome.',
    provinces: ['Lampung'],
  },
  {
    id: 'usr-sel-08',
    username: 'kopi_jakarta',
    email: 'jakarta@nusaexport.id',
    initialPassword: 'Jakarta#2026',
    name: 'Andi Wijaya',
    organization: 'Batavia Nusantara Export Hub',
    city: 'Jakarta Selatan',
    region: 'Jakarta Selatan, DKI Jakarta',
    businessAddress: 'Jl. TB Simatupang Kav. 18, Cilandak, Jakarta Selatan, DKI Jakarta 12430',
    storeHours: 'Senin - Jumat, 09:00 - 18:00 WIB',
    storeFaqNotes: 'Pengiriman sangat cepat dari Jakarta, tersedia layanan sampel ekspres 1-2 hari kerja dan ekspor via Tanjung Priok.',
    phone: '+62 812-6101-2008',
    bankName: 'BCA',
    bankAccountNo: '7120010008',
    bio: 'Hub kurasi dan konsolidasi ekspor kopi Banten & DKI Jakarta dekat Pelabuhan Tanjung Priok dengan layanan sampel cepat.',
    provinces: ['DKI Jakarta', 'Banten'],
  },
  {
    id: 'usr-sel-09',
    username: 'kopi_bandung',
    email: 'bandung@nusaexport.id',
    initialPassword: 'Bandung#2026',
    name: 'Asep Hidayat',
    organization: 'Priangan & Puntang Highland Mill',
    city: 'Bandung',
    region: 'Bandung, Jawa Barat',
    businessAddress: 'Jl. Raya Ciwidey - Rancabali Km 6, Kab. Bandung, Jawa Barat 40973',
    storeHours: 'Senin - Sabtu, 08:00 - 17:00 WIB',
    storeFaqNotes: 'Arabika Java Preanger & Gunung Puntang panen terbaru. Bisa pesan sampel 1 kg atau borongan kedai & roastery.',
    phone: '+62 812-6101-2009',
    bankName: 'Mandiri',
    bankAccountNo: '1300010009',
    bio: 'Koperasi petani Arabika Java Preanger Ciwidey dan Gunung Puntang Malabar dengan skor cupping spesialti 86+.',
    provinces: ['Jawa Barat'],
  },
  {
    id: 'usr-sel-10',
    username: 'kopi_semarang',
    email: 'semarang@nusaexport.id',
    initialPassword: 'Semarang#2026',
    name: 'Slamet Widodo',
    organization: 'Sindoro Sumbing Coffee Co.',
    city: 'Semarang',
    region: 'Semarang, Jawa Tengah',
    businessAddress: 'Jl. Raya Kaligawe Km 5 No. 32, Kec. Genuk, Kota Semarang, Jawa Tengah 50111',
    storeHours: 'Senin - Sabtu, 08:00 - 17:00 WIB',
    storeFaqNotes: 'Akses langsung ke Pelabuhan Tanjung Emas Semarang. Biji kopi Temanggung Sindoro & Posong dikemas rapi anti lembap.',
    phone: '+62 812-6101-2010',
    bankName: 'BRI',
    bankAccountNo: '0340010010',
    bio: 'Produsen Arabika Sindoro dan Fine Robusta Posong Temanggung dengan jalur pengiriman langsung Pelabuhan Tanjung Emas.',
    provinces: ['Jawa Tengah'],
  },
  {
    id: 'usr-sel-11',
    username: 'kopi_jogja',
    email: 'jogja@nusaexport.id',
    initialPassword: 'Jogja#2026',
    name: 'Bagus Nugroho',
    organization: 'Kopi Lereng Merapi Jogja',
    city: 'Yogyakarta',
    region: 'Sleman, DI Yogyakarta',
    businessAddress: 'Jl. Kaliurang Km 14,5, Kec. Pakem, Kab. Sleman, DI Yogyakarta 55582',
    storeHours: 'Senin - Sabtu, 08:30 - 17:00 WIB',
    storeFaqNotes: 'Kopi Lereng Merapi asli petani Pakem & Cangkringan. Siap bantu pengiriman kargo hemat ke seluruh Indonesia.',
    phone: '+62 812-6101-2011',
    bankName: 'BCA',
    bankAccountNo: '7120010011',
    bio: 'Pengolah Arabika dan Robusta tanah vulkanik lereng Gunung Merapi Yogyakarta dengan catatan rasa rempah kayu manis.',
    provinces: ['DI Yogyakarta'],
  },
  {
    id: 'usr-sel-12',
    username: 'kopi_malang',
    email: 'malang@nusaexport.id',
    initialPassword: 'Malang#2026',
    name: 'Fajar Prasetyo',
    organization: 'Java Ijen & Dampit Mill',
    city: 'Malang',
    region: 'Malang, Jawa Timur',
    businessAddress: 'Jl. Raya Dampit - Turen No. 77, Kec. Dampit, Kab. Malang, Jawa Timur 65181',
    storeHours: 'Senin - Sabtu, 08:00 - 17:00 WIB',
    storeFaqNotes: 'Sentra Robusta Dampit & Arabika Ijen Bondowoso. Pengiriman laut langsung dari Pelabuhan Tanjung Perak Surabaya.',
    phone: '+62 812-6101-2012',
    bankName: 'Mandiri',
    bankAccountNo: '1440010012',
    bio: 'Eksportir Arabika Bondowoso Ijen Raung dan Robusta Dampit Malang terverifikasi untuk pengiriman Tanjung Perak Surabaya.',
    provinces: ['Jawa Timur'],
  },
  {
    id: 'usr-sel-13',
    username: 'kopi_denpasar',
    email: 'denpasar@nusaexport.id',
    initialPassword: 'Denpasar#2026',
    name: 'I Made Wijaya',
    organization: 'Subak Abian Kintamani Bali',
    city: 'Denpasar',
    region: 'Denpasar, Bali',
    businessAddress: 'Jl. Raya Kintamani No. 29, Kec. Kintamani, Kab. Bangli / Hub Jl. Mahendradatta No. 45, Denpasar, Bali 80119',
    storeHours: 'Senin - Sabtu, 08:30 - 17:30 WITA',
    storeFaqNotes: 'Kopi Kintamani & Pupuan asli koperasi Subak Abian Bali. Bisa kirim via udara dari Bandara Ngurah Rai maupun kargo laut.',
    phone: '+62 812-6101-2013',
    bankName: 'BCA',
    bankAccountNo: '7120010013',
    bio: 'Koperasi petani Subak Abian Arabika Kintamani dan Robusta Pupuan Tabanan dengan sistem tumpang sari jeruk organik.',
    provinces: ['Bali'],
  },
  {
    id: 'usr-sel-14',
    username: 'kopi_mataram',
    email: 'mataram@nusaexport.id',
    initialPassword: 'Mataram#2026',
    name: 'Lalu Hamdan',
    organization: 'Rinjani Sembalun Coffee Lombok',
    city: 'Mataram',
    region: 'Mataram, Nusa Tenggara Barat',
    businessAddress: 'Jl. Raya Sembalun Lawang No. 12, Lombok Timur / Hub Jl. Pejanggik No. 70, Mataram, NTB 83126',
    storeHours: 'Senin - Sabtu, 08:00 - 17:00 WITA',
    storeFaqNotes: 'Arabika vulkanik Rinjani Sembalun panen segar. Pengemasan kedap udara tersedia untuk menjaga aroma buah.',
    phone: '+62 812-6101-2014',
    bankName: 'BRI',
    bankAccountNo: '0340010014',
    bio: 'Penghasil Arabika vulkanik lereng Gunung Rinjani Sembalun Lombok Timur dengan proses Natural & Honey pilihan.',
    provinces: ['Nusa Tenggara Barat'],
  },
  {
    id: 'usr-sel-15',
    username: 'kopi_kupang',
    email: 'kupang@nusaexport.id',
    initialPassword: 'Kupang#2026',
    name: 'Yosef Mau',
    organization: 'Koperasi Flores Bajawa & Colol',
    city: 'Kupang',
    region: 'Kupang, Nusa Tenggara Timur',
    businessAddress: 'Jl. Timor Raya Km 6 No. 38, Kelapa Lima, Kota Kupang, Nusa Tenggara Timur 85228',
    storeHours: 'Senin - Sabtu, 08:00 - 16:30 WITA',
    storeFaqNotes: 'Langsung dari petani Flores Bajawa dan Colol Manggarai. Siap sampel 1 kg dan pasokan rutin kedai maupun ekspor.',
    phone: '+62 812-6101-2015',
    bankName: 'BNI',
    bankAccountNo: '0280010015',
    bio: 'Pengelola Arabika Flores Bajawa Ngada dan Manggarai Colol organik dengan profil coklat susu dan vanila.',
    provinces: ['Nusa Tenggara Timur'],
  },
  {
    id: 'usr-sel-16',
    username: 'kopi_pontianak',
    email: 'pontianak@nusaexport.id',
    initialPassword: 'Pontianak#2026',
    name: 'Rudi Hartono',
    organization: 'Borneo Liberika Kayong Mill',
    city: 'Pontianak',
    region: 'Pontianak, Kalimantan Barat',
    businessAddress: 'Jl. Ahmad Yani II Km 8 No. 21, Kubu Raya, Pontianak, Kalimantan Barat 78391',
    storeHours: 'Senin - Sabtu, 08:00 - 17:00 WIB',
    storeFaqNotes: 'Spesialis Liberika & Robusta Kalimantan. Proses pengeringan terjaga sehingga biji bersih dan kadar air aman.',
    phone: '+62 812-6101-2016',
    bankName: 'Mandiri',
    bankAccountNo: '1460010016',
    bio: 'Koperasi kopi Liberika & Robusta Kalimantan Barat, Tengah, dan Selatan dengan kadar air terukur ketat <12%.',
    provinces: ['Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan'],
  },
  {
    id: 'usr-sel-17',
    username: 'kopi_balikpapan',
    email: 'balikpapan@nusaexport.id',
    initialPassword: 'Balikpapan#2026',
    name: 'Wahyu Saputra',
    organization: 'Mahakam & Krayan Coffee Export',
    city: 'Balikpapan',
    region: 'Balikpapan, Kalimantan Timur',
    businessAddress: 'Jl. Mulawarman No. 64, Kec. Balikpapan Timur, Kota Balikpapan, Kalimantan Timur 76116',
    storeHours: 'Senin - Sabtu, 08:30 - 17:00 WITA',
    storeFaqNotes: 'Kopi Arabika Krayan dataran tinggi & Robusta Berau. Siap kirim melalui Pelabuhan Semayang & Bandara Sepinggan.',
    phone: '+62 812-6101-2017',
    bankName: 'BCA',
    bankAccountNo: '7120010017',
    bio: 'Pemasok Arabika Krayan dataran tinggi perbatasan Kalimantan Utara dan Robusta Berau melalui pelabuhan Balikpapan.',
    provinces: ['Kalimantan Timur', 'Kalimantan Utara'],
  },
  {
    id: 'usr-sel-18',
    username: 'kopi_manado',
    email: 'manado@nusaexport.id',
    initialPassword: 'Manado#2026',
    name: 'Steven Lengkong',
    organization: 'Minahasa & Pinogu Origin Mill',
    city: 'Manado',
    region: 'Manado, Sulawesi Utara',
    businessAddress: 'Jl. Raya Manado - Bitung Km 9, Kec. Kalawat, Minahasa Utara / Manado, Sulawesi Utara 95378',
    storeHours: 'Senin - Sabtu, 08:00 - 17:00 WITA',
    storeFaqNotes: 'Arabika Minahasa, Pinogu Gorontalo & Napu Poso. Pengiriman kapal langsung via Pelabuhan Bitung.',
    phone: '+62 812-6101-2018',
    bankName: 'BNI',
    bankAccountNo: '0280010018',
    bio: 'Sentra Arabika Minahasa Kotamobagu, Robusta Organik Pinogu Gorontalo, serta Arabika Napu Poso Sulawesi Tengah.',
    provinces: ['Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah'],
  },
  {
    id: 'usr-sel-19',
    username: 'kopi_makassar',
    email: 'makassar@nusaexport.id',
    initialPassword: 'Makassar#2026',
    name: 'Daniel Pongtiku',
    organization: 'Toraja & Kalosi Origin Mill',
    city: 'Makassar',
    region: 'Makassar, Sulawesi Selatan',
    businessAddress: 'Jl. Perintis Kemerdekaan Km 12 No. 90, Tamalanrea, Kota Makassar, Sulawesi Selatan 90245',
    storeHours: 'Senin - Sabtu, 08:00 - 17:30 WITA',
    storeFaqNotes: 'Kopi Toraja Sesean, Enrekang Kalosi, Mamasa, dan Maluku. Hub ekspor utama Pelabuhan Makassar.',
    phone: '+62 812-6101-2019',
    bankName: 'Mandiri',
    bankAccountNo: '1520010019',
    bio: 'Eksportir Arabika Tana Toraja Sesean, Enrekang Kalosi, Mamasa, Kolaka, dan kopi rempah Maluku via Pelabuhan Makassar.',
    provinces: ['Sulawesi Selatan', 'Sulawesi Barat', 'Sulawesi Tenggara', 'Maluku', 'Maluku Utara'],
  },
  {
    id: 'usr-sel-20',
    username: 'kopi_jayapura',
    email: 'jayapura@nusaexport.id',
    initialPassword: 'Jayapura#2026',
    name: 'Yohanes Kogoya',
    organization: 'Wamena & Papua Highland Co-op',
    city: 'Jayapura',
    region: 'Jayapura, Papua',
    businessAddress: 'Jl. Raya Sentani - Abepura Km 14 No. 17, Kota Jayapura, Papua 99351',
    storeHours: 'Senin - Sabtu, 08:30 - 17:00 WIT',
    storeFaqNotes: 'Kopi Arabika organik dataran tinggi Wamena, Arfak, Dogiyai & Robusta Papua. Siap kirim udara maupun laut dari Jayapura.',
    phone: '+62 812-6101-2020',
    bankName: 'BRI',
    bankAccountNo: '0340010020',
    bio: 'Koperasi kopi spesialti Lembah Baliem Wamena, Pegunungan Arfak, Dogiyai, Sorong Tambrauw, Merauke, dan Sentani Papua.',
    provinces: ['Papua', 'Papua Barat', 'Papua Barat Daya', 'Papua Tengah', 'Papua Pegunungan', 'Papua Selatan'],
  },
];

interface OriginSpec {
  code: string;
  province: string;
  region: string;
  sellerName: string;
  variety: CoffeeVariety;
  process: ProcessMethod;
  cupping: number;
  priceUsd: number;
  readyKg: number;
  minKg: number;
  moisture: number;
  lat: number;
  lng: number;
  notes: string;
  screen: string;
  featured?: boolean;
}

/** 50 Indonesian coffee listings covering ALL 38 provinces plus flagship specialty origins. */
const ORIGINS_50: OriginSpec[] = [
  // Aceh (2)
  { code: 'ACH-01', province: 'Aceh', region: 'Aceh Tengah, Gayo', sellerName: 'Koperasi Gayo Takengon', variety: 'Arabika', process: 'Wet-Hulled', cupping: 86.8, priceUsd: 8.6, readyKg: 1800, minKg: 25, moisture: 11.4, lat: 4.6291, lng: 96.8423, notes: 'Dark chocolate, herbal cedar, brown sugar', screen: 'Screen 17+', featured: true },
  { code: 'ACH-02', province: 'Aceh', region: 'Bener Meriah, Gayo', sellerName: 'Koperasi Gayo Takengon', variety: 'Arabika', process: 'Natural', cupping: 87.2, priceUsd: 9.4, readyKg: 950, minKg: 20, moisture: 11.2, lat: 4.7402, lng: 96.8614, notes: 'Ripe plum, berry jam, sweet spice', screen: 'Screen 18' },
  // Sumatera Utara (2)
  { code: 'SMU-03', province: 'Sumatera Utara', region: 'Mandailing Natal', sellerName: 'Mandailing & Toba Highland Mill', variety: 'Arabika', process: 'Wet-Hulled', cupping: 86.1, priceUsd: 8.8, readyKg: 1500, minKg: 25, moisture: 11.5, lat: 0.8542, lng: 99.5612, notes: 'Full body, nutmeg, cocoa nibs', screen: 'Screen 17+', featured: true },
  { code: 'SMU-04', province: 'Sumatera Utara', region: 'Lintong, Humbang Hasundutan', sellerName: 'Mandailing & Toba Highland Mill', variety: 'Arabika', process: 'Honey', cupping: 85.9, priceUsd: 8.5, readyKg: 1100, minKg: 20, moisture: 11.6, lat: 2.2901, lng: 98.8754, notes: 'Orange peel, caramel, herbal finish', screen: 'Screen 16+' },
  // Sumatera Barat (2)
  { code: 'SMB-05', province: 'Sumatera Barat', region: 'Solok Radjo, Lembah Gumanti', sellerName: 'Koperasi Solok Minang Roasters', variety: 'Arabika', process: 'Washed', cupping: 86.4, priceUsd: 8.9, readyKg: 1200, minKg: 25, moisture: 11.3, lat: -1.0721, lng: 100.7798, notes: 'Bergamot, brown honey, clean acidity', screen: 'Screen 17' },
  { code: 'SMB-06', province: 'Sumatera Barat', region: 'Agam, Bukittinggi', sellerName: 'Koperasi Solok Minang Roasters', variety: 'Robusta', process: 'Natural', cupping: 81.9, priceUsd: 4.35, readyKg: 2000, minKg: 50, moisture: 12.0, lat: -0.3051, lng: 100.3692, notes: 'Roasted almond, dark cocoa, bold body', screen: 'Screen 16' },
  // Riau (1)
  { code: 'RIA-07', province: 'Riau', region: 'Meranti, Liberika Gambut', sellerName: 'Riau Liberika Gambut Nusantara', variety: 'Liberika', process: 'Natural', cupping: 82.6, priceUsd: 6.4, readyKg: 800, minKg: 15, moisture: 11.8, lat: 1.0012, lng: 102.7124, notes: 'Jackfruit aroma, woody caramel, smooth', screen: 'Large Bean' },
  // Kepulauan Riau (1)
  { code: 'KPR-08', province: 'Kepulauan Riau', region: 'Bintan Agro Roasters', sellerName: 'Riau Liberika Gambut Nusantara', variety: 'Robusta', process: 'Honey', cupping: 81.2, priceUsd: 4.6, readyKg: 600, minKg: 15, moisture: 12.1, lat: 1.0842, lng: 104.5186, notes: 'Toasted hazelnut, molasses, low acidity', screen: 'Screen 15+' },
  // Jambi (2)
  { code: 'JMB-09', province: 'Jambi', region: 'Kerinci, Kayu Aro', sellerName: 'Koperasi Alam Kerinci Jambi', variety: 'Arabika', process: 'Honey', cupping: 87.0, priceUsd: 9.2, readyKg: 1350, minKg: 20, moisture: 11.3, lat: -1.7892, lng: 101.2981, notes: 'Apricot, red tea, lemon zest', screen: 'Screen 17+', featured: true },
  { code: 'JMB-10', province: 'Jambi', region: 'Tanjung Jabung Barat', sellerName: 'Koperasi Alam Kerinci Jambi', variety: 'Liberika', process: 'Wet-Hulled', cupping: 83.1, priceUsd: 6.8, readyKg: 900, minKg: 20, moisture: 11.7, lat: -0.8162, lng: 103.4614, notes: 'Ripe jackfruit, clove, sweet malt', screen: 'Large Bean' },
  // Sumatera Selatan (2)
  { code: 'SMS-11', province: 'Sumatera Selatan', region: 'Pagar Alam, Besemah', sellerName: 'Dempo & Semendo Coffee Mill', variety: 'Robusta', process: 'Natural', cupping: 82.8, priceUsd: 4.2, readyKg: 3000, minKg: 50, moisture: 12.0, lat: -4.0221, lng: 103.2512, notes: 'Dark cacao, roasted peanut, thick crema', screen: 'Screen 16+' },
  { code: 'SMS-12', province: 'Sumatera Selatan', region: 'Semendo, Muara Enim', sellerName: 'Dempo & Semendo Coffee Mill', variety: 'Arabika', process: 'Washed', cupping: 84.9, priceUsd: 7.9, readyKg: 850, minKg: 20, moisture: 11.6, lat: -4.1191, lng: 103.6581, notes: 'Sweet lime, palm sugar, toasted spice', screen: 'Screen 16+' },
  // Kepulauan Bangka Belitung (1)
  { code: 'BBL-13', province: 'Kepulauan Bangka Belitung', region: 'Belitung Timur', sellerName: 'Dempo & Semendo Coffee Mill', variety: 'Robusta', process: 'Natural', cupping: 80.9, priceUsd: 4.5, readyKg: 700, minKg: 20, moisture: 12.2, lat: -2.8852, lng: 108.2731, notes: 'Smoky chocolate, warm spice, sturdy', screen: 'Screen 15+' },
  // Bengkulu (1)
  { code: 'BKL-14', province: 'Bengkulu', region: 'Kepahiang, Rejang Lebong', sellerName: 'Dempo & Semendo Coffee Mill', variety: 'Robusta', process: 'Honey', cupping: 82.4, priceUsd: 4.3, readyKg: 2400, minKg: 40, moisture: 11.9, lat: -3.6021, lng: 102.5671, notes: 'Caramelized fig, cocoa powder, balanced', screen: 'Screen 16+' },
  // Lampung (2)
  { code: 'LMP-15', province: 'Lampung', region: 'Lampung Barat, Liwa', sellerName: 'Lampung Fine Mill Liwa', variety: 'Robusta', process: 'Natural', cupping: 82.5, priceUsd: 4.15, readyKg: 3500, minKg: 50, moisture: 12.0, lat: -5.0321, lng: 104.0619, notes: 'Dark chocolate, molasses, sweet nutty', screen: 'Screen 16+', featured: true },
  { code: 'LMP-16', province: 'Lampung', region: 'Tanggamus, Ulubelu', sellerName: 'Lampung Fine Mill Liwa', variety: 'Arabika', process: 'Washed', cupping: 84.3, priceUsd: 7.75, readyKg: 650, minKg: 15, moisture: 11.5, lat: -5.3182, lng: 104.5812, notes: 'Soft citrus, cane sugar, floral hint', screen: 'Screen 16' },
  // Banten (1)
  { code: 'BTN-17', province: 'Banten', region: 'Lebak, Gunung Luhur', sellerName: 'Batavia Nusantara Export Hub', variety: 'Robusta', process: 'Natural', cupping: 81.4, priceUsd: 4.4, readyKg: 1100, minKg: 20, moisture: 12.0, lat: -6.7121, lng: 106.2834, notes: 'Palm sugar, roasted walnut, clean finish', screen: 'Screen 15+' },
  // DKI Jakarta (1)
  { code: 'JKT-18', province: 'DKI Jakarta', region: 'Jakarta Selatan, Roastery Hub', sellerName: 'Batavia Nusantara Export Hub', variety: 'Arabika', process: 'Washed', cupping: 85.4, priceUsd: 9.1, readyKg: 1000, minKg: 15, moisture: 11.2, lat: -6.2615, lng: 106.8106, notes: 'House blend Priangan & Gayo, silky cocoa', screen: 'Screen 17' },
  // Jawa Barat (2)
  { code: 'JBR-19', province: 'Jawa Barat', region: 'Ciwidey, Bandung', sellerName: 'Priangan & Puntang Highland Mill', variety: 'Arabika', process: 'Natural', cupping: 86.2, priceUsd: 8.7, readyKg: 1400, minKg: 20, moisture: 11.4, lat: -7.1412, lng: 107.4601, notes: 'Strawberry jam, milk chocolate, floral', screen: 'Screen 17+', featured: true },
  { code: 'JBR-20', province: 'Jawa Barat', region: 'Puntang, Gunung Malabar', sellerName: 'Priangan & Puntang Highland Mill', variety: 'Arabika', process: 'Honey', cupping: 87.4, priceUsd: 10.2, readyKg: 650, minKg: 15, moisture: 11.2, lat: -7.1191, lng: 107.6191, notes: 'Jasmine, yellow peach, honey syrup', screen: 'Screen 18' },
  // Papua Selatan (1)
  { code: 'PPS-21', province: 'Papua Selatan', region: 'Merauke, Boven Digoel', sellerName: 'Wamena & Papua Highland Co-op', variety: 'Robusta', process: 'Natural', cupping: 81.9, priceUsd: 5.15, readyKg: 800, minKg: 20, moisture: 11.8, lat: -8.4932, lng: 140.4018, notes: 'Sweet cocoa, warm spice, earthy richness', screen: 'Screen 16' },
  // Jawa Tengah (2)
  { code: 'JTG-22', province: 'Jawa Tengah', region: 'Temanggung, Sindoro', sellerName: 'Sindoro Sumbing Coffee Co.', variety: 'Arabika', process: 'Washed', cupping: 85.5, priceUsd: 8.2, readyKg: 1300, minKg: 25, moisture: 11.4, lat: -7.3021, lng: 110.1721, notes: 'Tobacco leaf hint, dark caramel, crisp', screen: 'Screen 17' },
  { code: 'JTG-23', province: 'Jawa Tengah', region: 'Temanggung, Robusta Posong', sellerName: 'Sindoro Sumbing Coffee Co.', variety: 'Robusta', process: 'Honey', cupping: 83.2, priceUsd: 4.75, readyKg: 2200, minKg: 40, moisture: 11.8, lat: -7.3112, lng: 110.0231, notes: 'Sweet butterscotch, cocoa, low bitter', screen: 'Screen 16+' },
  // DI Yogyakarta (1)
  { code: 'DIY-24', province: 'DI Yogyakarta', region: 'Sleman, Lereng Merapi', sellerName: 'Kopi Lereng Merapi Jogja', variety: 'Arabika', process: 'Natural', cupping: 84.8, priceUsd: 8.0, readyKg: 750, minKg: 15, moisture: 11.6, lat: -7.6079, lng: 110.4312, notes: 'Cinnamon spice, cocoa nibs, sweet finish', screen: 'Screen 16+' },
  // Jawa Timur (2)
  { code: 'JTM-25', province: 'Jawa Timur', region: 'Bondowoso, Ijen Raung', sellerName: 'Java Ijen & Dampit Mill', variety: 'Arabika', process: 'Washed', cupping: 86.1, priceUsd: 8.65, readyKg: 1900, minKg: 25, moisture: 11.4, lat: -7.9135, lng: 113.8214, notes: 'Lemongrass, almond, balanced citrus', screen: 'Screen 17+', featured: true },
  { code: 'JTM-26', province: 'Jawa Timur', region: 'Malang, Dampit', sellerName: 'Java Ijen & Dampit Mill', variety: 'Robusta', process: 'Natural', cupping: 81.8, priceUsd: 4.1, readyKg: 3200, minKg: 50, moisture: 12.1, lat: -8.2102, lng: 112.7521, notes: 'Bold chocolate, roasted grain, creamy', screen: 'Screen 16' },
  // Bali (2)
  { code: 'BAL-27', province: 'Bali', region: 'Bangli, Kintamani', sellerName: 'Subak Abian Kintamani Bali', variety: 'Arabika', process: 'Washed', cupping: 86.5, priceUsd: 9.0, readyKg: 1400, minKg: 20, moisture: 11.3, lat: -8.2415, lng: 115.3608, notes: 'Sweet orange, mandarin, bright clean cup', screen: 'Screen 17+', featured: true },
  { code: 'BAL-28', province: 'Bali', region: 'Tabanan, Pupuan', sellerName: 'Subak Abian Kintamani Bali', variety: 'Robusta', process: 'Honey', cupping: 82.9, priceUsd: 4.65, readyKg: 1600, minKg: 30, moisture: 11.8, lat: -8.3521, lng: 115.0211, notes: 'Sweet chocolate, palm caramel, silky', screen: 'Screen 16+' },
  // Nusa Tenggara Barat (1)
  { code: 'NTB-29', province: 'Nusa Tenggara Barat', region: 'Sembalun, Lombok Timur', sellerName: 'Rinjani Sembalun Coffee Lombok', variety: 'Arabika', process: 'Natural', cupping: 85.3, priceUsd: 8.5, readyKg: 900, minKg: 20, moisture: 11.5, lat: -8.3612, lng: 116.5312, notes: 'Ripe mango, wild honey, volcanic mineral', screen: 'Screen 16+' },
  // Nusa Tenggara Timur (2)
  { code: 'NTT-30', province: 'Nusa Tenggara Timur', region: 'Ngada, Bajawa Flores', sellerName: 'Koperasi Flores Bajawa & Colol', variety: 'Arabika', process: 'Washed', cupping: 86.6, priceUsd: 8.95, readyKg: 1500, minKg: 25, moisture: 11.3, lat: -8.7912, lng: 120.9712, notes: 'Milk chocolate, vanilla, sweet citrus', screen: 'Screen 17+', featured: true },
  { code: 'NTT-31', province: 'Nusa Tenggara Timur', region: 'Manggarai Timur, Colol', sellerName: 'Koperasi Flores Bajawa & Colol', variety: 'Arabika', process: 'Honey', cupping: 85.8, priceUsd: 8.6, readyKg: 900, minKg: 20, moisture: 11.5, lat: -8.6102, lng: 120.6104, notes: 'Caramelized peach, brown spice, round', screen: 'Screen 17' },
  // Kalimantan Barat (1)
  { code: 'KLB-32', province: 'Kalimantan Barat', region: 'Kayong Utara, Liberika', sellerName: 'Borneo Liberika Kayong Mill', variety: 'Liberika', process: 'Natural', cupping: 82.1, priceUsd: 6.2, readyKg: 700, minKg: 15, moisture: 11.9, lat: -1.1602, lng: 110.0912, notes: 'Ripe tropical fruit, roasted cashew', screen: 'Large Bean' },
  // Kalimantan Tengah (1)
  { code: 'KLT-33', province: 'Kalimantan Tengah', region: 'Kotawaringin Timur', sellerName: 'Borneo Liberika Kayong Mill', variety: 'Liberika', process: 'Honey', cupping: 81.8, priceUsd: 6.0, readyKg: 600, minKg: 15, moisture: 12.0, lat: -2.5312, lng: 112.9521, notes: 'Sweet woody note, brown sugar, smooth', screen: 'Large Bean' },
  // Kalimantan Selatan (1)
  { code: 'KLS-34', province: 'Kalimantan Selatan', region: 'Banjar, Aranio', sellerName: 'Borneo Liberika Kayong Mill', variety: 'Robusta', process: 'Natural', cupping: 81.3, priceUsd: 4.5, readyKg: 850, minKg: 20, moisture: 12.0, lat: -3.4812, lng: 115.0512, notes: 'Toffee, dark cocoa, earthy warmth', screen: 'Screen 15+' },
  // Kalimantan Timur (1)
  { code: 'KLM-35', province: 'Kalimantan Timur', region: 'Berau, Kampung Pegat', sellerName: 'Mahakam & Krayan Coffee Export', variety: 'Robusta', process: 'Natural', cupping: 81.5, priceUsd: 4.7, readyKg: 750, minKg: 20, moisture: 11.9, lat: 2.1502, lng: 117.4912, notes: 'Roasted cacao, warm spice, nutty', screen: 'Screen 16' },
  // Kalimantan Utara (1)
  { code: 'KLU-36', province: 'Kalimantan Utara', region: 'Krayan, Nunukan', sellerName: 'Mahakam & Krayan Coffee Export', variety: 'Arabika', process: 'Washed', cupping: 84.9, priceUsd: 9.0, readyKg: 500, minKg: 15, moisture: 11.6, lat: 3.9121, lng: 115.7921, notes: 'Wildflower honey, gentle citrus, crisp', screen: 'Screen 16+' },
  // Sulawesi Utara (1)
  { code: 'SLU-37', province: 'Sulawesi Utara', region: 'Minahasa, Kotamobagu', sellerName: 'Minahasa & Pinogu Origin Mill', variety: 'Arabika', process: 'Washed', cupping: 84.6, priceUsd: 8.3, readyKg: 800, minKg: 20, moisture: 11.5, lat: 0.7281, lng: 124.3102, notes: 'Cocoa, roasted pecan, clean sweetness', screen: 'Screen 16+' },
  // Gorontalo (1)
  { code: 'GOR-38', province: 'Gorontalo', region: 'Pinogu, Bone Bolango', sellerName: 'Minahasa & Pinogu Origin Mill', variety: 'Robusta', process: 'Natural', cupping: 83.0, priceUsd: 5.1, readyKg: 950, minKg: 20, moisture: 11.8, lat: 0.5612, lng: 123.4312, notes: 'Dark berry, sweet cocoa, velvety body', screen: 'Screen 16+' },
  // Sulawesi Tengah (1)
  { code: 'SLT-39', province: 'Sulawesi Tengah', region: 'Poso, Napu Valley', sellerName: 'Minahasa & Pinogu Origin Mill', variety: 'Arabika', process: 'Honey', cupping: 85.4, priceUsd: 8.6, readyKg: 850, minKg: 20, moisture: 11.4, lat: -1.4302, lng: 120.3212, notes: 'Red apple, cane sugar, floral aroma', screen: 'Screen 17' },
  // Sulawesi Barat (1)
  { code: 'SLB-40', province: 'Sulawesi Barat', region: 'Mamasa, Polewali', sellerName: 'Toraja & Kalosi Origin Mill', variety: 'Arabika', process: 'Washed', cupping: 85.6, priceUsd: 8.75, readyKg: 900, minKg: 20, moisture: 11.4, lat: -2.9312, lng: 119.3812, notes: 'Caramel, sweet orange, creamy texture', screen: 'Screen 17' },
  // Sulawesi Selatan (2)
  { code: 'SLS-41', province: 'Sulawesi Selatan', region: 'Tana Toraja, Sesean', sellerName: 'Toraja & Kalosi Origin Mill', variety: 'Arabika', process: 'Washed', cupping: 86.3, priceUsd: 8.9, readyKg: 1400, minKg: 20, moisture: 11.5, lat: -3.0953, lng: 119.8654, notes: 'Cinnamon, dark cocoa, bright grapefruit', screen: 'Screen 17+', featured: true },
  { code: 'SLS-42', province: 'Sulawesi Selatan', region: 'Enrekang, Kalosi', sellerName: 'Toraja & Kalosi Origin Mill', variety: 'Arabika', process: 'Honey', cupping: 85.9, priceUsd: 8.7, readyKg: 1150, minKg: 20, moisture: 11.4, lat: -3.4102, lng: 119.8112, notes: 'Toffee, brown butter, crisp finish', screen: 'Screen 17' },
  // Papua Barat Daya (1)
  { code: 'PBD-43', province: 'Papua Barat Daya', region: 'Sorong, Tambrauw Highland', sellerName: 'Wamena & Papua Highland Co-op', variety: 'Arabika', process: 'Natural', cupping: 86.0, priceUsd: 9.6, readyKg: 600, minKg: 15, moisture: 11.4, lat: -0.8762, lng: 131.2558, notes: 'Wild berry, honeydew, silky cocoa finish', screen: 'Screen 17' },
  // Sulawesi Tenggara (1)
  { code: 'SLG-44', province: 'Sulawesi Tenggara', region: 'Kolaka Utara, Lasusua', sellerName: 'Toraja & Kalosi Origin Mill', variety: 'Robusta', process: 'Natural', cupping: 81.6, priceUsd: 4.45, readyKg: 1200, minKg: 30, moisture: 11.9, lat: -3.5121, lng: 120.9012, notes: 'Roasted peanut, cocoa nibs, smooth', screen: 'Screen 16' },
  // Maluku (1)
  { code: 'MLK-45', province: 'Maluku', region: 'Seram Bagian Barat', sellerName: 'Toraja & Kalosi Origin Mill', variety: 'Robusta', process: 'Honey', cupping: 82.0, priceUsd: 4.9, readyKg: 650, minKg: 15, moisture: 11.9, lat: -3.0712, lng: 128.3102, notes: 'Subtle clove, cocoa, sweet molasses', screen: 'Screen 16' },
  // Maluku Utara (1)
  { code: 'MLU-46', province: 'Maluku Utara', region: 'Halmahera Barat', sellerName: 'Toraja & Kalosi Origin Mill', variety: 'Robusta', process: 'Natural', cupping: 81.7, priceUsd: 4.95, readyKg: 600, minKg: 15, moisture: 11.9, lat: 1.0712, lng: 127.4912, notes: 'Warm spice, dark chocolate, bold aroma', screen: 'Screen 15+' },
  // Papua & Papua Baru (4)
  { code: 'PPB-47', province: 'Papua Barat', region: 'Pegunungan Arfak', sellerName: 'Wamena & Papua Highland Co-op', variety: 'Arabika', process: 'Washed', cupping: 86.2, priceUsd: 9.8, readyKg: 650, minKg: 15, moisture: 11.4, lat: -1.1612, lng: 133.8912, notes: 'Tropical citrus, honey, silky sweet', screen: 'Screen 17' },
  { code: 'PPT-48', province: 'Papua Tengah', region: 'Dogiyai, Moanemani', sellerName: 'Wamena & Papua Highland Co-op', variety: 'Arabika', process: 'Honey', cupping: 86.5, priceUsd: 9.9, readyKg: 550, minKg: 15, moisture: 11.3, lat: -4.0212, lng: 136.0412, notes: 'Vanilla bean, stone fruit, clean finish', screen: 'Screen 17+' },
  { code: 'PPP-49', province: 'Papua Pegunungan', region: 'Jayawijaya, Baliem Wamena', sellerName: 'Wamena & Papua Highland Co-op', variety: 'Arabika', process: 'Washed', cupping: 87.3, priceUsd: 10.4, readyKg: 900, minKg: 15, moisture: 11.2, lat: -4.0981, lng: 138.9432, notes: 'Floral jasmine, ripe pear, dark cocoa', screen: 'Screen 18', featured: true },
  { code: 'PPA-50', province: 'Papua', region: 'Jayapura, Sentani & Genyem', sellerName: 'Wamena & Papua Highland Co-op', variety: 'Robusta', process: 'Natural', cupping: 82.0, priceUsd: 5.2, readyKg: 700, minKg: 20, moisture: 11.8, lat: -2.5916, lng: 140.5112, notes: 'Sweet cacao, roasted hazelnut, clean', screen: 'Screen 16' },
];

export function buildNationalCatalog(daysAgo: (d: number) => string, fallbackSupplierIds?: string[]) {
  const provinceToSeller = new Map<string, RegionalSellerSpec>();
  for (const s of REGIONAL_SELLERS_20) {
    for (const p of s.provinces) {
      provinceToSeller.set(p.toLowerCase(), s);
    }
  }

  const harvestLots: HarvestLot[] = [];
  const processedBatches: ProcessedBatch[] = [];

  ORIGINS_50.forEach((spec, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const matchedSeller = provinceToSeller.get(spec.province.toLowerCase());
    const supplierId =
      matchedSeller?.id ||
      (fallbackSupplierIds && fallbackSupplierIds.length > 0
        ? fallbackSupplierIds[idx % fallbackSupplierIds.length]
        : REGIONAL_SELLERS_20[idx % REGIONAL_SELLERS_20.length].id);
    const storeName = matchedSeller?.organization || spec.sellerName;
    const lotId = `hl-nat-${num}`;
    const batchId = `pb-${num}`;
    const imgUrl = REAL_COFFEE_IMAGES[idx % REAL_COFFEE_IMAGES.length];
    const farmGate =
      spec.variety === 'Arabika'
        ? 96000 + (idx % 5) * 3500
        : spec.variety === 'Liberika'
        ? 68000 + (idx % 4) * 3000
        : 47000 + (idx % 5) * 2000;

    harvestLots.push({
      id: lotId,
      code: `LOT-${spec.code}`,
      farmerId: supplierId,
      farmerName: matchedSeller?.name || storeName,
      cooperative: `${storeName} (${spec.province})`,
      region: spec.region,
      variety: spec.variety,
      weightKg: spec.readyKg + 300,
      moisturePct: spec.moisture,
      farmGateIdrPerKg: farmGate,
      latitude: spec.lat,
      longitude: spec.lng,
      eudrVerified: true,
      status: 'BATCHED',
      harvestedAt: daysAgo(4 + (idx % 18)),
    });

    processedBatches.push({
      id: batchId,
      code: `BTC-${spec.code}`,
      supplierId,
      processorName: storeName,
      province: spec.province,
      region: `${spec.region}, ${spec.province}`,
      variety: spec.variety,
      processMethod: spec.process,
      readyKg: spec.readyKg,
      availableKg: spec.readyKg,
      minOrderKg: spec.minKg,
      moisturePct: spec.moisture,
      cuppingScore: spec.cupping,
      unitPriceUsd: spec.priceUsd,
      samplePriceUsd: Math.max(11, Math.round(spec.priceUsd * 2.1)),
      tastingNotes: spec.notes,
      screenSize: spec.screen,
      defectGrade: spec.variety === 'Arabika' ? 'Grade 1 Specialty' : 'Fine Grade 1',
      certificateName: `SCA-ID-${spec.code}.pdf`,
      wholesaleTiers: [
        { minKg: Math.max(spec.minKg * 2, 100), discountPct: 6 },
        { minKg: Math.max(spec.minKg * 4, 500), discountPct: 12 },
      ],
      featured: Boolean(spec.featured),
      verifiedListing: true,
      imageUrl: imgUrl,
      status: 'READY',
      links: [{ harvestLotId: lotId, farmerId: supplierId, allocatedKg: spec.readyKg }],
      createdAt: daysAgo(1 + (idx % 14)),
    });
  });

  return { harvestLots, processedBatches };
}

export function getNationalCatalogSummary(users: UserAccount[]) {
  const sellerIds = users.filter((u) => u.role === 'supplier' || u.role === 'farmer').map((u) => u.id);
  return sellerIds.length > 0 ? sellerIds : [REGIONAL_SELLERS_20[0].id];
}
