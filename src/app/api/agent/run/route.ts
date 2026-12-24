import { NextResponse } from 'next/server';
import { runProcurementAgent } from '@/lib/agent';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';

export async function POST(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan login sebagai Pengekspor' }, { status: 401 });

  const db = await getDatabase();
  const exporter = db.users.find((u) => u.id === userId);
  if (!exporter || exporter.role !== 'exporter') {
    return NextResponse.json({ error: 'Hanya akun Pengekspor yang dapat menjalankan agen pengadaan' }, { status: 403 });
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

  const result = await runProcurementAgent(db, exporter, goal, selectedSupplierIds);
  await saveDatabase(db);
  return NextResponse.json(result, { status: 201 });
}
