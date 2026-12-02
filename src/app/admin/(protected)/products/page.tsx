'use client';

import React, { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  X,
  Check,
  AlertCircle,
  Upload,
} from 'lucide-react';
import { Category, Product } from '@/types/ecommerce';
import { formatPriceTRY } from '@/lib/format';

const IMAGE_PRESETS = [
  { label: 'Gaming Laptop', url: '/ürün1.png' },
  { label: 'Yeşil Sweatshirt', url: '/ürün2.png' },
  { label: 'Palazzo Pantolon', url: '/ürün3.png' },
  { label: 'Akıllı Saat', url: '/ürün4.png' },
  { label: 'Mekanik Klavye', url: '/products/keyboard.svg' },
  { label: 'Stüdyo Kulaklık', url: '/products/headphones.svg' },
  { label: 'Thunderbolt Hub', url: '/products/dock.svg' },
  { label: 'Monitör Işık Barı', url: '/products/lightbar.svg' },
];

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priceTl, setPriceTl] = useState('');
  const [stockQty, setStockQty] = useState('10');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('/products/keyboard.svg');
  const [isActive, setIsActive] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/products');
      const data = (await res.json()) as {
        products?: Product[];
        categories?: Category[];
      };
      setProducts(data.products ?? []);
      setCategories(data.categories ?? []);
      if (!categoryId && data.categories?.[0]) {
        setCategoryId(data.categories[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreateModal = () => {
    setEditingProduct(null);
    setTitle('');
    setCategoryId(categories[0]?.id ?? '');
    setPriceTl('');
    setStockQty('10');
    setDescription('');
    setImageUrl('/products/keyboard.svg');
    setIsActive(true);
    setUploadError(null);
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setTitle(p.title);
    setCategoryId(p.category_id);
    setPriceTl((p.price_cents / 100).toFixed(2));
    setStockQty(String(p.stock_quantity));
    setDescription(p.description);
    setImageUrl(p.image_url);
    setIsActive(p.is_active);
    setUploadError(null);
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });

      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setUploadError(data.error || 'Görsel yüklenemedi.');
      } else {
        setImageUrl(data.url);
      }
    } catch {
      setUploadError('Görsel yüklenirken bağlantı hatası oluştu.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const payload = {
        title,
        category_id: categoryId,
        price_tl: Number(priceTl),
        stock_quantity: Number(stockQty),
        description,
        image_url: imageUrl,
        is_active: isActive,
      };

      const url = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : '/api/admin/products';
      const method = editingProduct ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'İşlem başarısız.' });
      } else {
        setFeedback({
          type: 'ok',
          text: editingProduct ? 'Ürün güncellendi.' : 'Yeni ürün eklendi.',
        });
        setModalOpen(false);
        await loadData();
      }
    } catch {
      setFeedback({ type: 'err', text: 'Sunucu hatası.' });
    } finally {
      setSaving(false);
    }
  };

  const adjustStock = async (id: string, delta: number) => {
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stock_delta: delta }),
    });
    if (res.ok) {
      const data = (await res.json()) as { product: Product };
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, stock_quantity: data.product.stock_quantity } : p))
      );
    }
  };

  const toggleActive = async (p: Product) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !p.is_active }),
    });
    if (res.ok) {
      setProducts((prev) =>
        prev.map((item) => (item.id === p.id ? { ...item, is_active: !p.is_active } : item))
      );
    }
  };

  const handleDelete = async (p: Product) => {
    const res = await fetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
    const data = (await res.json()) as {
      deleted?: boolean;
      deactivated?: boolean;
      message?: string;
      error?: string;
    };
    if (!res.ok) {
      setFeedback({ type: 'err', text: data.error || 'Silinemedi.' });
      return;
    }
    setFeedback({
      type: 'ok',
      text: data.message || 'Ürün silindi.',
    });
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Katalog Yönetimi
          </span>
          <h1 className="mt-1 text-2xl font-extrabold text-zinc-950 dark:text-white sm:text-3xl">
            Ürün ve Stok Yönetimi
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
        >
          <Plus className="h-4 w-4" />
          Yeni Ürün Ekle
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-400/35 dark:bg-rose-500/10 dark:text-rose-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-zinc-700 dark:text-zinc-300">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <div className="glass-panel overflow-hidden rounded-3xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-100/80 text-xs uppercase text-zinc-500 dark:border-white/10 dark:bg-zinc-900/80 dark:text-zinc-400">
                  <th className="px-5 py-3.5">Ürün</th>
                  <th className="px-4 py-3.5">Kategori</th>
                  <th className="px-4 py-3.5">Fiyat</th>
                  <th className="px-4 py-3.5">Stok (Hızlı Güncelle)</th>
                  <th className="px-4 py-3.5">Durum</th>
                  <th className="px-5 py-3.5 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-white/5">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50 dark:hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.image_url}
                          alt={p.title}
                          className="h-11 w-11 shrink-0 rounded-xl border border-zinc-200 bg-zinc-50 object-contain p-1 dark:border-white/10 dark:bg-zinc-950"
                        />
                        <div className="max-w-xs">
                          <div className="font-semibold text-zinc-950 dark:text-white">{p.title}</div>
                          <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                            {p.description}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs text-zinc-600 dark:text-zinc-300">
                      {p.category_name}
                    </td>
                    <td className="px-4 py-4 font-bold text-zinc-950 dark:text-white">
                      {formatPriceTRY(p.price_cents)}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void adjustStock(p.id, -1)}
                          className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs font-bold text-zinc-700 hover:border-zinc-400 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300"
                        >
                          -1
                        </button>
                        <span
                          className={`min-w-[36px] text-center text-xs font-bold ${
                            p.stock_quantity <= 5 ? 'text-amber-600 dark:text-amber-300' : 'text-zinc-950 dark:text-white'
                          }`}
                        >
                          {p.stock_quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => void adjustStock(p.id, 1)}
                          className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs font-bold text-zinc-700 hover:border-zinc-400 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => void adjustStock(p.id, 5)}
                          className="rounded-lg border border-zinc-300 bg-zinc-100 px-2 py-1 text-xs font-bold text-zinc-900 hover:bg-zinc-200 dark:border-white/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
                        >
                          +5
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => void toggleActive(p)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          p.is_active
                            ? 'border border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'border border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-500/30 dark:bg-zinc-800 dark:text-zinc-400'
                        }`}
                      >
                        {p.is_active ? 'Aktif' : 'Pasif'}
                      </button>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="rounded-lg border border-zinc-200 p-2 text-zinc-700 hover:border-zinc-400 hover:text-zinc-950 dark:border-white/15 dark:text-zinc-300 dark:hover:border-white dark:hover:text-white"
                          title="Düzenle"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(p)}
                          className="rounded-lg border border-rose-300 p-2 text-rose-600 hover:bg-rose-50 dark:border-rose-500/25 dark:text-rose-300 dark:hover:bg-rose-500/15"
                          title="Sil / Pasife Al"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="glass-panel-strong w-full max-w-lg rounded-3xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                {editingProduct ? 'Ürünü Düzenle' : 'Yeni Ürün Ekle'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Ürün Başlığı
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Kategori
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Fiyat (TL)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={priceTl}
                    onChange={(e) => setPriceTl(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Stok Adedi
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Görsel Seçimi / URL
                  </label>
                  <select
                    value={
                      IMAGE_PRESETS.some((p) => p.url === imageUrl) ? imageUrl : 'custom'
                    }
                    onChange={(e) => {
                      if (e.target.value !== 'custom') setImageUrl(e.target.value);
                    }}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
                  >
                    {IMAGE_PRESETS.map((preset) => (
                      <option key={preset.url} value={preset.url}>
                        {preset.label}
                      </option>
                    ))}
                    <option value="custom">Özel URL</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-3.5 dark:border-white/10 dark:bg-zinc-900/50">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-white p-1.5 dark:border-white/10 dark:bg-zinc-950">
                      <img
                        src={imageUrl || '/products/keyboard.svg'}
                        alt="Ürün önizleme"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                        Cihazdan Görsel Yükle
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        PNG, JPG, WEBP veya SVG (maks. 5 MB)
                      </p>
                    </div>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200">
                    {uploadingImage ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Yükleniyor...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-3.5 w-3.5" />
                        <span>Dosya Seç</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="sr-only"
                    />
                  </label>
                </div>

                {uploadError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {uploadError}
                  </p>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Görsel Yolu / URL
                  </label>
                  <input
                    type="text"
                    required
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs text-zinc-950 focus:border-zinc-900 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Açıklama
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-zinc-950 dark:accent-white"
                />
                Mağazada Aktif (Satışa Açık)
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-zinc-200 px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/5"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {editingProduct ? 'Güncelle' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
