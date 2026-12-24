import { NextResponse } from 'next/server';
import { runShippingLogisticsAgent } from '@/lib/agent';
import { getDatabase } from '@/lib/store';
import type { DestinationCountry, Incoterms, ShippingPriority } from '@/lib/types';

const VALID_COUNTRIES: DestinationCountry[] = ['DE', 'JP', 'US', 'SG', 'AU', 'AE', 'ID'];
const VALID_PRIORITIES: ShippingPriority[] = ['BALANCED', 'FASTEST', 'CHEAPEST'];

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    items?: Array<{ batchId: string; qtyKg: number }>;
    destinationCountry?: DestinationCountry;
    incoterms?: Incoterms;
    priority?: ShippingPriority;
  };

  const items = Array.isArray(body.items) ? body.items : [];
  const destinationCountry = body.destinationCountry || 'DE';
  const incoterms: Incoterms = body.incoterms === 'FOB' ? 'FOB' : 'CIF';
  const priority: ShippingPriority = VALID_PRIORITIES.includes(body.priority as ShippingPriority)
    ? (body.priority as ShippingPriority)
    : 'BALANCED';

  if (items.length === 0) {
    return NextResponse.json({ error: 'Keranjang kosong' }, { status: 400 });
  }
  if (!VALID_COUNTRIES.includes(destinationCountry)) {
    return NextResponse.json({ error: 'Negara tujuan tidak valid' }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    const quote = await runShippingLogisticsAgent(db, items, destinationCountry, incoterms, priority);
    return NextResponse.json({ quote });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Agen logistik gagal menghitung tarif' },
      { status: 400 }
    );
  }
}
