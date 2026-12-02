'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  User,
  Package,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  KeyRound,
  MapPin,
  Plus,
  Pencil,
  Trash2,
  FileText,
  X,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useCustomer } from '@/context/CustomerContext';
import { CustomerAddress, Order } from '@/types/ecommerce';
import { formatDateTR, formatPriceTRY, ORDER_STATUS_META } from '@/lib/format';

export default function CustomerProfilePage() {
  const router = useRouter();
  const { customer, loading: authLoading, refreshCustomer, logout } = useCustomer();

  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Address CRUD state
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(null);
  const [addrLabel, setAddrLabel] = useState('Ev');
  const [addrRecipient, setAddrRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrDefault, setAddrDefault] = useState(false);
  const [addrSaving, setAddrSaving] = useState(false);
  const [addrFeedback, setAddrFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const loadAddresses = async () => {
    const res = await fetch('/api/profile/addresses', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { addresses?: CustomerAddress[] };
      setAddresses(data.addresses ?? []);
    }
  };

  useEffect(() => {
    const loadProfileAndOrders = async () => {
      setOrdersLoading(true);
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        const data = (await res.json()) as {
          customer: typeof customer;
          orders?: Order[];
        };
        if (!data.customer) {
          router.push('/auth/login?next=%2Fprofile');
          return;
        }
        setFullName(data.customer.full_name);
        setPhone(data.customer.phone || '');
        setOrders(data.orders ?? []);
        await loadAddresses();
      } finally {
        setOrdersLoading(false);
      }
    };

    if (!authLoading) {
      if (!customer) {
        router.push('/auth/login?next=%2Fprofile');
      } else {
        void loadProfileAndOrders();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Profil güncellenemedi.' });
      } else {
        setFeedback({ type: 'ok', text: 'Profil bilgileriniz güncellendi.' });
        setCurrentPassword('');
        setNewPassword('');
        await refreshCustomer();
      }
    } catch {
      setFeedback({ type: 'err', text: 'Sunucu hatası.' });
    } finally {
      setSaving(false);
    }
  };

  const openNewAddressForm = () => {
    setEditingAddress(null);
    setAddrLabel('Ev');
    setAddrRecipient(fullName || customer?.full_name || '');
    setAddrPhone(phone || customer?.phone || '');
    setAddrLine('');
    setAddrCity('');
    setAddrDefault(addresses.length === 0);
    setAddrFeedback(null);
    setAddressFormOpen(true);
  };

  const openEditAddressForm = (addr: CustomerAddress) => {
    setEditingAddress(addr);
    setAddrLabel(addr.label);
    setAddrRecipient(addr.recipient_name);
    setAddrPhone(addr.phone);
    setAddrLine(addr.address_line);
    setAddrCity(addr.city);
    setAddrDefault(addr.is_default);
    setAddrFeedback(null);
    setAddressFormOpen(true);
  };

  const handleAddressSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrSaving(true);
    setAddrFeedback(null);

    try {
      const method = editingAddress ? 'PATCH' : 'POST';
      const res = await fetch('/api/profile/addresses', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingAddress ? { id: editingAddress.id } : {}),
          label: addrLabel,
          recipientName: addrRecipient,
          phone: addrPhone,
          addressLine: addrLine,
          city: addrCity,
          isDefault: addrDefault,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAddrFeedback({ type: 'err', text: data.error || 'Adres kaydedilemedi.' });
      } else {
        setAddrFeedback({
          type: 'ok',
          text: editingAddress ? 'Teslimat adresi güncellendi.' : 'Yeni teslimat adresi eklendi.',
        });
        setAddressFormOpen(false);
        await loadAddresses();
        await refreshCustomer();
      }
    } catch {
      setAddrFeedback({ type: 'err', text: 'Sunucu hatası.' });
    } finally {
      setAddrSaving(false);
    }
  };

  const handleAddressDelete = async (id: string) => {
    setAddrFeedback(null);
    const res = await fetch(`/api/profile/addresses?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setAddrFeedback({ type: 'ok', text: 'Adres silindi.' });
      await loadAddresses();
      await refreshCustomer();
    } else {
      setAddrFeedback({ type: 'err', text: 'Adres silinemedi.' });
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    setAddrFeedback(null);
    const res = await fetch('/api/profile/addresses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isDefault: true }),
    });
    if (res.ok) {
      await loadAddresses();
      await refreshCustomer();
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push('/');
    router.refresh();
  };

  if (authLoading || ordersLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--p-bg)]">
        <Navbar />
        <div className="flex flex-1 items-center justify-center text-[var(--p-ink)]">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--p-bg)] text-[var(--p-ink)]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--p-border)] pb-6">
          <div>
            <span className="font-mono-spec text-xs uppercase tracking-[0.14em] text-[var(--p-accent)]">
              Müşteri Hesabı
            </span>
            <h1 className="mt-1 text-3xl font-medium tracking-[-0.025em] text-[var(--p-ink)]">
              Hoş Geldiniz, {customer?.full_name}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="btn-step inline-flex h-10 items-center gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 text-xs font-medium text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
            Çıkış Yap
          </button>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Column: Account Info + Delivery Addresses */}
          <div className="space-y-6 lg:col-span-5">
            {/* Profile Info Card */}
            <div className="surface-card rounded-2xl p-6">
              <div className="mb-5 flex items-center gap-2.5">
                <User className="h-5 w-5 text-[var(--p-accent)]" />
                <h2 className="text-lg font-medium tracking-[-0.015em]">
                  Hesap Bilgileri
                </h2>
              </div>

              {feedback && (
                <div
                  className={`mb-4 flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                    feedback.type === 'ok'
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200'
                      : 'border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-200'
                  }`}
                >
                  {feedback.type === 'ok' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              <form onSubmit={handleProfileSave} className="space-y-4">
                <div>
                  <label className="font-mono-spec mb-1 block text-[11px] uppercase tracking-wider text-[var(--p-muted)]">
                    E-posta
                  </label>
                  <input
                    type="email"
                    disabled
                    value={customer?.email ?? ''}
                    className="h-10 w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-3.5 text-sm text-[var(--p-muted)]"
                  />
                </div>

                <div>
                  <label className="font-mono-spec mb-1 block text-[11px] uppercase tracking-wider text-[var(--p-muted)]">
                    Ad Soyad
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-3.5 text-sm text-[var(--p-ink)] focus:border-[var(--p-ink)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-mono-spec mb-1 block text-[11px] uppercase tracking-wider text-[var(--p-muted)]">
                    Telefon
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-3.5 text-sm text-[var(--p-ink)] focus:border-[var(--p-ink)] focus:outline-none"
                  />
                </div>

                <div className="border-t border-[var(--p-border)] pt-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[var(--p-ink)]">
                    <KeyRound className="h-3.5 w-3.5 text-[var(--p-accent)]" />
                    <span>Şifre Değiştir (Opsiyonel)</span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="password"
                      placeholder="Mevcut Şifre"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-3 text-xs text-[var(--p-ink)] focus:border-[var(--p-ink)] focus:outline-none"
                    />
                    <input
                      type="password"
                      minLength={6}
                      placeholder="Yeni Şifre"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-3 text-xs text-[var(--p-ink)] focus:border-[var(--p-ink)] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="btn-step flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--p-ink)] px-4 text-sm font-medium text-[var(--p-bg)] hover:bg-[var(--p-accent)] hover:text-[var(--p-accent-ink)] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Bilgileri Kaydet
                </button>
              </form>
            </div>

            {/* Delivery Addresses Card */}
            <div className="surface-card rounded-2xl p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-[var(--p-accent)]" />
                  <h2 className="text-lg font-medium tracking-[-0.015em]">
                    Teslimat Adreslerim
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={openNewAddressForm}
                  className="btn-step inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--p-accent)] px-3 text-xs font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Yeni Adres
                </button>
              </div>

              {addrFeedback && (
                <div
                  className={`mb-4 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                    addrFeedback.type === 'ok'
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200'
                      : 'border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-200'
                  }`}
                >
                  <span>{addrFeedback.text}</span>
                </div>
              )}

              {addressFormOpen && (
                <form
                  onSubmit={handleAddressSave}
                  className="mb-5 space-y-3 rounded-xl border border-[var(--p-border-strong)] bg-[var(--p-bg)] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--p-ink)]">
                      {editingAddress ? 'Adresi Düzenle' : 'Yeni Teslimat Adresi'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAddressFormOpen(false)}
                      className="text-[var(--p-muted)] hover:text-[var(--p-ink)]"
                      aria-label="Formu kapat"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      placeholder="Başlık (Ev, İş vb.)"
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      className="h-9 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] px-3 text-xs text-[var(--p-ink)] focus:border-[var(--p-ink)] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Alıcı Adı Soyadı"
                      value={addrRecipient}
                      onChange={(e) => setAddrRecipient(e.target.value)}
                      className="h-9 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] px-3 text-xs text-[var(--p-ink)] focus:border-[var(--p-ink)] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="tel"
                      placeholder="Telefon"
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      className="h-9 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] px-3 text-xs text-[var(--p-ink)] focus:border-[var(--p-ink)] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="İlçe / İl"
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      className="h-9 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] px-3 text-xs text-[var(--p-ink)] focus:border-[var(--p-ink)] focus:outline-none"
                    />
                  </div>

                  <textarea
                    required
                    rows={2}
                    placeholder="Açık Adres (Mahalle, Cadde/Sokak, Bina/Daire No)"
                    value={addrLine}
                    onChange={(e) => setAddrLine(e.target.value)}
                    className="w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] px-3 py-2 text-xs text-[var(--p-ink)] focus:border-[var(--p-ink)] focus:outline-none"
                  />

                  <label className="flex items-center gap-2 text-xs text-[var(--p-muted)]">
                    <input
                      type="checkbox"
                      checked={addrDefault}
                      onChange={(e) => setAddrDefault(e.target.checked)}
                      className="accent-[#b11226]"
                    />
                    Varsayılan teslimat adresi olarak ayarla
                  </label>

                  <button
                    type="submit"
                    disabled={addrSaving}
                    className="btn-step flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[var(--p-accent)] text-xs font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)] disabled:opacity-60"
                  >
                    {addrSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {editingAddress ? 'Adresi Güncelle' : 'Adresi Kaydet'}
                  </button>
                </form>
              )}

              {addresses.length === 0 ? (
                <div className="rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-6 text-center text-xs text-[var(--p-muted)]">
                  Henüz kayıtlı teslimat adresiniz yok. Sipariş verebilmek için yukarıdan yeni adres ekleyin.
                </div>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-[var(--p-ink)]">
                              {addr.label}
                            </span>
                            {addr.is_default && (
                              <span className="font-mono-spec rounded bg-[var(--p-accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--p-accent)]">
                                VARSAYILAN
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs font-medium text-[var(--p-ink)]">
                            {addr.recipient_name} {addr.phone ? `• ${addr.phone}` : ''}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--p-muted)]">
                            {addr.address_line}
                            {addr.city ? `, ${addr.city}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditAddressForm(addr)}
                            title="Düzenle"
                            aria-label={`${addr.label} adresini düzenle`}
                            className="rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] p-1.5 text-[var(--p-muted)] hover:text-[var(--p-ink)]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleAddressDelete(addr.id)}
                            title="Sil"
                            aria-label={`${addr.label} adresini sil`}
                            className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-500 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {!addr.is_default && (
                        <button
                          type="button"
                          onClick={() => void handleSetDefaultAddress(addr.id)}
                          className="mt-2.5 text-[11px] font-medium text-[var(--p-accent)] hover:underline"
                        >
                          Varsayılan Yap
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Customer Orders + PDF e-Invoice */}
          <div className="surface-card rounded-2xl p-6 lg:col-span-7">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Package className="h-5 w-5 text-[var(--p-accent)]" />
                <h2 className="text-lg font-medium tracking-[-0.015em]">
                  Sipariş Geçmişim ({orders.length})
                </h2>
              </div>
              <Link
                href="/#urunler"
                className="text-xs font-medium text-[var(--p-accent)] hover:underline"
              >
                Alışverişe Devam Et →
              </Link>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-10 text-center">
                <p className="text-sm font-medium text-[var(--p-ink)]">
                  Henüz bir siparişiniz bulunmuyor.
                </p>
                <p className="mt-1 text-xs text-[var(--p-muted)]">
                  Sepetinize ürün ekleyip güvenli ödeme ile ilk siparişinizi oluşturabilirsiniz.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];
                  return (
                    <div
                      key={order.id}
                      className="rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--p-border)] pb-3">
                        <div>
                          <span className="font-mono-spec text-xs font-semibold text-[var(--p-ink)]">
                            {order.order_number}
                          </span>
                          <span className="ml-3 text-xs text-[var(--p-muted)]">
                            {formatDateTR(order.created_at)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-spec text-[10px] uppercase tracking-[0.1em] text-[var(--p-muted)]">
                            Sipariş durumu
                          </span>
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          <a
                            href={`/api/orders/${order.id}/invoice`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-step inline-flex items-center gap-1.5 rounded-lg border border-[var(--p-border-strong)] bg-[var(--p-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)] hover:text-[var(--p-accent)]"
                          >
                            <FileText className="h-3.5 w-3.5 text-[var(--p-accent)]" />
                            <span>e-Fatura (PDF)</span>
                          </a>
                        </div>
                      </div>

                      <div className="mt-3 space-y-1.5">
                        {order.items?.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between text-xs text-[var(--p-muted)]"
                          >
                            <span>
                              {item.product_title_snapshot} × {item.quantity}
                            </span>
                            <span className="font-mono-spec font-semibold text-[var(--p-ink)]">
                              {formatPriceTRY(item.unit_price_cents * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-[var(--p-border)] pt-2.5 text-xs">
                        <span className="truncate text-[var(--p-muted)]">
                          {order.shipping_address}
                        </span>
                        <span className="font-mono-spec ml-4 shrink-0 text-sm font-semibold text-[var(--p-ink)]">
                          {formatPriceTRY(order.total_cents)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
