'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { loadStripe, type Appearance } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import {
  ArrowLeft,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  AlertCircle,
  ShoppingBag,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useCart } from '@/context/CartContext';
import { useCustomer } from '@/context/CustomerContext';
import { useTheme } from '@/context/ThemeContext';
import { formatPriceTRY } from '@/lib/format';
import { CustomerAddress } from '@/types/ecommerce';

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null;

function PaymentForm({
  totalCents,
  orderNumber,
}: {
  totalCents: number;
  orderNumber: string;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setErrorMsg(null);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/checkout/success`,
      },
    });

    if (error) {
      setErrorMsg(error.message || 'Ödeme tamamlanamadı. Lütfen kart bilgilerinizi kontrol edin.');
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center justify-between border-b border-[var(--p-border)] pb-3">
        <div className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-[var(--p-accent)]" />
          <span className="text-sm font-medium text-[var(--p-ink)]">
            Kart ve Ödeme Bilgileri
          </span>
        </div>
        <span className="font-mono-spec text-[11px] text-[var(--p-muted)]">
          {orderNumber}
        </span>
      </div>

      <PaymentElement
        options={{
          layout: 'tabs',
        }}
      />

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || !elements || submitting}
        className="btn-step flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--p-accent)] px-5 text-sm font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Ödeme İşleniyor...</span>
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" />
            <span>{formatPriceTRY(totalCents)} Öde ve Siparişi Tamamla</span>
          </>
        )}
      </button>

      <div className="flex items-center justify-center gap-2 text-xs text-[var(--p-muted)]">
        <ShieldCheck className="h-4 w-4 text-[var(--p-accent)]" />
        <span>256-Bit SSL şifreli Stripe altyapısı ile korunmaktadır.</span>
      </div>
    </form>
  );
}

export default function CheckoutPage() {
  const { items, subtotalCents } = useCart();
  const { customer, loading: authLoading } = useCustomer();
  const { theme } = useTheme();

  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<CustomerAddress | null>(null);
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string>('');
  const [intentTotalCents, setIntentTotalCents] = useState<number>(0);
  const [intentLoading, setIntentLoading] = useState(false);
  const [intentError, setIntentError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !customer) return;

    let cancelled = false;
    const loadAddresses = async () => {
      setLoadingAddresses(true);
      try {
        const res = await fetch('/api/profile/addresses', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { addresses?: CustomerAddress[] };
        if (cancelled) return;
        const list = data.addresses ?? [];
        setAddresses(list);
        const savedId =
          typeof window !== 'undefined'
            ? window.sessionStorage.getItem('vds_checkout_address_id')
            : null;
        const picked =
          list.find((a) => a.id === savedId) ??
          list.find((a) => a.is_default) ??
          list[0] ??
          null;
        setSelectedAddress(picked);
      } finally {
        if (!cancelled) setLoadingAddresses(false);
      }
    };

    void loadAddresses();
    return () => {
      cancelled = true;
    };
  }, [authLoading, customer]);

  useEffect(() => {
    if (
      authLoading ||
      loadingAddresses ||
      !customer ||
      items.length === 0 ||
      !selectedAddress ||
      clientSecret
    ) {
      return;
    }

    let cancelled = false;
    const createIntent = async () => {
      setIntentLoading(true);
      setIntentError(null);
      try {
        const shippingAddress = selectedAddress.city
          ? `${selectedAddress.address_line}, ${selectedAddress.city}`
          : selectedAddress.address_line;

        const res = await fetch('/api/checkout/intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
            customerName: selectedAddress.recipient_name || customer.full_name,
            customerEmail: customer.email,
            shippingAddress,
          }),
        });

        const data = (await res.json()) as {
          clientSecret?: string;
          orderNumber?: string;
          totalCents?: number;
          error?: string;
        };

        if (cancelled) return;

        if (!res.ok || !data.clientSecret) {
          setIntentError(data.error || 'Ödeme oturumu başlatılamadı.');
        } else {
          setClientSecret(data.clientSecret);
          setOrderNumber(data.orderNumber || '');
          setIntentTotalCents(data.totalCents ?? subtotalCents);
        }
      } catch {
        if (!cancelled) setIntentError('Sunucuya bağlanırken bir hata oluştu.');
      } finally {
        if (!cancelled) setIntentLoading(false);
      }
    };

    void createIntent();
    return () => {
      cancelled = true;
    };
  }, [
    authLoading,
    loadingAddresses,
    customer,
    items,
    selectedAddress,
    clientSecret,
    subtotalCents,
  ]);

  const stripeAppearance: Appearance = useMemo(() => {
    const isDark = theme === 'dark';
    return {
      theme: isDark ? 'night' : 'stripe',
      variables: {
        colorPrimary: '#b11226',
        colorBackground: isDark ? '#0a0a0a' : '#f3f2ee',
        colorText: isDark ? '#efefef' : '#0a0a0a',
        colorTextSecondary: isDark ? '#8c8c8c' : '#565656',
        colorDanger: '#e11d48',
        fontFamily: 'IBM Plex Sans, system-ui, sans-serif',
        borderRadius: '8px',
        spacingUnit: '4px',
      },
      rules: {
        '.Input': {
          border: isDark
            ? '1px solid rgba(239, 239, 239, 0.14)'
            : '1px solid rgba(10, 10, 10, 0.14)',
          boxShadow: 'none',
        },
        '.Input:focus': {
          border: isDark ? '1px solid #efefef' : '1px solid #0a0a0a',
          boxShadow: 'none',
        },
        '.Tab': {
          border: isDark
            ? '1px solid rgba(239, 239, 239, 0.12)'
            : '1px solid rgba(10, 10, 10, 0.12)',
        },
        '.Tab--selected': {
          borderColor: '#b11226',
        },
      },
    };
  }, [theme]);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--p-bg)] text-[var(--p-ink)]">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--p-border)] pb-5">
          <div>
            <span className="font-mono-spec text-xs uppercase tracking-[0.14em] text-[var(--p-accent)]">
              Güvenli Ödeme
            </span>
            <h1 className="mt-1 text-2xl font-medium tracking-[-0.025em] sm:text-3xl">
              Siparişi Tamamla
            </h1>
          </div>
          <Link
            href="/"
            className="btn-step inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] px-4 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-border-strong)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Mağazaya Dön</span>
          </Link>
        </div>

        {authLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-7 w-7 animate-spin text-[var(--p-accent)]" />
          </div>
        ) : !customer ? (
          <div className="surface-card mx-auto max-w-md rounded-2xl p-8 text-center">
            <Lock className="mx-auto h-8 w-8 text-[var(--p-accent)]" />
            <h2 className="mt-4 text-lg font-medium">Giriş Yapmanız Gerekiyor</h2>
            <p className="mt-2 text-sm text-[var(--p-muted)]">
              Ödeme işlemini tamamlamak için lütfen hesabınıza giriş yapın.
            </p>
            <Link
              href="/auth/login"
              className="btn-step mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-[var(--p-accent)] px-6 text-sm font-medium text-[var(--p-accent-ink)]"
            >
              Giriş Yap
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="surface-card mx-auto max-w-md rounded-2xl p-8 text-center">
            <ShoppingBag className="mx-auto h-8 w-8 text-[var(--p-muted)]" />
            <h2 className="mt-4 text-lg font-medium">Sepetiniz Boş</h2>
            <p className="mt-2 text-sm text-[var(--p-muted)]">
              Ödeme yapabilmek için kataloğumuzdan en az bir ürün ekleyin.
            </p>
            <Link
              href="/#urunler"
              className="btn-step mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-[var(--p-accent)] px-6 text-sm font-medium text-[var(--p-accent-ink)]"
            >
              Ürünlere Göz At
            </Link>
          </div>
        ) : !loadingAddresses && addresses.length === 0 ? (
          <div className="surface-card mx-auto max-w-md rounded-2xl p-8 text-center">
            <MapPin className="mx-auto h-8 w-8 text-[var(--p-accent)]" />
            <h2 className="mt-4 text-lg font-medium">Teslimat Adresi Gerekli</h2>
            <p className="mt-2 text-sm text-[var(--p-muted)]">
              Sipariş verebilmek için önce profil sayfanızdan bir teslimat adresi eklemelisiniz.
            </p>
            <Link
              href="/profile"
              className="btn-step mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-[var(--p-accent)] px-6 text-sm font-medium text-[var(--p-accent-ink)]"
            >
              Profil Sayfasına Git
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left: Order Summary & Delivery Address */}
            <div className="space-y-6 lg:col-span-5">
              <div className="surface-card rounded-2xl p-6">
                <h2 className="text-base font-medium text-[var(--p-ink)]">
                  Sipariş Özeti ({items.length} Kalem)
                </h2>
                <div className="mt-4 divide-y divide-[var(--p-border)]">
                  {items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={item.image_url}
                          alt={item.title}
                          className="h-12 w-12 shrink-0 rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] object-contain p-1"
                        />
                        <div>
                          <p className="text-sm font-medium text-[var(--p-ink)] line-clamp-1">
                            {item.title}
                          </p>
                          <p className="font-mono-spec text-xs text-[var(--p-muted)]">
                            {item.quantity} adet × {formatPriceTRY(item.price_cents)}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-spec text-sm font-semibold text-[var(--p-ink)]">
                        {formatPriceTRY(item.price_cents * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--p-border)] pt-4">
                  <span className="text-sm text-[var(--p-muted)]">Genel Toplam</span>
                  <span className="font-mono-spec text-xl font-semibold text-[var(--p-ink)]">
                    {formatPriceTRY(intentTotalCents || subtotalCents)}
                  </span>
                </div>
              </div>

              {selectedAddress && (
                <div className="surface-card rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-medium text-[var(--p-ink)]">
                      <MapPin className="h-4 w-4 text-[var(--p-accent)]" />
                      <span>Teslimat Adresi</span>
                    </div>
                    <Link
                      href="/profile"
                      className="text-xs font-medium text-[var(--p-accent)] hover:underline"
                    >
                      Profilde Değiştir
                    </Link>
                  </div>
                  <div className="mt-3 rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-3.5 text-xs">
                    <div className="font-medium text-[var(--p-ink)]">
                      {selectedAddress.label} — {selectedAddress.recipient_name}
                    </div>
                    <p className="mt-1 text-[var(--p-muted)]">
                      {selectedAddress.address_line}
                      {selectedAddress.city ? `, ${selectedAddress.city}` : ''}
                    </p>
                    {selectedAddress.phone && (
                      <p className="font-mono-spec mt-1 text-[11px] text-[var(--p-muted)]">
                        {selectedAddress.phone}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Custom-Themed Stripe Payment Element */}
            <div className="surface-card rounded-2xl p-6 sm:p-8 lg:col-span-7">
              {!stripePromise ? (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-200">
                  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY tanımlı değil.
                </div>
              ) : intentError ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    <span>{intentError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setClientSecret(null);
                      setIntentError(null);
                    }}
                    className="btn-step inline-flex h-10 items-center rounded-lg border border-[var(--p-border-strong)] bg-[var(--p-bg)] px-4 text-xs font-medium text-[var(--p-ink)]"
                  >
                    Tekrar Dene
                  </button>
                </div>
              ) : intentLoading || !clientSecret ? (
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-sm text-[var(--p-muted)]">
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--p-accent)]" />
                  <span>Güvenli ödeme formu hazırlanıyor...</span>
                </div>
              ) : (
                <Elements
                  key={theme}
                  stripe={stripePromise}
                  options={{
                    clientSecret,
                    appearance: stripeAppearance,
                    locale: 'tr',
                  }}
                >
                  <PaymentForm
                    totalCents={intentTotalCents || subtotalCents}
                    orderNumber={orderNumber}
                  />
                </Elements>
              )}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
