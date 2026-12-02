'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Loader2,
  Package,
  ArrowLeft,
  RefreshCw,
  FileText,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useCart } from '@/context/CartContext';
import { Order } from '@/types/ecommerce';
import { formatDateTR, formatPriceTRY, ORDER_STATUS_META } from '@/lib/format';

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId =
    searchParams?.get('session_id') ??
    searchParams?.get('payment_intent') ??
    null;
  const { clearCart } = useCart();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrder = async () => {
    if (!sessionId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/session/${encodeURIComponent(sessionId)}`);
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error || 'Sipariş özeti alınamadı.');
      } else {
        setOrder(data.order);
        setError(null);
      }
    } catch {
      setError('Bağlantı hatası oluştu.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    clearCart();
    void fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  const statusMeta = order ? ORDER_STATUS_META[order.status] : null;
  const invoiceHref = order
    ? `/api/orders/${order.id}/invoice${
        sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : ''
      }`
    : null;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-14 sm:px-6">
      <div className="surface-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/10">
            <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-2xl font-medium tracking-[-0.02em] text-[var(--p-ink)] sm:text-3xl">
            Ödemeniz Alındı
          </h1>
          <p className="mt-2 text-sm text-[var(--p-muted)]">
            VisionDevStudio siparişiniz başarıyla oluşturuldu. e-Faturanızı aşağıdan PDF olarak indirebilirsiniz.
          </p>
        </div>

        {loading ? (
          <div className="mt-8 flex items-center justify-center gap-2 py-8 text-sm text-[var(--p-muted)]">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--p-accent)]" />
            <span>Sipariş detayları yükleniyor...</span>
          </div>
        ) : error ? (
          <div className="mt-6 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-center text-sm text-amber-700 dark:text-amber-200">
            {error}
          </div>
        ) : order ? (
          <div className="mt-8 space-y-6">
            <div className="grid gap-4 rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-5 sm:grid-cols-2">
              <div>
                <span className="font-mono-spec text-[11px] uppercase tracking-wider text-[var(--p-muted)]">
                  Sipariş Numarası
                </span>
                <p className="font-mono-spec mt-0.5 text-base font-semibold text-[var(--p-ink)]">
                  {order.order_number}
                </p>
              </div>
              <div className="sm:text-right">
                <span className="font-mono-spec text-[11px] uppercase tracking-wider text-[var(--p-muted)]">
                  Sipariş Durumu
                </span>
                <div className="mt-1">
                  {statusMeta && (
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                  )}
                </div>
              </div>
              <div>
                <span className="font-mono-spec text-[11px] uppercase tracking-wider text-[var(--p-muted)]">
                  Müşteri
                </span>
                <p className="mt-0.5 text-sm font-medium text-[var(--p-ink)]">
                  {order.customer_name}
                </p>
                <p className="text-xs text-[var(--p-muted)]">{order.customer_email}</p>
              </div>
              <div className="sm:text-right">
                <span className="font-mono-spec text-[11px] uppercase tracking-wider text-[var(--p-muted)]">
                  Tarih
                </span>
                <p className="mt-0.5 text-sm font-medium text-[var(--p-ink)]">
                  {formatDateTR(order.created_at)}
                </p>
              </div>
              <div className="sm:col-span-2">
                <span className="font-mono-spec text-[11px] uppercase tracking-wider text-[var(--p-muted)]">
                  Teslimat Adresi
                </span>
                <p className="mt-0.5 text-sm text-[var(--p-ink)]">{order.shipping_address}</p>
              </div>
            </div>

            {order.status === 'pending' && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--p-border-strong)] bg-[var(--p-bg)] px-4 py-3 text-xs text-[var(--p-muted)]">
                <span>
                  Ödemeniz doğrulanıyor. Onay tamamlandığında sipariş durumunuz otomatik olarak &quot;Ödendi&quot; olarak güncellenecektir.
                </span>
                <button
                  type="button"
                  onClick={() => void fetchOrder()}
                  className="btn-step inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] px-2.5 py-1.5 font-medium text-[var(--p-ink)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Yenile
                </button>
              </div>
            )}

            <div className="space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-medium text-[var(--p-ink)]">
                <Package className="h-4 w-4 text-[var(--p-accent)]" />
                Sipariş Kalemleri
              </h2>
              <div className="divide-y divide-[var(--p-border)] rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)]">
                {order.items?.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[var(--p-ink)]">
                        {item.product_title_snapshot}
                      </p>
                      <p className="font-mono-spec text-xs text-[var(--p-muted)]">
                        {item.quantity} adet × {formatPriceTRY(item.unit_price_cents)}
                      </p>
                    </div>
                    <span className="font-mono-spec font-semibold text-[var(--p-ink)]">
                      {formatPriceTRY(item.unit_price_cents * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--p-border-strong)] bg-[var(--p-bg)] px-4 py-3">
                <span className="text-sm font-medium text-[var(--p-muted)]">Toplam Tutar</span>
                <span className="font-mono-spec text-xl font-semibold text-[var(--p-ink)]">
                  {formatPriceTRY(order.total_cents)}
                </span>
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {invoiceHref && (
            <a
              href={invoiceHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-step inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--p-accent)] px-5 text-sm font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)]"
            >
              <FileText className="h-4 w-4" />
              <span>e-Fatura İndir (PDF)</span>
            </a>
          )}
          <Link
            href="/"
            className="btn-step inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--p-border-strong)] bg-[var(--p-bg)] px-5 text-sm font-medium text-[var(--p-ink)] hover:border-[var(--p-ink)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Mağazaya Dön</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--p-bg)] text-[var(--p-ink)]">
      <Navbar />
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center text-[var(--p-ink)]">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        }
      >
        <SuccessContent />
      </Suspense>
      <Footer />
    </div>
  );
}
