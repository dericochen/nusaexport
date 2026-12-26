import { NextResponse } from 'next/server';
import {
  hashPassword,
  isHttpsRequest,
  normalizeUsername,
  SESSION_COOKIE,
  signEmailVerifyToken,
  signSessionToken,
  toPublicUser,
} from '@/lib/auth';
import { isEmailConfigured, sendAccountVerificationEmail } from '@/lib/email';
import { getDatabase, getStorageMode, saveDatabase } from '@/lib/store';
import type { Role, UserAccount } from '@/lib/types';

import { checkRateLimit, getClientIp } from '@/lib/validation';

const REGISTERABLE_ROLES: Role[] = ['buyer', 'farmer'];

export async function POST(req: Request) {
  const rl = checkRateLimit('auth_register', getClientIp(req), 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan pendaftaran. Coba lagi nanti.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const email = String(body.email || '').trim().toLowerCase();
  const rawUsername = normalizeUsername(String(body.username || ''));
  const password = String(body.password || '');
  const name = String(body.name || '').trim();
  const rawOrg = String(body.organization || '').trim();
  const role = String(body.role || '') as Role;
  const organization = rawOrg || (role === 'buyer' ? 'Pembeli Perorangan' : '');
  const region = String(body.region || '').trim();
  const bio = String(body.bio || '').trim();
  const phone = String(body.phone || '').trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Email tidak valid' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Password minimal 6 karakter' }, { status: 400 });
  }
  if (!name || !region || (!organization && role !== 'buyer')) {
    return NextResponse.json(
      { error: 'Nama, nama usaha/kebun, dan lokasi wajib diisi' },
      { status: 400 }
    );
  }
  if (!REGISTERABLE_ROLES.includes(role)) {
    return NextResponse.json(
      { error: 'Peran publik hanya mendukung Buyer (Pembeli) atau Seller/Petani (farmer).' },
      { status: 400 }
    );
  }

  const db = await getDatabase();
  const username =
    rawUsername ||
    `${email.split('@')[0].replace(/[^a-z0-9]/g, '')}_${String(Date.now()).slice(-3)}`;

  if (
    db.users.some(
      (u) => u.email.toLowerCase() === email || u.username.toLowerCase() === username
    )
  ) {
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
    phone: phone || undefined,
    preferredLang: body.preferredLang === 'en' ? 'en' : 'id',
    emailVerified: false,
    verified: false,
    verificationStatus: 'NEW',
    createdAt: new Date().toISOString(),
  };

  db.users.push(user);
  await saveDatabase(db);

  // Send verification email if Resend is configured (never fake sending)
  let verificationEmailSent = false;
  if (isEmailConfigured()) {
    const verifyToken = signEmailVerifyToken(user.id, user.email);
    const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
    const verifyUrl = `${origin.replace(/\/$/, '')}/verify-email?token=${encodeURIComponent(verifyToken)}`;
    const sentRes = await sendAccountVerificationEmail(user.email, user.name, verifyUrl);
    verificationEmailSent = sentRes.sent;
  }

  const token = signSessionToken(user.id);
  const res = NextResponse.json(
    {
      user: toPublicUser(user),
      storageMode: getStorageMode(),
      verificationEmailSent,
      ephemeralWarning:
        getStorageMode() === 'local' && Boolean(process.env.VERCEL)
          ? 'Database Supabase belum terhubung di server ini; akun hanya tersimpan sementara di memori instance.'
          : null,
    },
    { status: 201 }
  );
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
