'use client';

import React, { useState } from 'react';
import { ArrowRight, Factory, Layers, Sprout, Truck } from 'lucide-react';
import type { PublicUser, Role } from '@/lib/types';
import { roleLabel } from './ui';

interface AuthGateProps {
  users: PublicUser[];
  onAuthenticated: () => Promise<void>;
}

export default function AuthGate({ users, onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState('exporter@nusaexport.id');
  const [password, setPassword] = useState('demo1234');

  const [reg, setReg] = useState({
    name: '',
    organization: '',
    email: '',
    password: '',
    role: 'farmer' as Role,
    region: '',
    bio: '',
  });

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login gagal');
      await onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal');
    } finally {
      setBusy(false);
    }
  }

  async function handleDemoLogin(demoUserId: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ demoUserId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal masuk akun demo');
      await onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk akun demo');
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reg),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registrasi gagal');
      await onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registrasi gagal');
    } finally {
      setBusy(false);
    }
  }

  const grouped: { role: Role; title: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { role: 'exporter', title: 'Akun Pengekspor', icon: Truck },
    { role: 'supplier', title: 'Akun Supplier / Pengelola', icon: Factory },
    { role: 'farmer', title: 'Akun Petani', icon: Sprout },
  ];

  return (
    <div className="min-h-screen bg-canvas px-6 py-10">
      <div className="mx-auto max-w-[1160px]">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-white">
              <Layers className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-base font-semibold tracking-tight text-ink">NusaExport</p>
              <p className="text-xs text-ink-muted">Jaringan B2B ekspor kopi Indonesia</p>
            </div>
          </div>
          <span className="font-mono text-xs text-ink-muted">Tech League 2026</span>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Real Login / Register */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-border bg-surface p-6">
              <div className="flex items-center gap-1 rounded-lg border border-border bg-surface-muted p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors ${
                    mode === 'login' ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Masuk akun
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors ${
                    mode === 'register' ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Daftar baru
                </button>
              </div>

              {error && (
                <div className="mt-4 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2 text-xs text-[#8a2f22]">
                  {error}
                </div>
              )}

              {mode === 'login' ? (
                <form onSubmit={handleLogin} className="mt-5 space-y-4">
                  <div>
                    <h1 className="text-lg font-semibold text-ink">Masuk ke ruang kerja Anda</h1>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Setiap petani, supplier, dan pengekspor memiliki akun serta wewenang persetujuan sendiri.
                    </p>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-ink-secondary">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-ink-secondary">Password</label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                  >
                    <span>{busy ? 'Memeriksa...' : 'Masuk'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <p className="text-xs text-ink-muted">
                    Password seluruh akun demo: <span className="font-mono text-ink">demo1234</span>
                  </p>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="mt-5 space-y-3">
                  <div>
                    <h1 className="text-lg font-semibold text-ink">Buat akun B2B baru</h1>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Daftar sebagai petani, supplier pengelola, atau pengekspor untuk bergabung ke jaringan.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label className="mb-1 block text-xs text-ink-secondary">Peran</label>
                      <select
                        value={reg.role}
                        onChange={(e) => setReg({ ...reg, role: e.target.value as Role })}
                        className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                      >
                        <option value="farmer">Petani (Pemilik kebun / lot panen)</option>
                        <option value="supplier">Supplier / Pengelola (Mill / koperasi)</option>
                        <option value="exporter">Pengekspor (Buyer B2B / trading)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-ink-secondary">Nama lengkap</label>
                      <input
                        required
                        value={reg.name}
                        onChange={(e) => setReg({ ...reg, name: e.target.value })}
                        placeholder="Budi Hartono"
                        className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-ink-secondary">Nama kebun / usaha</label>
                      <input
                        required
                        value={reg.organization}
                        onChange={(e) => setReg({ ...reg, organization: e.target.value })}
                        placeholder="Kebun Ijen Lestari"
                        className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-ink-secondary">Wilayah</label>
                      <input
                        required
                        value={reg.region}
                        onChange={(e) => setReg({ ...reg, region: e.target.value })}
                        placeholder="Bondowoso, Jawa Timur"
                        className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-ink-secondary">Email</label>
                      <input
                        type="email"
                        required
                        value={reg.email}
                        onChange={(e) => setReg({ ...reg, email: e.target.value })}
                        placeholder="budi@ijen.id"
                        className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="mb-1 block text-xs text-ink-secondary">Password</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={reg.password}
                        onChange={(e) => setReg({ ...reg, password: e.target.value })}
                        placeholder="Minimal 6 karakter"
                        className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                  >
                    {busy ? 'Mendaftar...' : `Daftar sebagai ${roleLabel(reg.role)}`}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right: 1-Click Demo Account Directory */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-border bg-surface p-6">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-ink">Masuk cepat akun demo (untuk pengujian)</h2>
                <span className="font-mono text-xs text-ink-muted">{users.length} akun</span>
              </div>
              <p className="mt-1 text-xs text-ink-secondary">
                Uji alur nyata multi-akun: Petani mengajukan diri ke Supplier → Supplier memilih beberapa Petani & merilis batch → Pengekspor memilih beberapa Supplier, menjalankan agen AI, dan menyetujui PO lintas pihak.
              </p>

              <div className="mt-5 space-y-5">
                {grouped.map(({ role, title, icon: Icon }) => {
                  const list = users.filter((u) => u.role === role);
                  return (
                    <div key={role}>
                      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-ink-secondary">
                        <Icon className="h-3.5 w-3.5" />
                        <span>{title}</span>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {list.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            disabled={busy}
                            onClick={() => handleDemoLogin(u.id)}
                            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-left transition-colors hover:border-accent hover:bg-surface disabled:opacity-50"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-ink">{u.name}</p>
                              <p className="truncate text-xs text-ink-secondary">{u.organization}</p>
                              <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted">{u.email}</p>
                            </div>
                            <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted" />
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
