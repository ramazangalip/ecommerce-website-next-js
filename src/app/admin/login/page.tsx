'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, ArrowRight, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Giriş başarısız.');
        setLoading(false);
        return;
      }

      router.push('/admin');
      router.refresh();
    } catch {
      setError('Sunucuya bağlanılamadı.');
      setLoading(false);
    }
  };

  return (
    <div className="perspective-1200 relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--p-bg)] px-4">
      <div
        aria-hidden="true"
        className="stage-grid-3d pointer-events-none absolute inset-0 opacity-30"
      />

      <div className="surface-card relative z-10 w-full max-w-md rounded-2xl p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--p-border-strong)] bg-[var(--p-bg)]">
            <Lock className="h-5 w-5 text-[var(--p-accent)]" />
          </div>
          <span className="font-mono-spec text-[11px] uppercase tracking-[0.14em] text-[var(--p-muted)]">
            VisionDevStudio
          </span>
          <h1 className="mt-1 text-2xl font-medium tracking-[-0.02em] text-[var(--p-ink)]">
            Yönetici Girişi
          </h1>
          <p className="mt-1.5 text-sm text-[var(--p-muted)]">
            Yönetim paneline erişmek için parolanızı girin.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="admin-password"
              className="font-mono-spec mb-1.5 block text-xs uppercase tracking-wider text-[var(--p-muted)]"
            >
              Yönetici Parolası
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoFocus
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-4 text-sm text-[var(--p-ink)] placeholder-[var(--p-muted)] focus:border-[var(--p-ink)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-step flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--p-accent)] px-4 text-sm font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Doğrulanıyor...
              </>
            ) : (
              <>
                <span>Panele Giriş Yap</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-[var(--p-border)] pt-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--p-muted)] transition-colors hover:text-[var(--p-ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Mağazaya Dön
          </Link>
        </div>
      </div>
    </div>
  );
}
