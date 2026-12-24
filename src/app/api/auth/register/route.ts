import { NextResponse } from 'next/server';
import { hashPassword, SESSION_COOKIE, signSessionToken, toPublicUser } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';
import type { Role, UserAccount } from '@/lib/types';

const REGISTERABLE_ROLES: Role[] = ['farmer', 'supplier', 'exporter', 'buyer'];

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const email = String(body.email || '').trim().toLowerCase();
  const rawUsername = String(body.username || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  const password = String(body.password || '');
  const name = String(body.name || '').trim();
  const rawOrg = String(body.organization || '').trim();
  const role = String(body.role || '') as Role;
  const organization = rawOrg || (role === 'buyer' ? 'Pembeli Perorangan' : '');
  const region = String(body.region || '').trim();
  const bio = String(body.bio || '').trim();

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Email tidak valid' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Password minimal 6 karakter' }, { status: 400 });
  }
  if (!name || !region || (!organization && role !== 'buyer')) {
    return NextResponse.json({ error: 'Nama, nama usaha/kebun, dan lokasi wajib diisi' }, { status: 400 });
  }
  if (!REGISTERABLE_ROLES.includes(role)) {
    return NextResponse.json({ error: 'Peran tidak valid' }, { status: 400 });
  }

  const db = await getDatabase();
  const username = rawUsername || `${email.split('@')[0].replace(/[^a-z0-9]/g, '')}_${String(Date.now()).slice(-3)}`;

  if (db.users.some((u) => u.email.toLowerCase() === email || u.username.toLowerCase() === username)) {
    return NextResponse.json({ error: 'Email atau username sudah terdaftar' }, { status: 409 });
  }

  const user: UserAccount = {
    id: `usr-${role.slice(0, 3)}-${Date.now()}`,
    username,
    email,
    passwordHash: hashPassword(password),
    name,
    organization,
    role,
    region,
    bio: bio || `Akun baru (${role}) dari ${region}.`,
    verified: false,
    verificationStatus: 'NEW',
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
