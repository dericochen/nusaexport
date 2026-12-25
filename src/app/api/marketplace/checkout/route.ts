import { NextResponse } from 'next/server';
import { runMarketplaceCheckoutAgent } from '@/lib/agent';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';
import type {
  CartItemInput,
  DestinationCountry,
  Incoterms,
  ShippingAddress,
  ShippingPriority,
} from '@/lib/types';

const VALID_COUNTRIES: DestinationCountry[] = ['DE', 'JP', 'US', 'SG', 'AU', 'AE', 'ID'];
const VALID_PRIORITIES: ShippingPriority[] = ['BALANCED', 'FASTEST', 'CHEAPEST'];

export async function POST(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json(
      { error: 'Silakan masuk atau daftar akun untuk menyelesaikan checkout' },
      { status: 401 }
    );
  }

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as {
    items?: CartItemInput[];
    destinationCountry?: DestinationCountry;
    incoterms?: Incoterms;
    priority?: ShippingPriority;
    shippingAddress?: Partial<ShippingAddress>;
  };

  const items = Array.isArray(body.items) ? body.items : [];
  const destinationCountry = body.destinationCountry || 'SG';
  const incoterms: Incoterms = body.incoterms === 'FOB' ? 'FOB' : 'CIF';
  const priority: ShippingPriority = VALID_PRIORITIES.includes(body.priority as ShippingPriority)
    ? (body.priority as ShippingPriority)
    : 'BALANCED';

  const rawAddr = body.shippingAddress || {};
  const shippingAddress: ShippingAddress = {
    recipientName: String(rawAddr.recipientName || '').trim(),
    phone: String(rawAddr.phone || '').trim(),
    streetAddress: String(rawAddr.streetAddress || '').trim(),
    city: String(rawAddr.city || '').trim(),
    postalCode: String(rawAddr.postalCode || '').trim(),
  };

  if (items.length === 0) {
    return NextResponse.json({ error: 'Keranjang masih kosong' }, { status: 400 });
  }
  if (!VALID_COUNTRIES.includes(destinationCountry)) {
    return NextResponse.json({ error: 'Negara tujuan tidak valid' }, { status: 400 });
  }
  if (
    shippingAddress.recipientName.length < 2 ||
    shippingAddress.phone.length < 7 ||
    shippingAddress.streetAddress.length < 6 ||
    shippingAddress.city.length < 2 ||
    shippingAddress.postalCode.length < 3
  ) {
    return NextResponse.json(
      { error: 'Lengkapi alamat pengiriman: nama penerima, nomor telepon, alamat jalan, kota, dan kode pos.' },
      { status: 400 }
    );
  }

  try {
    const result = await runMarketplaceCheckoutAgent(
      db,
      user,
      items,
      destinationCountry,
      incoterms,
      priority,
      shippingAddress
    );
    await saveDatabase(db);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Checkout gagal diproses' },
      { status: 400 }
    );
  }
}
