'use client';

import React, { useEffect, useState } from 'react';
import { Bot, RefreshCw, Loader2, BarChart3, FileText } from 'lucide-react';
import { formatPriceTRY } from '@/lib/format';

export interface StockProductMetric {
  id: string;
  title: string;
  categoryName: string;
  priceCents: number;
  stockQuantity: number;
  isActive: boolean;
}

interface CategoryMetric {
  category: string;
  totalStock: number;
  productCount: number;
  criticalCount: number;
}

interface StockMetrics {
  totalProducts: number;
  totalUnits: number;
  totalInventoryValueCents: number;
  outOfStockCount: number;
  criticalCount: number;
  healthyCount: number;
}

interface AdminAiStockPanelProps {
  initialProducts: StockProductMetric[];
}

export default function AdminAiStockPanel({
  initialProducts,
}: AdminAiStockPanelProps) {
  const [summaryText, setSummaryText] = useState<string>('');
  const [loadingAi, setLoadingAi] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);

  const products = initialProducts;

  const metrics: StockMetrics = {
    totalProducts: products.length,
    totalUnits: products.reduce((s, p) => s + p.stockQuantity, 0),
    totalInventoryValueCents: products.reduce(
      (s, p) => s + p.stockQuantity * p.priceCents,
      0
    ),
    outOfStockCount: products.filter((p) => p.stockQuantity === 0).length,
    criticalCount: products.filter((p) => p.stockQuantity > 0 && p.stockQuantity <= 5)
      .length,
    healthyCount: products.filter((p) => p.stockQuantity > 5).length,
  };

  const categoryMap = new Map<string, CategoryMetric>();
  for (const p of products) {
    const entry = categoryMap.get(p.categoryName) ?? {
      category: p.categoryName,
      totalStock: 0,
      productCount: 0,
      criticalCount: 0,
    };
    entry.totalStock += p.stockQuantity;
    entry.productCount += 1;
    if (p.stockQuantity <= 5) entry.criticalCount += 1;
    categoryMap.set(p.categoryName, entry);
  }
  const categories = Array.from(categoryMap.values()).sort(
    (a, b) => b.totalStock - a.totalStock
  );

  const fetchAiReport = async () => {
    setLoadingAi(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/ai-stock-report', { cache: 'no-store' });
      const data = (await res.json()) as {
        summaryText?: string;
        generatedAt?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'YZ stok raporu alınamadı.');
      } else {
        setSummaryText(data.summaryText || '');
        setGeneratedAt(data.generatedAt || null);
      }
    } catch {
      setError('YZ servisine bağlanılamadı.');
    } finally {
      setLoadingAi(false);
    }
  };

  useEffect(() => {
    void fetchAiReport();
  }, []);

  // SVG Donut calculations
  const totalCount = Math.max(1, metrics.totalProducts);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const outPct = metrics.outOfStockCount / totalCount;
  const critPct = metrics.criticalCount / totalCount;
  const healthyPct = metrics.healthyCount / totalCount;

  const outLen = outPct * circumference;
  const critLen = critPct * circumference;
  const healthyLen = healthyPct * circumference;

  const maxCatStock = Math.max(1, ...categories.map((c) => c.totalStock));
  const maxProdStock = Math.max(1, ...products.map((p) => p.stockQuantity));

  return (
    <section className="surface-card rounded-2xl p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--p-border)] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--p-accent)] text-[var(--p-accent-ink)]">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-medium tracking-[-0.015em] text-[var(--p-ink)]">
              YZ Stok Analizi ve Grafiksel Durum
            </h2>
            <p className="font-mono-spec text-[11px] uppercase tracking-wider text-[var(--p-muted)]">
              Toplam {metrics.totalUnits} adet stok • Envanter:{' '}
              {formatPriceTRY(metrics.totalInventoryValueCents)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void fetchAiReport()}
          disabled={loadingAi}
          className="btn-step inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--p-border-strong)] bg-[var(--p-bg)] px-3.5 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-ink)] disabled:opacity-60"
        >
          {loadingAi ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--p-accent)]" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5 text-[var(--p-accent)]" />
          )}
          <span>YZ Raporunu Yenile</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Graphical Stock Charts */}
        <div className="space-y-6 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Donut Chart: Stock Health */}
            <div className="rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-4">
              <h3 className="font-mono-spec mb-3 text-xs font-medium uppercase tracking-wider text-[var(--p-muted)]">
                Stok Sağlığı Dağılımı
              </h3>
              <div className="flex items-center gap-4">
                <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0 -rotate-90">
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke="var(--p-border)"
                    strokeWidth="14"
                  />
                  {healthyLen > 0 && (
                    <circle
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="none"
                      stroke="#16a34a"
                      strokeWidth="14"
                      strokeDasharray={`${healthyLen} ${circumference}`}
                      strokeDashoffset={0}
                    />
                  )}
                  {critLen > 0 && (
                    <circle
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="none"
                      stroke="#d97706"
                      strokeWidth="14"
                      strokeDasharray={`${critLen} ${circumference}`}
                      strokeDashoffset={-healthyLen}
                    />
                  )}
                  {outLen > 0 && (
                    <circle
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="none"
                      stroke="#b11226"
                      strokeWidth="14"
                      strokeDasharray={`${outLen} ${circumference}`}
                      strokeDashoffset={-(healthyLen + critLen)}
                    />
                  )}
                </svg>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#16a34a]" />
                    <span className="text-[var(--p-muted)]">Sağlıklı (&gt;5):</span>
                    <span className="font-mono-spec font-semibold text-[var(--p-ink)]">
                      {metrics.healthyCount}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#d97706]" />
                    <span className="text-[var(--p-muted)]">Kritik (1–5):</span>
                    <span className="font-mono-spec font-semibold text-[var(--p-ink)]">
                      {metrics.criticalCount}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#b11226]" />
                    <span className="text-[var(--p-muted)]">Tükendi (0):</span>
                    <span className="font-mono-spec font-semibold text-[var(--p-ink)]">
                      {metrics.outOfStockCount}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Category Bar Chart */}
            <div className="rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-4">
              <h3 className="font-mono-spec mb-3 text-xs font-medium uppercase tracking-wider text-[var(--p-muted)]">
                Kategori Bazlı Stok Adedi
              </h3>
              <div className="space-y-2.5">
                {categories.map((cat) => {
                  const pct = Math.round((cat.totalStock / maxCatStock) * 100);
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-medium text-[var(--p-ink)]">
                          {cat.category}
                        </span>
                        <span className="font-mono-spec text-[11px] text-[var(--p-muted)]">
                          {cat.totalStock} adet
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--p-surface)]">
                        <div
                          className="h-full rounded-full bg-[var(--p-accent)] transition-all duration-500"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                {categories.length === 0 && (
                  <p className="text-xs text-[var(--p-muted)]">Kategori verisi yok.</p>
                )}
              </div>
            </div>
          </div>

          {/* Per-Product Stock Horizontal Bar Chart */}
          <div className="rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-4">
            <h3 className="font-mono-spec mb-3 text-xs font-medium uppercase tracking-wider text-[var(--p-muted)]">
              Ürün Bazlı Stok Seviyeleri (En Düşükten Yükseğe)
            </h3>
            <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
              {products.map((p) => {
                const pct =
                  p.stockQuantity === 0
                    ? 2
                    : Math.max(5, Math.round((p.stockQuantity / maxProdStock) * 100));
                const barColor =
                  p.stockQuantity === 0
                    ? 'bg-[#b11226]'
                    : p.stockQuantity <= 5
                      ? 'bg-amber-500'
                      : 'bg-emerald-600';
                return (
                  <div key={p.id} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <span className="col-span-5 truncate font-medium text-[var(--p-ink)]">
                      {p.title}
                    </span>
                    <div className="col-span-5 h-2.5 overflow-hidden rounded-full bg-[var(--p-surface)]">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono-spec col-span-2 text-right text-[11px] font-semibold text-[var(--p-ink)]">
                      {p.stockQuantity} ad.
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Plain Text AI Executive Briefing */}
        <div className="flex flex-col rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between border-b border-[var(--p-border)] pb-3">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-[var(--p-accent)]" />
              <h3 className="text-sm font-medium text-[var(--p-ink)]">
                YZ Stok Bilgilendirmesi (Düz Metin)
              </h3>
            </div>
            <FileText className="h-4 w-4 text-[var(--p-muted)]" />
          </div>

          <div className="flex-1">
            {loadingAi ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2.5 text-xs text-[var(--p-muted)]">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--p-accent)]" />
                <span>Nemotron 3 Ultra stok verilerini analiz ediyor...</span>
              </div>
            ) : error ? (
              <p className="text-xs text-rose-600 dark:text-rose-300">{error}</p>
            ) : (
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--p-ink)]">
                {summaryText}
              </pre>
            )}
          </div>

          {generatedAt && !loadingAi && (
            <div className="font-mono-spec mt-4 border-t border-[var(--p-border)] pt-3 text-[10px] text-[var(--p-muted)]">
              Model: nvidia/nemotron-3-ultra-550b-a55b:free •{' '}
              {new Date(generatedAt).toLocaleTimeString('tr-TR')}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
