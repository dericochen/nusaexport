import { NextResponse } from 'next/server';
import { hashPassword, SESSION_COOKIE, signSessionToken, toPublicUser } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';
import type { Role, UserAccount } from '@/lib/types';

const VALID_ROLES: Role[] = ['farmer', 'supplier', 'exporter'];

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const name = String(body.name || '').trim();
  const organization = String(body.organization || '').trim();
  const role = String(body.role || '') as Role;
  const region = String(body.region || '').trim();
  const bio = String(body.bio || '').trim();

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Email tidak valid' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Password minimal 6 karakter' }, { status: 400 });
  }
  if (!name || !organization || !region) {
    return NextResponse.json({ error: 'Nama, nama usaha/kebun, dan wilayah wajib diisi' }, { status: 400 });
  }
  if (!VALID_ROLES.includes(role)) {
    return NextResponse.json({ error: 'Peran harus farmer, supplier, atau exporter' }, { status: 400 });
  }

  const db = await getDatabase();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    return NextResponse.json({ error: 'Email sudah terdaftar' }, { status: 409 });
  }

  const user: UserAccount = {
    id: `usr-${role.slice(0, 3)}-${Date.now()}`,
    email,
    passwordHash: hashPassword(password),
    name,
    organization,
    role,
    region,
    bio: bio || `Akun ${role} terverifikasi di NusaExport.`,
    verified: true,
    createdAt: new Date().toISOString(),
  };

  db.users.push(user);
  await saveDatabase(db);

  const token = signSessionToken(user.id);
  const res = NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
