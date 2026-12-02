'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowDownRight,
  Box,
  CheckCircle2,
  Rotate3d,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import { Product } from '@/types/ecommerce';
import { formatPriceTRY } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useCustomer } from '@/context/CustomerContext';
import Geometric3DCanvas from '@/components/Geometric3DCanvas';

interface Hero3DProps {
  featuredProducts: Product[];
  totalProductCount?: number;
}

function OdometerMetric({
  value,
  suffix,
  label,
  detail,
}: {
  value: number;
  suffix?: string;
  label: string;
  detail: string;
}) {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const [hasRolled, setHasRolled] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || hasRolled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayValue(value);
      setHasRolled(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        setHasRolled(true);
        const start = Math.max(0, value - Math.min(18, value));
        const obj = { n: start };
        gsap.to(obj, {
          n: value,
          duration: 1.05,
          ease: 'power3.out',
          onUpdate: () => setDisplayValue(Math.round(obj.n)),
        });
        observer.disconnect();
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [value, hasRolled]);

  return (
    <div
      ref={ref}
      className="preserve-3d surface-card group relative rounded-2xl p-6 transition-transform duration-300 hover:[transform:perspective(900px)_rotateX(4deg)_rotateY(-4deg)_translateY(-4px)]"
    >
      <div
        className="font-mono-spec flex items-baseline gap-1 text-3xl font-medium tracking-tight text-[var(--p-ink)] sm:text-4xl"
        style={{ transform: 'translateZ(22px)' }}
      >
        <span className="tabular-nums">{displayValue}</span>
        {suffix && <span className="text-xl text-[var(--p-accent)]">{suffix}</span>}
      </div>
      <div
        className="mt-2 text-sm font-medium text-[var(--p-ink)]"
        style={{ transform: 'translateZ(14px)' }}
      >
        {label}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-[var(--p-muted)]">{detail}</p>
    </div>
  );
}

