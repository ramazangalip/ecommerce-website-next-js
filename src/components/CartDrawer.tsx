'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  X,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  ShoppingBag,
  AlertCircle,
  Loader2,
  Lock,
  LogIn,
  UserPlus,
  MapPin,
  ArrowUpRight,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useCustomer } from '@/context/CustomerContext';
import { formatPriceTRY } from '@/lib/format';
import { CustomerAddress } from '@/types/ecommerce';

export default function CartDrawer() {
  const router = useRouter();
  const { items, isOpen, setIsOpen, updateQuantity, removeItem, subtotalCents } = useCart();
  const { customer } = useCustomer();

  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !customer) return;

    let cancelled = false;
    const loadAddresses = async () => {
      setAddressesLoading(true);
      try {
        const res = await fetch('/api/profile/addresses', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { addresses?: CustomerAddress[] };
        if (cancelled) return;
        const list = data.addresses ?? [];
        setAddresses(list);
        const def = list.find((a) => a.is_default) ?? list[0];
        setSelectedAddressId(def ? def.id : '');
      } finally {
        if (!cancelled) setAddressesLoading(false);
      }
    };

    void loadAddresses();
    return () => {
      cancelled = true;
    };
  }, [isOpen, customer]);

  if (!isOpen) return null;

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) ?? null;
  const formattedShippingAddress = selectedAddress
    ? selectedAddress.city
      ? `${selectedAddress.address_line}, ${selectedAddress.city}`
      : selectedAddress.address_line
    : '';

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;

    if (!selectedAddress || !formattedShippingAddress) {
      setErrorMsg('Lütfen önce profil sayfanızdan bir teslimat adresi ekleyin.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      window.sessionStorage.setItem('vds_checkout_address_id', selectedAddress.id);
      setIsOpen(false);
      router.push('/checkout');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={() => setIsOpen(false)}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--p-border)] bg-[var(--p-surface)] text-[var(--p-ink)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--p-border)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[var(--p-accent)]" />
            <h2 className="text-lg font-medium tracking-[-0.02em]">Sepetim</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="btn-step rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] p-1.5 text-[var(--p-muted)] hover:text-[var(--p-ink)]"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Auth Gate */}
        {!customer ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-[var(--p-border-strong)] bg-[var(--p-bg)]">
              <Lock className="h-6 w-6 text-[var(--p-accent)]" />
            </div>
            <h3 className="text-lg font-medium text-[var(--p-ink)]">
              Giriş Yapmanız Gerekiyor
            </h3>
            <p className="mt-2 max-w-xs text-sm text-[var(--p-muted)]">
              Sepetinizi görüntülemek, ürün eklemek ve güvenli ödeme yapmak için hesabınıza giriş yapın.
            </p>
            <div className="mt-6 flex w-full max-w-xs flex-col gap-2.5">
              <Link
                href="/auth/login"
                onClick={() => setIsOpen(false)}
                className="btn-step inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--p-accent)] px-4 text-sm font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)]"
              >
                <LogIn className="h-4 w-4" />
                Giriş Yap
              </Link>
              <Link
                href="/auth/register"
                onClick={() => setIsOpen(false)}
                className="btn-step inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[var(--p-border-strong)] bg-[var(--p-bg)] px-4 text-sm font-medium text-[var(--p-ink)]"
              >
                <UserPlus className="h-4 w-4" />
                Hesap Oluştur
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="mb-4 rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-5">
                    <ShoppingBag className="h-9 w-9 text-[var(--p-muted)]" />
                  </div>
                  <p className="text-base font-medium text-[var(--p-ink)]">
                    Sepetiniz şu an boş
                  </p>
                  <p className="mt-1 text-sm text-[var(--p-muted)]">
                    Katalogdan ürün ekleyerek hemen sipariş oluşturabilirsiniz.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex gap-3.5 rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-3.5"
                    >
                      <img
                        src={item.image_url}
                        alt={item.title}
                        className="h-16 w-16 shrink-0 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] object-contain p-1.5"
                      />
                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-medium text-[var(--p-ink)] line-clamp-2">
                            {item.title}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId)}
                            className="text-[var(--p-muted)] transition-colors hover:text-rose-500"
                            aria-label="Ürünü kaldır"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <span className="font-mono-spec text-sm font-semibold text-[var(--p-ink)]">
                            {formatPriceTRY(item.price_cents * item.quantity)}
                          </span>
                          <div className="flex items-center gap-1.5 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] px-1.5 py-1">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              className="rounded p-0.5 text-[var(--p-muted)] hover:text-[var(--p-ink)]"
                              aria-label="Azalt"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="font-mono-spec min-w-[20px] text-center text-xs font-semibold text-[var(--p-ink)]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                              disabled={item.quantity >= item.stock_quantity}
                              className="rounded p-0.5 text-[var(--p-muted)] hover:text-[var(--p-ink)] disabled:opacity-40"
                              aria-label="Artır"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {items.length > 0 && (
              <form
                onSubmit={handleCheckout}
                className="space-y-4 border-t border-[var(--p-border)] bg-[var(--p-surface)] px-6 py-4"
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[var(--p-muted)]">Ara Toplam</span>
                  <span className="font-mono-spec text-lg font-semibold text-[var(--p-ink)]">
                    {formatPriceTRY(subtotalCents)}
                  </span>
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Saved Delivery Address Selector (managed strictly from /profile) */}
                <div className="space-y-2 rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--p-ink)]">
                      <MapPin className="h-3.5 w-3.5 text-[var(--p-accent)]" />
                      <span>Teslimat Adresi</span>
                    </div>
                    <Link
                      href="/profile"
                      onClick={() => setIsOpen(false)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--p-accent)] hover:underline"
                    >
                      <span>Profilde Yönet</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>

                  {addressesLoading ? (
                    <div className="flex items-center gap-2 py-2 text-xs text-[var(--p-muted)]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Kayıtlı adresler yükleniyor...</span>
                    </div>
                  ) : addresses.length === 0 ? (
                    <div className="space-y-2 pt-1 text-xs text-[var(--p-muted)]">
                      <p>Kayıtlı teslimat adresiniz bulunmuyor. Sipariş verebilmek için profilinizden adres ekleyin.</p>
                      <Link
                        href="/profile"
                        onClick={() => setIsOpen(false)}
                        className="btn-step inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--p-border-strong)] bg-[var(--p-surface)] text-xs font-medium text-[var(--p-ink)]"
                      >
                        <MapPin className="h-3.5 w-3.5 text-[var(--p-accent)]" />
                        <span>Profil Sayfasından Adres Ekle</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="max-h-32 space-y-1.5 overflow-y-auto pr-1">
                      {addresses.map((addr) => {
                        const selected = addr.id === selectedAddressId;
                        return (
                          <label
                            key={addr.id}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors ${
                              selected
                                ? 'border-[var(--p-accent)] bg-[var(--p-surface)]'
                                : 'border-[var(--p-border)] bg-[var(--p-surface)] hover:border-[var(--p-border-strong)]'
                            }`}
                          >
                            <input
                              type="radio"
                              name="delivery-address"
                              checked={selected}
                              onChange={() => setSelectedAddressId(addr.id)}
                              className="mt-0.5 accent-[#b11226]"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-[var(--p-ink)]">
                                  {addr.label}
                                </span>
                                {addr.is_default && (
                                  <span className="font-mono-spec rounded bg-[var(--p-accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--p-accent)]">
                                    VARSAYILAN
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-[var(--p-muted)]">
                                {addr.recipient_name} • {addr.address_line}
                                {addr.city ? `, ${addr.city}` : ''}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting || addresses.length === 0 || !selectedAddress}
                  className="btn-step flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--p-accent)] px-4 text-sm font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Ödeme Sayfasına Yönlendiriliyor...
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4" />
                      Güvenli Ödemeye Geç
                    </>
                  )}
                </button>
              </form>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
