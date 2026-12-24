import { NextResponse } from 'next/server';
import { runProcurementAgent } from '@/lib/agent';
import { getDatabase, saveDatabase } from '@/lib/store';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { goal?: string };
  const goal = String(body.goal || '').trim();
  if (goal.length < 8) {
    return NextResponse.json(
      { error: 'Tuliskan target pengadaan minimal 8 karakter (contoh: 1.5 ton Arabika Gayo ke Jerman).' },
      { status: 400 }
    );
  }

  const db = await getDatabase();
  const result = await runProcurementAgent(db, goal);
  await saveDatabase(db);
  return NextResponse.json(result, { status: 201 });
}