export default function Hero3D({
  featuredProducts,
  totalProductCount = featuredProducts.length,
}: Hero3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [stageTilt, setStageTilt] = useState({ rx: 3, ry: -4 });
  const { addItem } = useCart();
  const { customer } = useCustomer();

  const activeProduct = featuredProducts[activeIndex] ?? featuredProducts[0];

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setStageTilt({
      rx: 3 - y * 6,
      ry: -4 + x * 8,
    });
  };

  const handleStagePointerLeave = () => {
    setStageTilt({ rx: 3, ry: -4 });
  };

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-enter', {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="vitrin"
      ref={containerRef}
      className="relative overflow-hidden border-b border-[var(--p-border)] px-4 pb-16 pt-10 sm:px-6 lg:px-8 lg:pt-14"
    >
      <div className="mx-auto max-w-7xl">
        {/* Dealt "product" Hero Head Row: H1 cols 1-7, Lead & CTA cols 8-12 */}
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="hero-enter lg:col-span-7">
            <div className="font-mono-spec mb-4 inline-flex items-center gap-2 rounded-md border border-[var(--p-border)] bg-[var(--p-surface)] px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-[var(--p-muted)]">
              <span className="h-2 w-2 rounded-full bg-[var(--p-accent)]" />
              <span>VisionDevStudio • 3B Donanım Vitrini</span>
            </div>
            <h1 className="text-4xl font-medium leading-[1.03] tracking-[-0.035em] text-[var(--p-ink)] sm:text-5xl lg:text-[64px]">
              Geliştirici donanımları
              <span className="block text-[var(--p-muted)]">ve akıllı cihazlar.</span>
            </h1>
          </div>

          <div className="hero-enter space-y-5 lg:col-span-5">
            <p className="text-base leading-relaxed text-[var(--p-muted)]">
              Mekanik klavyelerden akıllı giyilebilir ekipmanlara kadar seçkin
              donanımları 3B mekansal sahnede inceleyin, anlık stok ve Stripe
              güvencesiyle sipariş verin.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#urunler"
                className="btn-step inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--p-accent)] px-6 text-sm font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)]"
              >
                <span>Kataloğu İncele</span>
                <ArrowDownRight className="h-4 w-4" />
              </a>
              <a
                href="#ozellikler"
                className="btn-step inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--p-border-strong)] bg-[var(--p-surface)] px-5 text-sm font-medium text-[var(--p-ink)] hover:border-[var(--p-ink)]"
              >
                <Rotate3d className="h-4 w-4 text-[var(--p-accent)]" />
                <span>Teknik Standartlar</span>
              </a>
            </div>
          </div>
        </div>

        {/* Full-Width 3D Spatial Architecture Stage */}
        <div
          onPointerMove={handleStagePointerMove}
          onPointerLeave={handleStagePointerLeave}
          className="hero-enter perspective-1400 relative mt-10 overflow-hidden rounded-2xl border border-[var(--p-border)] bg-[var(--p-surface)] p-5 shadow-[var(--p-shadow-stage)] sm:p-8 lg:p-10"
        >
          {/* Tilted 3D Architectural Grid Floor */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 bottom-4 top-16 overflow-hidden rounded-xl opacity-50"
          >
            <div
              className="stage-grid-3d h-full w-full"
              style={{
                transform: 'perspective(900px) rotateX(64deg) scale(1.3)',
                transformOrigin: 'center bottom',
              }}
            />
          </div>

          {/* Live 3D Geodesic Icosahedron Sculpture */}
          <Geometric3DCanvas
            variant="icosahedron"
            className="absolute -right-10 -top-6 z-0 h-72 w-72 opacity-85 sm:h-96 sm:w-96"
          />

          {/* Stage Top Bar */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--p-border)] pb-4">
            <div className="font-mono-spec flex items-center gap-2 text-xs text-[var(--p-muted)]">
              <Box className="h-4 w-4 text-[var(--p-accent)]" />
              <span>3B MEKANSAL SAHNE • SEÇKİN ÜRÜNLER</span>
            </div>

            {featuredProducts.length > 1 && (
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Vitrin ürünleri">
                {featuredProducts.slice(0, 3).map((prod, idx) => (
                  <button
                    key={prod.id}
                    type="button"
                    role="tab"
                    aria-selected={activeIndex === idx}
                    onClick={() => setActiveIndex(idx)}
                    className={`font-mono-spec btn-step h-8 rounded-md px-3 text-xs font-medium transition-colors ${
                      activeIndex === idx
                        ? 'bg-[var(--p-ink)] text-[var(--p-bg)]'
                        : 'border border-[var(--p-border)] bg-[var(--p-bg)] text-[var(--p-muted)] hover:text-[var(--p-ink)]'
                    }`}
                  >
                    0{idx + 1}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 3D Architectural Stage Body (2D image stays flat & upright inside a 3D-layered podium) */}
          {activeProduct ? (
            <div
              className="preserve-3d relative z-10 mt-8 grid items-center gap-8 transition-transform duration-300 ease-out lg:grid-cols-12"
              style={{
                transform: `rotateX(${stageTilt.rx}deg) rotateY(${stageTilt.ry}deg)`,
              }}
            >
              {/* Left: 3D Layered Podium + Upright Product Image */}
              <div className="preserve-3d relative flex min-h-[300px] items-center justify-center lg:col-span-7">
                {/* 3D Depth Base Plinth */}
                <div
                  aria-hidden="true"
                  className="absolute inset-6 rounded-2xl border border-[var(--p-border)] bg-[var(--p-bg)]"
                  style={{ transform: 'translateZ(-24px)' }}
                />

                <div
                  className="preserve-3d group relative flex h-[300px] w-full max-w-[500px] items-center justify-center overflow-hidden rounded-2xl border border-[var(--p-border-strong)] bg-[var(--p-bg)] p-8 shadow-2xl sm:h-[340px]"
                  style={{ transform: 'translateZ(20px)' }}
                >
                  <img
                    src={activeProduct.image_url}
                    alt={activeProduct.title}
                    className="max-h-[240px] w-auto object-contain drop-shadow-[0_20px_26px_rgba(0,0,0,0.24)] transition-transform duration-300 group-hover:scale-[1.03] sm:max-h-[275px]"
                  />

                  <div
                    className="font-mono-spec absolute left-4 top-4 rounded border border-[var(--p-border)] bg-[var(--p-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--p-ink)] shadow-md"
                    style={{ transform: 'translateZ(36px)' }}
                  >
                    {activeProduct.category_name || 'Donanım'}
                  </div>

                  <div
                    className="font-mono-spec absolute bottom-4 right-4 flex items-center gap-1.5 rounded border border-[var(--p-border)] bg-[var(--p-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--p-ink)] shadow-md"
                    style={{ transform: 'translateZ(42px)' }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--p-accent)]" />
                    <span>STOK: {activeProduct.stock_quantity}</span>
                  </div>
                </div>
              </div>

              {/* Right: Elevated 3D Spec & Purchase Panel */}
              <div
                className="preserve-3d space-y-5 rounded-2xl border border-[var(--p-border)] bg-[var(--p-bg)] p-6 shadow-xl lg:col-span-5"
                style={{ transform: 'translateZ(32px)' }}
              >
                <div className="font-mono-spec flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-[var(--p-muted)]">
                  <span>SKU / {activeProduct.slug}</span>
                  <span className="text-[var(--p-accent)]">ÖNE ÇIKAN</span>
                </div>

                <h2 className="text-2xl font-medium tracking-[-0.02em] text-[var(--p-ink)]">
                  {activeProduct.title}
                </h2>

                <p className="text-sm leading-relaxed text-[var(--p-muted)] line-clamp-3">
                  {activeProduct.description}
                </p>

                <div className="flex items-baseline justify-between border-y border-[var(--p-border)] py-4">
                  <span className="font-mono-spec text-xs uppercase tracking-wider text-[var(--p-muted)]">
                    KDV Dahil Fiyat
                  </span>
                  <span className="font-mono-spec text-2xl font-semibold text-[var(--p-ink)]">
                    {formatPriceTRY(activeProduct.price_cents)}
                  </span>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    disabled={activeProduct.stock_quantity <= 0}
                    onClick={() => addItem(activeProduct, 1)}
                    className="btn-step inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--p-accent)] px-5 text-sm font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span>
                      {activeProduct.stock_quantity <= 0
                        ? 'Stok Tükendi'
                        : customer
                          ? 'Sepete Ekle'
                          : 'Giriş Yap & Al'}
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs text-[var(--p-muted)]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--p-accent)]" />
                  <span>Resmi distribütör garantisi ve aynı gün onaylı stok çıkışı.</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative z-10 py-16 text-center text-sm text-[var(--p-muted)]">
              Vitrin ürünleri yükleniyor.
            </div>
          )}
        </div>

        {/* Dealt Moment: counter-rolls (3D Odometer Proof Strip) */}
        <div
          id="ozellikler"
          className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <OdometerMetric
            value={24}
            suffix="sa"
            label="Kargo Çıkışı"
            detail="Stoklu tüm siparişler 24 saat içinde kargoya teslim edilir."
          />
          <OdometerMetric
            value={256}
            suffix="bit"
            label="Stripe & SSL Güvenliği"
            detail="Ödeme işlemleri uçtan uca şifreli oturumlarla korunur."
          />
          <OdometerMetric
            value={100}
            suffix="%"
            label="Orijinal Donanım"
            detail="Yetkili distribütör faturalı ve resmi garantili ürünler."
          />
          <OdometerMetric
            value={totalProductCount}
            suffix="+"
            label="Aktif Katalog Ürünü"
            detail="Anlık veritabanı stok senkronizasyonuyla doğrulanmış adetler."
          />
        </div>
      </div>
    </section>
  );
}
