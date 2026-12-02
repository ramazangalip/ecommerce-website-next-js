'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  ShoppingCart,
  PackageCheck,
  AlertTriangle,
  Lock,
  Rotate3d,
  X,
  ArrowUpRight,
  Layers,
  ShieldCheck,
  Cpu,
} from 'lucide-react';
import { Category, Product } from '@/types/ecommerce';
import { formatPriceTRY } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useCustomer } from '@/context/CustomerContext';
import Geometric3DCanvas from '@/components/Geometric3DCanvas';

interface ProductCatalogProps {
  initialProducts: Product[];
  categories: Category[];
}

function Product3DModal({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const { addItem } = useCart();
  const { customer } = useCustomer();
  const [zoomed, setZoomed] = useState(false);

  const outOfStock = product.stock_quantity <= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${product.title} İnceleme`}
      onClick={onClose}
    >
      <div
        className="surface-card relative w-full max-w-4xl overflow-hidden rounded-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--p-border)] pb-4">
          <div className="font-mono-spec flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[var(--p-muted)]">
            <Rotate3d className="h-4 w-4 text-[var(--p-accent)]" />
            <span>ÜRÜN DETAYI • {product.slug}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="btn-step inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] text-[var(--p-ink)] hover:border-[var(--p-border-strong)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid items-center gap-8 md:grid-cols-12">
          {/* Crisp Studio Frame (no 2D tilt distortion) */}
          <div className="relative flex min-h-[300px] flex-col items-center justify-center overflow-hidden rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-6 md:col-span-6">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              className="flex w-full cursor-zoom-in items-center justify-center"
              aria-label={zoomed ? 'Yakınlaştırmayı kapat' : 'Görseli yakınlaştır'}
            >
              <img
                src={product.image_url}
                alt={product.title}
                className={`max-h-60 w-auto object-contain drop-shadow-[0_18px_24px_rgba(0,0,0,0.22)] transition-transform duration-300 ${
                  zoomed ? 'scale-125 cursor-zoom-out' : 'scale-100'
                }`}
              />
            </button>
            <span className="font-mono-spec mt-4 rounded border border-[var(--p-border)] bg-[var(--p-surface)] px-2.5 py-1 text-[10px] uppercase tracking-wider text-[var(--p-muted)]">
              {zoomed ? 'Küçültmek için tıklayın' : 'Yakınlaştırmak için görsele tıklayın'}
            </span>
          </div>

          {/* Product Details */}
          <div className="space-y-5 md:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-spec rounded border border-[var(--p-border)] bg-[var(--p-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--p-ink)]">
                {product.category_name || 'Donanım'}
              </span>
              <span className="font-mono-spec rounded border border-[var(--p-border)] bg-[var(--p-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--p-muted)]">
                {outOfStock ? 'STOK YOK' : `STOK: ${product.stock_quantity} ADET`}
              </span>
            </div>

            <h3 className="text-2xl font-medium tracking-[-0.02em] text-[var(--p-ink)]">
              {product.title}
            </h3>

            <p className="text-sm leading-relaxed text-[var(--p-muted)]">
              {product.description}
            </p>

            <div className="flex items-baseline justify-between border-y border-[var(--p-border)] py-4">
              <span className="font-mono-spec text-xs uppercase tracking-wider text-[var(--p-muted)]">
                Birim Fiyat
              </span>
              <span className="font-mono-spec text-2xl font-semibold text-[var(--p-ink)]">
                {formatPriceTRY(product.price_cents)}
              </span>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                addItem(product, 1);
                onClose();
              }}
              className="btn-step inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--p-accent)] px-5 text-sm font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>
                {outOfStock
                  ? 'Stok Tükendi'
                  : customer
                    ? 'Sepete Ekle'
                    : 'Giriş Yap & Sepete Ekle'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductCard3D({
  product,
  onInspect,
}: {
  product: Product;
  onInspect: (product: Product) => void;
}) {
  const { addItem } = useCart();
  const { customer } = useCustomer();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, tz: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 7).toFixed(2)),
      ry: Number((x * 7).toFixed(2)),
      tz: 8,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, tz: 0 });
  };

  const outOfStock = product.stock_quantity <= 0;
  const lowStock = product.stock_quantity > 0 && product.stock_quantity <= 5;

  return (
    <article
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(${tilt.tz}px)`,
      }}
      className="preserve-3d surface-card group flex flex-col justify-between rounded-2xl p-5 transition-transform duration-200 ease-out hover:border-[var(--p-border-strong)]"
    >
      <div className="preserve-3d">
        {/* Top Meta Row */}
        <div
          className="mb-3 flex items-center justify-between gap-2"
          style={{ transform: 'translateZ(20px)' }}
        >
          <span className="font-mono-spec rounded border border-[var(--p-border)] bg-[var(--p-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--p-muted)]">
            {product.category_name || 'Donanım'}
          </span>

          {outOfStock ? (
            <span className="font-mono-spec inline-flex items-center gap-1 rounded border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-3 w-3" />
              TÜKENDİ
            </span>
          ) : lowStock ? (
            <span className="font-mono-spec inline-flex items-center gap-1 rounded border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
              SON {product.stock_quantity}
            </span>
          ) : (
            <span className="font-mono-spec inline-flex items-center gap-1 rounded border border-[var(--p-border)] bg-[var(--p-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--p-ink)]">
              <PackageCheck className="h-3 w-3 text-[var(--p-accent)]" />
              STOK {product.stock_quantity}
            </span>
          )}
        </div>

        {/* Crisp Flat Image Bay (no 2D tilt distortion) */}
        <button
          type="button"
          onClick={() => onInspect(product)}
          aria-label={`${product.title} incele`}
          className="relative mb-4 flex h-48 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-4 text-left transition-colors group-hover:border-[var(--p-border-strong)]"
        >
          <img
            src={product.image_url}
            alt={product.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <span className="font-mono-spec absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded border border-[var(--p-border)] bg-[var(--p-surface)] px-2 py-1 text-[10px] font-medium text-[var(--p-ink)] opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            İncele
          </span>
        </button>

        {/* Copy */}
        <div style={{ transform: 'translateZ(14px)' }}>
          <h3 className="text-base font-medium tracking-[-0.015em] text-[var(--p-ink)] line-clamp-2">
            {product.title}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--p-muted)] line-clamp-2">
            {product.description}
          </p>
        </div>
      </div>

      {/* Price & CTA Row */}
      <div
        className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--p-border)] pt-4"
        style={{ transform: 'translateZ(22px)' }}
      >
        <div>
          <span className="font-mono-spec block text-[10px] uppercase tracking-wider text-[var(--p-muted)]">
            Fiyat
          </span>
          <span className="font-mono-spec text-lg font-semibold text-[var(--p-ink)]">
            {formatPriceTRY(product.price_cents)}
          </span>
        </div>

        <button
          type="button"
          disabled={outOfStock}
          onClick={() => addItem(product, 1)}
          className="btn-step inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--p-ink)] px-4 text-xs font-medium text-[var(--p-bg)] hover:bg-[var(--p-accent)] hover:text-[var(--p-accent-ink)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {outOfStock ? (
            <>
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Stok Yok</span>
            </>
          ) : customer ? (
            <>
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Sepete Ekle</span>
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5" />
              <span>Giriş Yap &amp; Al</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}

