'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { XCircle, ArrowLeft, ShoppingBag } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useCart } from '@/context/CartContext';

function CancelContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams?.get('order_number') ?? null;
  const { setIsOpen } = useCart();

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16 sm:px-6">
      <div className="surface-card rounded-2xl p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/10">
          <XCircle className="h-8 w-8 text-rose-600 dark:text-rose-400" />
        </div>
        <h1 className="text-2xl font-medium tracking-[-0.02em] text-[var(--p-ink)]">
          Ödeme İptal Edildi
        </h1>
        <p className="mt-2 text-sm text-[var(--p-muted)]">
          Ödeme işlemi tamamlanmadı. Sepetinizdeki ürünler korunmaktadır; istediğiniz zaman tekrar deneyebilirsiniz.
        </p>

        {orderNumber && (
          <div className="mt-4 inline-block rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-4 py-2 text-xs text-[var(--p-muted)]">
            İptal Edilen Referans:{' '}
            <span className="font-mono-spec font-semibold text-[var(--p-ink)]">
              {orderNumber}
            </span>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="btn-step inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--p-accent)] px-5 text-sm font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)]"
          >
            <ShoppingBag className="h-4 w-4" />
            Sepete Dön
          </button>
          <Link
            href="/"
            className="btn-step inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--p-border-strong)] bg-[var(--p-bg)] px-5 text-sm font-medium text-[var(--p-ink)] hover:border-[var(--p-ink)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Mağazaya Git
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function CheckoutCancelPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--p-bg)] text-[var(--p-ink)]">
      <Navbar />
      <Suspense fallback={null}>
        <CancelContent />
      </Suspense>
      <Footer />
    </div>
  );
}
