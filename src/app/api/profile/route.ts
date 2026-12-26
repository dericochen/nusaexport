import { NextResponse } from 'next/server';
import { getSessionUserId, toPublicUser } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';

export async function PATCH(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu' }, { status: 401 });

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = String(body.name ?? user.name).trim();
  const organization = String(body.organization ?? user.organization).trim();
  const region = String(body.region ?? user.region).trim();
  const bio = String(body.bio ?? user.bio).trim();

  if (name.length < 2 || region.length < 2) {
    return NextResponse.json({ error: 'Nama dan wilayah minimal 2 karakter.' }, { status: 400 });
  }

  user.name = name;
  if (organization) user.organization = organization;
  user.region = region;
  user.bio = bio;
  user.phone = String(body.phone ?? user.phone ?? '').trim() || undefined;
  user.businessAddress = String(body.businessAddress ?? user.businessAddress ?? '').trim() || undefined;
  user.npwp = String(body.npwp ?? user.npwp ?? '').trim() || undefined;
  user.nib = String(body.nib ?? user.nib ?? '').trim() || undefined;
  user.bankName = String(body.bankName ?? user.bankName ?? '').trim() || undefined;
  user.bankAccountNo = String(body.bankAccountNo ?? user.bankAccountNo ?? '').trim() || undefined;
  user.bankAccountName = String(body.bankAccountName ?? user.bankAccountName ?? '').trim() || undefined;
  if (body.preferredLang === 'id' || body.preferredLang === 'en') {
    user.preferredLang = body.preferredLang;
  }
  user.useConsolidatorLicense =
    typeof body.useConsolidatorLicense === 'boolean'
      ? body.useConsolidatorLicense
      : Boolean(user.useConsolidatorLicense);

  await saveDatabase(db);
  return NextResponse.json({ user: toPublicUser(user) });
}
