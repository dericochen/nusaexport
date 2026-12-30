import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { resetAndReseedDatabase } from '@/lib/store';
import { checkRateLimit } from '@/lib/validation';

/**
 * Strictly Admin-only database reset & clean re-seed endpoint.
 * Requires active admin session AND explicit confirmation phrase.
 */
export async function POST(req: Request) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  }
  if (auth.user.role !== 'admin') {
    return NextResponse.json({ error: 'Hanya Admin yang dapat melakukan reset database.' }, { status: 403 });
  }

  const rl = checkRateLimit('admin_reset', auth.user.id, 3, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Terlalu banyak percobaan reset. Tunggu 1 menit.' }, { status: 429 });
  }

  const body = (await req.json().catch(() => ({}))) as { confirm?: string };
  if (body.confirm !== 'RESET_ALL_TO_20_SELLERS') {
    return NextResponse.json(
      { error: 'Konfirmasi tidak valid. Kirim {"confirm":"RESET_ALL_TO_20_SELLERS"}.' },
      { status: 400 }
    );
  }

  try {
    const summary = await resetAndReseedDatabase();
    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal mereset database.' },
      { status: 500 }
    );
  }
}
