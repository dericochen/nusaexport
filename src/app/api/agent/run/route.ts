import { NextResponse } from 'next/server';
import {
  isCoffeeExportDomainGoal,
  runProcurementAgent,
  validateBuyerGoalDestination,
} from '@/lib/agent';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';
import { checkRateLimit, validateFullShippingAddress } from '@/lib/validation';

export async function POST(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan login sebagai Pembeli atau Pengekspor' }, { status: 401 });

  const rl = checkRateLimit('agent_run', userId, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak permintaan agen. Tunggu beberapa detik sebelum mencoba lagi.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const db = await getDatabase();
  const exporter = db.users.find((u) => u.id === userId);
  if (!exporter || (exporter.role !== 'exporter' && exporter.role !== 'buyer')) {
    return NextResponse.json(
      { error: 'Hanya akun Buyer atau Pengekspor yang dapat menjalankan agen pengadaan' },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    goal?: string;
    selectedSupplierIds?: string[];
  };
  const goal = String(body.goal || '').trim();
  const selectedSupplierIds = Array.isArray(body.selectedSupplierIds)
    ? body.selectedSupplierIds.map(String)
    : [];

  if (goal.length < 8) {
    return NextResponse.json(
      { error: 'Tuliskan target pengadaan minimal 8 karakter (contoh: 2.2 ton Arabika CIF Jerman).' },
      { status: 400 }
    );
  }
  if (goal.length > 400) {
    return NextResponse.json(
      { error: 'Instruksi maksimal 400 karakter agar pemrosesan agen tetap efisien.' },
      { status: 400 }
    );
  }

  const guard = isCoffeeExportDomainGoal(goal);
  if (!guard.allowed) {
    return NextResponse.json({ error: guard.reason }, { status: 400 });
  }

  const addrGuard = validateBuyerGoalDestination(goal, exporter);
  if (!addrGuard.allowed) {
    return NextResponse.json({ error: addrGuard.error }, { status: 400 });
  }

  if (exporter.role === 'buyer') {
    const defaultAddr =
      exporter.savedAddresses?.find((a) => a.isDefault) || exporter.savedAddresses?.[0];
    const fullCheck = validateFullShippingAddress(defaultAddr, 'id');
    if (!fullCheck.valid) {
      return NextResponse.json(
        { error: fullCheck.error, missing: fullCheck.missing },
        { status: 400 }
      );
    }
  }

  const result = await runProcurementAgent(db, exporter, goal, selectedSupplierIds);
  await saveDatabase(db);
  return NextResponse.json(result, { status: 201 });
}
