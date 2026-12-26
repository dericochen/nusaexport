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
  { code: 'ACH-02', province: 'Aceh', region: 'Bener Meriah, Gayo', sellerName: 'Koperasi Bener Meriah Origin', variety: 'Arabika', process: 'Natural', cupping: 87.2, priceUsd: 9.4, readyKg: 950, minKg: 20, moisture: 11.2, lat: 4.7402, lng: 96.8614, notes: 'Ripe plum, berry jam, sweet spice', screen: 'Screen 18' },
  // Sumatera Utara (2)
  { code: 'SMU-03', province: 'Sumatera Utara', region: 'Mandailing Natal', sellerName: 'Mandailing Highland Mill', variety: 'Arabika', process: 'Wet-Hulled', cupping: 86.1, priceUsd: 8.8, readyKg: 1500, minKg: 25, moisture: 11.5, lat: 0.8542, lng: 99.5612, notes: 'Full body, nutmeg, cocoa nibs', screen: 'Screen 17+', featured: true },
  { code: 'SMU-04', province: 'Sumatera Utara', region: 'Lintong, Humbang Hasundutan', sellerName: 'Danau Toba Coffee Co.', variety: 'Arabika', process: 'Honey', cupping: 85.9, priceUsd: 8.5, readyKg: 1100, minKg: 20, moisture: 11.6, lat: 2.2901, lng: 98.8754, notes: 'Orange peel, caramel, herbal finish', screen: 'Screen 16+' },
  // Sumatera Barat (2)
  { code: 'SMB-05', province: 'Sumatera Barat', region: 'Solok Radjo, Lembah Gumanti', sellerName: 'Koperasi Solok Minang', variety: 'Arabika', process: 'Washed', cupping: 86.4, priceUsd: 8.9, readyKg: 1200, minKg: 25, moisture: 11.3, lat: -1.0721, lng: 100.7798, notes: 'Bergamot, brown honey, clean acidity', screen: 'Screen 17' },
  { code: 'SMB-06', province: 'Sumatera Barat', region: 'Agam, Bukittinggi', sellerName: 'Tani Merapi Agam', variety: 'Robusta', process: 'Natural', cupping: 81.9, priceUsd: 4.35, readyKg: 2000, minKg: 50, moisture: 12.0, lat: -0.3051, lng: 100.3692, notes: 'Roasted almond, dark cocoa, bold body', screen: 'Screen 16' },
  // Riau (1)
  { code: 'RIA-07', province: 'Riau', region: 'Meranti, Liberika Gambut', sellerName: 'Koperasi Liberika Meranti', variety: 'Liberika', process: 'Natural', cupping: 82.6, priceUsd: 6.4, readyKg: 800, minKg: 15, moisture: 11.8, lat: 1.0012, lng: 102.7124, notes: 'Jackfruit aroma, woody caramel, smooth', screen: 'Large Bean' },
  // Kepulauan Riau (1)
  { code: 'KPR-08', province: 'Kepulauan Riau', region: 'Bintan Agro Roasters', sellerName: 'Bintan Kopi Nusantara', variety: 'Robusta', process: 'Honey', cupping: 81.2, priceUsd: 4.6, readyKg: 600, minKg: 15, moisture: 12.1, lat: 1.0842, lng: 104.5186, notes: 'Toasted hazelnut, molasses, low acidity', screen: 'Screen 15+' },
  // Jambi (2)
  { code: 'JMB-09', province: 'Jambi', region: 'Kerinci, Kayu Aro', sellerName: 'Koperasi Alam Kerinci', variety: 'Arabika', process: 'Honey', cupping: 87.0, priceUsd: 9.2, readyKg: 1350, minKg: 20, moisture: 11.3, lat: -1.7892, lng: 101.2981, notes: 'Apricot, red tea, lemon zest', screen: 'Screen 17+', featured: true },
  { code: 'JMB-10', province: 'Jambi', region: 'Tanjung Jabung Barat', sellerName: 'Tungkal Liberika Mill', variety: 'Liberika', process: 'Wet-Hulled', cupping: 83.1, priceUsd: 6.8, readyKg: 900, minKg: 20, moisture: 11.7, lat: -0.8162, lng: 103.4614, notes: 'Ripe jackfruit, clove, sweet malt', screen: 'Large Bean' },
  // Sumatera Selatan (2)
  { code: 'SMS-11', province: 'Sumatera Selatan', region: 'Pagar Alam, Besemah', sellerName: 'Tani Dempo Pagar Alam', variety: 'Robusta', process: 'Natural', cupping: 82.8, priceUsd: 4.2, readyKg: 3000, minKg: 50, moisture: 12.0, lat: -4.0221, lng: 103.2512, notes: 'Dark cacao, roasted peanut, thick crema', screen: 'Screen 16+' },
  { code: 'SMS-12', province: 'Sumatera Selatan', region: 'Semendo, Muara Enim', sellerName: 'Semendo Fine Kopi', variety: 'Arabika', process: 'Washed', cupping: 84.9, priceUsd: 7.9, readyKg: 850, minKg: 20, moisture: 11.6, lat: -4.1191, lng: 103.6581, notes: 'Sweet lime, palm sugar, toasted spice', screen: 'Screen 16+' },
  // Kepulauan Bangka Belitung (1)
  { code: 'BBL-13', province: 'Kepulauan Bangka Belitung', region: 'Belitung Timur', sellerName: 'Kopi Manggar Heritage', variety: 'Robusta', process: 'Natural', cupping: 80.9, priceUsd: 4.5, readyKg: 700, minKg: 20, moisture: 12.2, lat: -2.8852, lng: 108.2731, notes: 'Smoky chocolate, warm spice, sturdy', screen: 'Screen 15+' },
  // Bengkulu (1)
  { code: 'BKL-14', province: 'Bengkulu', region: 'Kepahiang, Rejang Lebong', sellerName: 'Bukit Kaba Coffee', variety: 'Robusta', process: 'Honey', cupping: 82.4, priceUsd: 4.3, readyKg: 2400, minKg: 40, moisture: 11.9, lat: -3.6021, lng: 102.5671, notes: 'Caramelized fig, cocoa powder, balanced', screen: 'Screen 16+' },
  // Lampung (2)
  { code: 'LMP-15', province: 'Lampung', region: 'Lampung Barat, Liwa', sellerName: 'Lampung Fine Mill', variety: 'Robusta', process: 'Natural', cupping: 82.5, priceUsd: 4.15, readyKg: 3500, minKg: 50, moisture: 12.0, lat: -5.0321, lng: 104.0619, notes: 'Dark chocolate, molasses, sweet nutty', screen: 'Screen 16+', featured: true },
  { code: 'LMP-16', province: 'Lampung', region: 'Tanggamus, Ulubelu', sellerName: 'Ulubelu Highland Co.', variety: 'Arabika', process: 'Washed', cupping: 84.3, priceUsd: 7.75, readyKg: 650, minKg: 15, moisture: 11.5, lat: -5.3182, lng: 104.5812, notes: 'Soft citrus, cane sugar, floral hint', screen: 'Screen 16' },
  // Banten (1)
  { code: 'BTN-17', province: 'Banten', region: 'Lebak, Gunung Luhur', sellerName: 'Kopi Baduy & Lebak', variety: 'Robusta', process: 'Natural', cupping: 81.4, priceUsd: 4.4, readyKg: 1100, minKg: 20, moisture: 12.0, lat: -6.7121, lng: 106.2834, notes: 'Palm sugar, roasted walnut, clean finish', screen: 'Screen 15+' },
  // DKI Jakarta (1)
  { code: 'JKT-18', province: 'DKI Jakarta', region: 'Jakarta Selatan, Roastery Hub', sellerName: 'Batavia Nusantara Export', variety: 'Arabika', process: 'Washed', cupping: 85.4, priceUsd: 9.1, readyKg: 1000, minKg: 15, moisture: 11.2, lat: -6.2615, lng: 106.8106, notes: 'House blend Priangan & Gayo, silky cocoa', screen: 'Screen 17' },
  // Jawa Barat (3)
  { code: 'JBR-19', province: 'Jawa Barat', region: 'Ciwidey, Bandung', sellerName: 'Priangan Highland Mill', variety: 'Arabika', process: 'Natural', cupping: 86.2, priceUsd: 8.7, readyKg: 1400, minKg: 20, moisture: 11.4, lat: -7.1412, lng: 107.4601, notes: 'Strawberry jam, milk chocolate, floral', screen: 'Screen 17+', featured: true },
  { code: 'JBR-20', province: 'Jawa Barat', region: 'Puntang, Gunung Malabar', sellerName: 'Kopi Puntang Lestari', variety: 'Arabika', process: 'Honey', cupping: 87.4, priceUsd: 10.2, readyKg: 650, minKg: 15, moisture: 11.2, lat: -7.1191, lng: 107.6191, notes: 'Jasmine, yellow peach, honey syrup', screen: 'Screen 18' },
  { code: 'PPS-21', province: 'Papua Selatan', region: 'Merauke, Boven Digoel', sellerName: 'Kopi Tanah Anim Merauke', variety: 'Robusta', process: 'Natural', cupping: 81.9, priceUsd: 5.15, readyKg: 800, minKg: 20, moisture: 11.8, lat: -8.4932, lng: 140.4018, notes: 'Sweet cocoa, warm spice, earthy richness', screen: 'Screen 16' },
  // Jawa Tengah (2)
  { code: 'JTG-22', province: 'Jawa Tengah', region: 'Temanggung, Sindoro', sellerName: 'Sindoro Sumbing Mill', variety: 'Arabika', process: 'Washed', cupping: 85.5, priceUsd: 8.2, readyKg: 1300, minKg: 25, moisture: 11.4, lat: -7.3021, lng: 110.1721, notes: 'Tobacco leaf hint, dark caramel, crisp', screen: 'Screen 17' },
  { code: 'JTG-23', province: 'Jawa Tengah', region: 'Temanggung, Robusta Posong', sellerName: 'Posong Fine Robusta', variety: 'Robusta', process: 'Honey', cupping: 83.2, priceUsd: 4.75, readyKg: 2200, minKg: 40, moisture: 11.8, lat: -7.3112, lng: 110.0231, notes: 'Sweet butterscotch, cocoa, low bitter', screen: 'Screen 16+' },
  // DI Yogyakarta (1)
  { code: 'DIY-24', province: 'DI Yogyakarta', region: 'Sleman, Lereng Merapi', sellerName: 'Kopi Merapi Jogja', variety: 'Arabika', process: 'Natural', cupping: 84.8, priceUsd: 8.0, readyKg: 750, minKg: 15, moisture: 11.6, lat: -7.6079, lng: 110.4312, notes: 'Cinnamon spice, cocoa nibs, sweet finish', screen: 'Screen 16+' },
  // Jawa Timur (2)
  { code: 'JTM-25', province: 'Jawa Timur', region: 'Bondowoso, Ijen Raung', sellerName: 'Koperasi Java Ijen', variety: 'Arabika', process: 'Washed', cupping: 86.1, priceUsd: 8.65, readyKg: 1900, minKg: 25, moisture: 11.4, lat: -7.9135, lng: 113.8214, notes: 'Lemongrass, almond, balanced citrus', screen: 'Screen 17+', featured: true },
  { code: 'JTM-26', province: 'Jawa Timur', region: 'Malang, Dampit', sellerName: 'Dampit Robusta Jaya', variety: 'Robusta', process: 'Natural', cupping: 81.8, priceUsd: 4.1, readyKg: 3200, minKg: 50, moisture: 12.1, lat: -8.2102, lng: 112.7521, notes: 'Bold chocolate, roasted grain, creamy', screen: 'Screen 16' },
  // Bali (2)
  { code: 'BAL-27', province: 'Bali', region: 'Bangli, Kintamani', sellerName: 'Subak Abian Kintamani', variety: 'Arabika', process: 'Washed', cupping: 86.5, priceUsd: 9.0, readyKg: 1400, minKg: 20, moisture: 11.3, lat: -8.2415, lng: 115.3608, notes: 'Sweet orange, mandarin, bright clean cup', screen: 'Screen 17+', featured: true },
  { code: 'BAL-28', province: 'Bali', region: 'Tabanan, Pupuan', sellerName: 'Pupuan Robusta Mandiri', variety: 'Robusta', process: 'Honey', cupping: 82.9, priceUsd: 4.65, readyKg: 1600, minKg: 30, moisture: 11.8, lat: -8.3521, lng: 115.0211, notes: 'Sweet chocolate, palm caramel, silky', screen: 'Screen 16+' },
  // Nusa Tenggara Barat (1)
  { code: 'NTB-29', province: 'Nusa Tenggara Barat', region: 'Sembalun, Lombok Timur', sellerName: 'Rinjani Sembalun Kopi', variety: 'Arabika', process: 'Natural', cupping: 85.3, priceUsd: 8.5, readyKg: 900, minKg: 20, moisture: 11.5, lat: -8.3612, lng: 116.5312, notes: 'Ripe mango, wild honey, volcanic mineral', screen: 'Screen 16+' },
  // Nusa Tenggara Timur (2)
  { code: 'NTT-30', province: 'Nusa Tenggara Timur', region: 'Ngada, Bajawa Flores', sellerName: 'Koperasi Flores Bajawa', variety: 'Arabika', process: 'Washed', cupping: 86.6, priceUsd: 8.95, readyKg: 1500, minKg: 25, moisture: 11.3, lat: -8.7912, lng: 120.9712, notes: 'Milk chocolate, vanilla, sweet citrus', screen: 'Screen 17+', featured: true },
  { code: 'NTT-31', province: 'Nusa Tenggara Timur', region: 'Manggarai Timur, Colol', sellerName: 'Colol Highland Origin', variety: 'Arabika', process: 'Honey', cupping: 85.8, priceUsd: 8.6, readyKg: 900, minKg: 20, moisture: 11.5, lat: -8.6102, lng: 120.6104, notes: 'Caramelized peach, brown spice, round', screen: 'Screen 17' },
  // Kalimantan Barat (1)
  { code: 'KLB-32', province: 'Kalimantan Barat', region: 'Kayong Utara, Liberika', sellerName: 'Kopi Borneo Kayong', variety: 'Liberika', process: 'Natural', cupping: 82.1, priceUsd: 6.2, readyKg: 700, minKg: 15, moisture: 11.9, lat: -1.1602, lng: 110.0912, notes: 'Ripe tropical fruit, roasted cashew', screen: 'Large Bean' },
  // Kalimantan Tengah (1)
  { code: 'KLT-33', province: 'Kalimantan Tengah', region: 'Kotawaringin Timur', sellerName: 'Dayak Agro Kopi', variety: 'Liberika', process: 'Honey', cupping: 81.8, priceUsd: 6.0, readyKg: 600, minKg: 15, moisture: 12.0, lat: -2.5312, lng: 112.9521, notes: 'Sweet woody note, brown sugar, smooth', screen: 'Large Bean' },
  // Kalimantan Selatan (1)
  { code: 'KLS-34', province: 'Kalimantan Selatan', region: 'Banjar, Aranio', sellerName: 'Meratus Highland Coffee', variety: 'Robusta', process: 'Natural', cupping: 81.3, priceUsd: 4.5, readyKg: 850, minKg: 20, moisture: 12.0, lat: -3.4812, lng: 115.0512, notes: 'Toffee, dark cocoa, earthy warmth', screen: 'Screen 15+' },
  // Kalimantan Timur (1)
  { code: 'KLM-35', province: 'Kalimantan Timur', region: 'Berau, Kampung Pegat', sellerName: 'Mahakam Borneo Roasters', variety: 'Robusta', process: 'Natural', cupping: 81.5, priceUsd: 4.7, readyKg: 750, minKg: 20, moisture: 11.9, lat: 2.1502, lng: 117.4912, notes: 'Roasted cacao, warm spice, nutty', screen: 'Screen 16' },
  // Kalimantan Utara (1)
  { code: 'KLU-36', province: 'Kalimantan Utara', region: 'Krayan, Nunukan', sellerName: 'Koperasi Krayan Utara', variety: 'Arabika', process: 'Washed', cupping: 84.9, priceUsd: 9.0, readyKg: 500, minKg: 15, moisture: 11.6, lat: 3.9121, lng: 115.7921, notes: 'Wildflower honey, gentle citrus, crisp', screen: 'Screen 16+' },
  // Sulawesi Utara (1)
  { code: 'SLU-37', province: 'Sulawesi Utara', region: 'Minahasa, Kotamobagu', sellerName: 'Minahasa Coffee Mill', variety: 'Arabika', process: 'Washed', cupping: 84.6, priceUsd: 8.3, readyKg: 800, minKg: 20, moisture: 11.5, lat: 0.7281, lng: 124.3102, notes: 'Cocoa, roasted pecan, clean sweetness', screen: 'Screen 16+' },
  // Gorontalo (1)
  { code: 'GOR-38', province: 'Gorontalo', region: 'Pinogu, Bone Bolango', sellerName: 'Kopi Organik Pinogu', variety: 'Robusta', process: 'Natural', cupping: 83.0, priceUsd: 5.1, readyKg: 950, minKg: 20, moisture: 11.8, lat: 0.5612, lng: 123.4312, notes: 'Dark berry, sweet cocoa, velvety body', screen: 'Screen 16+' },
  // Sulawesi Tengah (1)
  { code: 'SLT-39', province: 'Sulawesi Tengah', region: 'Poso, Napu Valley', sellerName: 'Lore Lindu Coffee', variety: 'Arabika', process: 'Honey', cupping: 85.4, priceUsd: 8.6, readyKg: 850, minKg: 20, moisture: 11.4, lat: -1.4302, lng: 120.3212, notes: 'Red apple, cane sugar, floral aroma', screen: 'Screen 17' },
  // Sulawesi Barat (1)
  { code: 'SLB-40', province: 'Sulawesi Barat', region: 'Mamasa, Polewali', sellerName: 'Mamasa Origin Kopi', variety: 'Arabika', process: 'Washed', cupping: 85.6, priceUsd: 8.75, readyKg: 900, minKg: 20, moisture: 11.4, lat: -2.9312, lng: 119.3812, notes: 'Caramel, sweet orange, creamy texture', screen: 'Screen 17' },
  // Sulawesi Selatan (3)
  { code: 'SLS-41', province: 'Sulawesi Selatan', region: 'Tana Toraja, Sesean', sellerName: 'Toraja Origin Mill', variety: 'Arabika', process: 'Washed', cupping: 86.3, priceUsd: 8.9, readyKg: 1400, minKg: 20, moisture: 11.5, lat: -3.0953, lng: 119.8654, notes: 'Cinnamon, dark cocoa, bright grapefruit', screen: 'Screen 17+', featured: true },
  { code: 'SLS-42', province: 'Sulawesi Selatan', region: 'Enrekang, Kalosi', sellerName: 'Kalosi Highland Co.', variety: 'Arabika', process: 'Honey', cupping: 85.9, priceUsd: 8.7, readyKg: 1150, minKg: 20, moisture: 11.4, lat: -3.4102, lng: 119.8112, notes: 'Toffee, brown butter, crisp finish', screen: 'Screen 17' },
  { code: 'PBD-43', province: 'Papua Barat Daya', region: 'Sorong, Tambrauw Highland', sellerName: 'Koperasi Tambrauw Origin', variety: 'Arabika', process: 'Natural', cupping: 86.0, priceUsd: 9.6, readyKg: 600, minKg: 15, moisture: 11.4, lat: -0.8762, lng: 131.2558, notes: 'Wild berry, honeydew, silky cocoa finish', screen: 'Screen 17' },
  // Sulawesi Tenggara (1)
  { code: 'SLG-44', province: 'Sulawesi Tenggara', region: 'Kolaka Utara, Lasusua', sellerName: 'Sultra Kopi Nusantara', variety: 'Robusta', process: 'Natural', cupping: 81.6, priceUsd: 4.45, readyKg: 1200, minKg: 30, moisture: 11.9, lat: -3.5121, lng: 120.9012, notes: 'Roasted peanut, cocoa nibs, smooth', screen: 'Screen 16' },
  // Maluku (1)
  { code: 'MLK-45', province: 'Maluku', region: 'Seram Bagian Barat', sellerName: 'Kopi Rempah Seram', variety: 'Robusta', process: 'Honey', cupping: 82.0, priceUsd: 4.9, readyKg: 650, minKg: 15, moisture: 11.9, lat: -3.0712, lng: 128.3102, notes: 'Subtle clove, cocoa, sweet molasses', screen: 'Screen 16' },
  // Maluku Utara (1)
  { code: 'MLU-46', province: 'Maluku Utara', region: 'Halmahera Barat', sellerName: 'Ternate Rempah Kopi', variety: 'Robusta', process: 'Natural', cupping: 81.7, priceUsd: 4.95, readyKg: 600, minKg: 15, moisture: 11.9, lat: 1.0712, lng: 127.4912, notes: 'Warm spice, dark chocolate, bold aroma', screen: 'Screen 15+' },
  // Papua & Papua Baru (4)
  { code: 'PPB-47', province: 'Papua Barat', region: 'Pegunungan Arfak', sellerName: 'Kopi Arfak Lestari', variety: 'Arabika', process: 'Washed', cupping: 86.2, priceUsd: 9.8, readyKg: 650, minKg: 15, moisture: 11.4, lat: -1.1612, lng: 133.8912, notes: 'Tropical citrus, honey, silky sweet', screen: 'Screen 17' },
  { code: 'PPT-48', province: 'Papua Tengah', region: 'Dogiyai, Moanemani', sellerName: 'Koperasi Kamu Moanemani', variety: 'Arabika', process: 'Honey', cupping: 86.5, priceUsd: 9.9, readyKg: 550, minKg: 15, moisture: 11.3, lat: -4.0212, lng: 136.0412, notes: 'Vanilla bean, stone fruit, clean finish', screen: 'Screen 17+' },
  { code: 'PPP-49', province: 'Papua Pegunungan', region: 'Jayawijaya, Baliem Wamena', sellerName: 'Wamena Origin Cooperative', variety: 'Arabika', process: 'Washed', cupping: 87.3, priceUsd: 10.4, readyKg: 900, minKg: 15, moisture: 11.2, lat: -4.0981, lng: 138.9432, notes: 'Floral jasmine, ripe pear, dark cocoa', screen: 'Screen 18', featured: true },
  { code: 'PPA-50', province: 'Papua', region: 'Jayapura, Sentani & Genyem', sellerName: 'Cenderawasih Kopi Papua', variety: 'Robusta', process: 'Natural', cupping: 82.0, priceUsd: 5.2, readyKg: 700, minKg: 20, moisture: 11.8, lat: -2.5916, lng: 140.5112, notes: 'Sweet cacao, roasted hazelnut, clean', screen: 'Screen 16' },
];

