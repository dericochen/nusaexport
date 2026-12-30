import { NextResponse } from 'next/server';
import { getActiveSessionUser, toPublicUser } from '@/lib/auth';
import { upsertUserRow } from '@/lib/store';

export async function PATCH(req: Request) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  const user = auth.user;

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
  if (typeof body.storeHours === 'string') {
    user.storeHours = body.storeHours.trim().slice(0, 120) || undefined;
  }
  if (typeof body.aiAutoReply === 'boolean') {
    user.aiAutoReply = body.aiAutoReply;
  }
  if (typeof body.storeFaqNotes === 'string') {
    user.storeFaqNotes = body.storeFaqNotes.trim().slice(0, 600) || undefined;
  }
  if (body.preferredLang === 'id' || body.preferredLang === 'en') {
    user.preferredLang = body.preferredLang;
  }
  user.useConsolidatorLicense =
    typeof body.useConsolidatorLicense === 'boolean'
      ? body.useConsolidatorLicense
      : Boolean(user.useConsolidatorLicense);

  await upsertUserRow(user);
  return NextResponse.json({ user: toPublicUser(user) });
}
