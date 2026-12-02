'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useCustomer } from '@/context/CustomerContext';

export default function CustomerLoginPage() {
  const router = useRouter();
  const { refreshCustomer } = useCustomer();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Giriş yapılamadı.');
        setLoading(false);
        return;
      }

      await refreshCustomer();
      const requestedDestination = new URLSearchParams(window.location.search).get('next');
      const destination =
        requestedDestination &&
        requestedDestination.startsWith('/') &&
        !requestedDestination.startsWith('//')
          ? requestedDestination
          : '/profile';
      router.push(destination);
      router.refresh();
    } catch {
      setError('Sunucuya bağlanılamadı.');
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-zinc-950">
      <Navbar />
      <main className="relative flex flex-1 items-center justify-center px-4 py-16">
        <div className="glass-panel-strong w-full max-w-md rounded-3xl p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-white/15 dark:bg-zinc-900">
              <LogIn className="h-7 w-7 text-zinc-900 dark:text-white" />
            </div>
            <h1 className="text-2xl font-extrabold text-zinc-950 dark:text-white">
              Müşteri Girişi
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Siparişlerinizi takip etmek ve hızlı ödeme yapmak için giriş yapın.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                E-posta Adresi
              </label>
              <input
                type="email"
                required
                placeholder="ornek@mail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-zinc-950 placeholder-slate-400 focus:border-zinc-900 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Şifre
                </label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs font-semibold text-zinc-900 hover:underline dark:text-white"
                >
                  Şifremi Unuttum
                </Link>
              </div>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-zinc-950 placeholder-slate-400 focus:border-zinc-900 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Giriş Yapılıyor...
                </>
              ) : (
                <>
                  <span>Giriş Yap</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
            Henüz hesabınız yok mu?{' '}
            <Link
              href="/auth/register"
              className="font-bold text-zinc-900 hover:underline dark:text-white"
            >
              Hemen Kayıt Olun
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