export function buildNationalCatalog(daysAgo: (d: number) => string, fallbackSupplierIds: string[]) {
  const harvestLots: HarvestLot[] = [];
  const processedBatches: ProcessedBatch[] = [];

  ORIGINS_50.forEach((spec, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const supplierId = fallbackSupplierIds[idx % fallbackSupplierIds.length];
    const lotId = `hl-nat-${num}`;
    const batchId = `pb-${num}`;
    const imgUrl = REAL_COFFEE_IMAGES[idx % REAL_COFFEE_IMAGES.length];
    const farmGate =
      spec.variety === 'Arabika' ? 96000 + (idx % 5) * 3500 : spec.variety === 'Liberika' ? 68000 + (idx % 4) * 3000 : 47000 + (idx % 5) * 2000;

    harvestLots.push({
      id: lotId,
      code: `LOT-${spec.code}`,
      farmerId: supplierId,
      farmerName: spec.sellerName,
      cooperative: `${spec.sellerName} (${spec.province})`,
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
      processorName: spec.sellerName,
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

  // Also ensure remaining new Papua provinces can be searched cleanly via notes/regions note
  return { harvestLots, processedBatches };
}

export function getNationalCatalogSummary(users: UserAccount[]) {
  const sellerIds = users.filter((u) => u.role === 'supplier' || u.role === 'farmer').map((u) => u.id);
  return sellerIds.length > 0 ? sellerIds : ['usr-sup-1'];
}
