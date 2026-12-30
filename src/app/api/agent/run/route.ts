import { NextResponse } from 'next/server';
import {
  isCoffeeExportDomainGoal,
  runProcurementAgent,
  validateBuyerGoalDestination,
} from '@/lib/agent';
import { getActiveSessionUser } from '@/lib/auth';
import { getDatabase, getStorageMode, insertAgentRunRow, saveDatabase, upsertOrderRow } from '@/lib/store';
import { checkRateLimit, validateFullShippingAddress } from '@/lib/validation';
import type { AppLanguage } from '@/lib/types';

export async function POST(req: Request) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json(
      { error: auth.status === 'SUSPENDED' ? auth.error : 'Silakan login sebagai Pembeli atau Pengekspor' },
      { status: auth.httpStatus }
    );
  }
  const exporter = auth.user;

  const rl = checkRateLimit('agent_run', exporter.id, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak permintaan agen. Tunggu beberapa detik sebelum mencoba lagi.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  if (exporter.role !== 'exporter' && exporter.role !== 'buyer') {
    return NextResponse.json(
      { error: 'Hanya akun Buyer atau Pengekspor yang dapat menjalankan agen pengadaan' },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    goal?: string;
    selectedSupplierIds?: string[];
    lang?: AppLanguage;
  };
  const lang: AppLanguage = body.lang === 'en' ? 'en' : exporter.preferredLang === 'en' ? 'en' : 'id';
  const en = lang === 'en';
  const goal = String(body.goal || '').trim();
  const selectedSupplierIds = Array.isArray(body.selectedSupplierIds)
    ? body.selectedSupplierIds.map(String)
    : [];

  if (goal.length < 8) {
    return NextResponse.json(
      {
        error: en
          ? 'Enter a coffee sourcing goal of at least 8 characters (e.g., "50 kg Arabica to Hamburg").'
          : 'Tuliskan target pengadaan minimal 8 karakter (contoh: 50 kg Arabika ke Bandung).',
      },
      { status: 400 }
    );
  }
  if (goal.length > 400) {
    return NextResponse.json(
      {
        error: en
          ? 'Instructions must be at most 400 characters.'
          : 'Instruksi maksimal 400 karakter agar pemrosesan agen tetap efisien.',
      },
      { status: 400 }
    );
  }

  const guard = isCoffeeExportDomainGoal(goal);
  if (!guard.allowed) {
    return NextResponse.json(
      {
        error: en
          ? 'NusaExport AI Agent only handles Indonesian coffee sourcing, shipping, and export trade.'
          : guard.reason,
      },
      { status: 400 }
    );
  }

  const addrGuard = validateBuyerGoalDestination(goal, exporter);
  if (!addrGuard.allowed) {
    return NextResponse.json({ error: addrGuard.error }, { status: 400 });
  }

  if (exporter.role === 'buyer') {
    const defaultAddr =
      exporter.savedAddresses?.find((a) => a.isDefault) || exporter.savedAddresses?.[0];
    const fullCheck = validateFullShippingAddress(defaultAddr, lang);
    if (!fullCheck.valid) {
      return NextResponse.json(
        { error: fullCheck.error, missing: fullCheck.missing },
        { status: 400 }
      );
    }
  }

  const db = await getDatabase();
  const result = await runProcurementAgent(db, exporter, goal, selectedSupplierIds);

  // Localize summary & order note cleanly when requested in English
  if (en) {
    if (result.stagedOrder) {
      result.stagedOrder.note = `AI Agent staged ${result.stagedOrder.allocatedKg} kg ${result.stagedOrder.variety} across ${result.stagedOrder.allocations.length} seller(s) to ${result.stagedOrder.destinationCountry} (${result.stagedOrder.incoterms}). Waiting for Buyer confirmation (Gate 1).`;
      result.run.summary = `AI Agent prepared PO ${result.stagedOrder.poNumber} for ${result.stagedOrder.allocatedKg} kg ${result.stagedOrder.variety} ($${result.stagedOrder.totalUsd}). Review address, route, and cost before approving Gate 1.`;
    } else if (result.run.status === 'FAILED') {
      result.run.summary = `No matching coffee stock found for "${goal}". Try adjusting quantity or coffee variety.`;
    }
  }

  if (getStorageMode() === 'supabase') {
    if (result.stagedOrder) await upsertOrderRow(result.stagedOrder);
    await insertAgentRunRow(result.run);
  } else {
    await saveDatabase(db);
  }
  return NextResponse.json(result, { status: 201 });
}