export default function ProductCatalog({
  initialProducts,
  categories,
}: ProductCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    return initialProducts.filter((p) => {
      const matchCat =
        selectedCategory === 'all' || p.category_slug === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [initialProducts, selectedCategory, searchQuery]);

  return (
    <>
      <section
        id="urunler"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="font-mono-spec text-xs uppercase tracking-[0.14em] text-[var(--p-accent)]">
              Donanım Kataloğu
            </span>
            <h2 className="mt-1.5 text-3xl font-medium tracking-[-0.025em] text-[var(--p-ink)] sm:text-4xl">
              Seçkin Ürün Koleksiyonu
            </h2>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--p-muted)]" />
            <input
              type="text"
              aria-label="Ürün veya kategori ara"
              placeholder="Ürün veya özellik ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-11 w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] pl-10 pr-4 text-sm text-[var(--p-ink)] placeholder-[var(--p-muted)] focus:border-[var(--p-ink)] focus:outline-none"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mb-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`btn-step h-10 rounded-lg px-4 text-xs font-medium transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[var(--p-ink)] text-[var(--p-bg)]'
                : 'border border-[var(--p-border)] bg-[var(--p-surface)] text-[var(--p-muted)] hover:border-[var(--p-border-strong)] hover:text-[var(--p-ink)]'
            }`}
          >
            Tümü ({initialProducts.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`btn-step h-10 rounded-lg px-4 text-xs font-medium transition-colors ${
                selectedCategory === cat.slug
                  ? 'bg-[var(--p-ink)] text-[var(--p-bg)]'
                  : 'border border-[var(--p-border)] bg-[var(--p-surface)] text-[var(--p-muted)] hover:border-[var(--p-border-strong)] hover:text-[var(--p-ink)]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* 3D Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="surface-card rounded-2xl p-12 text-center">
            <p className="text-base font-medium text-[var(--p-ink)]">
              Aramanızla eşleşen aktif ürün bulunamadı.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard3D
                key={product.id}
                product={product}
                onInspect={setInspectedProduct}
              />
            ))}
          </div>
        )}
      </section>

      {/* Dealt Rhythm: "brand-band" + Live 3D Gyroscope Rings + 3D Layered Cards */}
      <section className="relative overflow-hidden border-y border-[var(--p-border)] bg-[#b11226] px-4 py-16 text-white sm:px-6 lg:px-8">
        <Geometric3DCanvas
          variant="gyro"
          accentOnly
          className="absolute -left-12 top-1/2 z-0 h-80 w-80 -translate-y-1/2 opacity-60"
        />
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <span className="font-mono-spec text-xs uppercase tracking-[0.14em] text-white/75">
              Mühendislik Standardı
            </span>
            <h2 className="text-3xl font-medium leading-tight tracking-[-0.025em] text-white sm:text-4xl">
              Her katmanda şeffaf stok ve donanım güvencesi.
            </h2>
            <p className="text-sm leading-relaxed text-white/85">
              Sipariş anında veritabanı stok kilitlemesi, Stripe onaylı ödeme
              akışı ve aynı gün lojistik çıkışı tek bir mimaride birleşir.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
            <div className="preserve-3d rounded-2xl border border-white/20 bg-black/20 p-5 backdrop-blur-sm transition-transform duration-300 hover:[transform:perspective(900px)_rotateX(5deg)_rotateY(-5deg)_translateY(-4px)]">
              <Cpu className="h-5 w-5 text-white" />
              <h3 className="mt-3 text-base font-medium text-white">
                Seçkin Donanım
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-white/80">
                Test edilmiş geliştirici ekipmanları ve akıllı giyilebilir cihazlar.
              </p>
            </div>
            <div className="preserve-3d rounded-2xl border border-white/20 bg-black/20 p-5 backdrop-blur-sm transition-transform duration-300 hover:[transform:perspective(900px)_rotateX(5deg)_rotateY(0deg)_translateY(-4px)]">
              <ShieldCheck className="h-5 w-5 text-white" />
              <h3 className="mt-3 text-base font-medium text-white">
                Stripe Ödeme
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-white/80">
                256-bit SSL korumalı, webhook doğrulamalı güvenli tahsilat.
              </p>
            </div>
            <div className="preserve-3d rounded-2xl border border-white/20 bg-black/20 p-5 backdrop-blur-sm transition-transform duration-300 hover:[transform:perspective(900px)_rotateX(5deg)_rotateY(5deg)_translateY(-4px)]">
              <Layers className="h-5 w-5 text-white" />
              <h3 className="mt-3 text-base font-medium text-white">
                e-Fatura &amp; Takip
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-white/80">
                Her sipariş için anında indirilebilir PDF e-Fatura ve canlı stok.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Dealt Close: "close-type" */}
      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-2xl border border-[var(--p-border)] bg-[var(--p-surface)] p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-2xl font-medium tracking-[-0.02em] text-[var(--p-ink)] sm:text-3xl">
              Çalışma masanızı yükseltmeye hazır mısınız?
            </h2>
            <p className="mt-1.5 text-sm text-[var(--p-muted)]">
              Tüm ürünlerde anlık stok ve 24 saatte kargo garantisi.
            </p>
          </div>
          <a
            href="#vitrin"
            className="btn-step inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-[var(--p-ink)] px-6 text-sm font-medium text-[var(--p-bg)] hover:bg-[var(--p-accent)] hover:text-[var(--p-accent-ink)]"
          >
            <span>3B Vitrine Dön</span>
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      {inspectedProduct && (
        <Product3DModal
          product={inspectedProduct}
          onClose={() => setInspectedProduct(null)}
        />
      )}
    </>
  );
}
