'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { KeyRound, ArrowLeft, CheckCircle2, AlertCircle, Loader2, ExternalLink } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ message: string; demoResetUrl?: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = (await res.json()) as {
        message?: string;
        demoResetUrl?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'İşlem başarısız.');
      } else {
        setResult({
          message: data.message || 'Bağlantı oluşturuldu.',
          demoResetUrl: data.demoResetUrl,
        });
      }
    } catch {
      setError('Sunucuya bağlanılamadı.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-zinc-950">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="glass-panel-strong w-full max-w-md rounded-3xl p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-white/15 dark:bg-zinc-900">
              <KeyRound className="h-7 w-7 text-zinc-900 dark:text-white" />
            </div>
            <h1 className="text-2xl font-extrabold text-zinc-950 dark:text-white">
              Şifremi Unuttum
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Kayıtlı e-posta adresinizi girin, şifre sıfırlama bağlantısı oluşturalım.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

            {result && (
              <div className="space-y-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/10 dark:text-emerald-200">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{result.message}</span>
                </div>
                {result.demoResetUrl && (
                  <Link
                    href={result.demoResetUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 font-bold text-white hover:bg-emerald-700 dark:bg-[#00E5FF] dark:text-zinc-950"
                  >
                    <span>Şifremi Şimdi Sıfırla</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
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

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Sıfırlama Bağlantısı Gönder</span>
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5 text-center dark:border-white/10">
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-[#00E5FF]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Giriş Ekranına Dön
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
