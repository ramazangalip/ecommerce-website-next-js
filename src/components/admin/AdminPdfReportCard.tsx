'use client';

import React, { useState } from 'react';
import { FileDown, Calendar, UsersRound } from 'lucide-react';

type PeriodKey = '7d' | '30d' | '90d' | 'all' | 'custom';

const PERIOD_OPTIONS: Array<{ key: PeriodKey; label: string }> = [
  { key: '7d', label: 'Son 7 Gün' },
  { key: '30d', label: 'Son 30 Gün' },
  { key: '90d', label: 'Son 90 Gün' },
  { key: 'all', label: 'Tüm Zamanlar' },
  { key: 'custom', label: 'Özel Tarih' },
];

export default function AdminPdfReportCard() {
  const [period, setPeriod] = useState<PeriodKey>('30d');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const buildReportUrl = () => {
    const params = new URLSearchParams({ period });
    if (period === 'custom' && fromDate && toDate) {
      params.set('from', fromDate);
      params.set('to', toDate);
    }
    return `/api/admin/reports/pdf?${params.toString()}`;
  };

  const isCustomIncomplete = period === 'custom' && (!fromDate || !toDate);
  const isCustomRangeInvalid =
    period === 'custom' && Boolean(fromDate && toDate && fromDate > toDate);
  const cannotDownload = isCustomIncomplete || isCustomRangeInvalid;

  return (
    <section className="surface-card rounded-2xl p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[var(--p-accent)]" />
            <h2 className="text-base font-medium text-[var(--p-ink)]">
              Periyodik İstatistik PDF Raporu
            </h2>
          </div>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-[var(--p-muted)]">
            Sipariş, ciro, müşteri kazanımı, durum dağılımı, en çok satan ürünler ve stok sağlığını seçtiğiniz dönem için tek PDF&apos;te toplayın.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setPeriod(opt.key)}
              className={`btn-step h-9 rounded-lg px-3 text-xs font-medium transition-colors ${
                period === opt.key
                  ? 'bg-[var(--p-ink)] text-[var(--p-bg)]'
                  : 'border border-[var(--p-border)] bg-[var(--p-bg)] text-[var(--p-muted)] hover:border-[var(--p-border-strong)] hover:text-[var(--p-ink)]'
              }`}
            >
              {opt.label}
            </button>
          ))}

          {period === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                aria-label="Başlangıç tarihi"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                max={toDate || undefined}
                className="h-9 rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-2.5 text-xs text-[var(--p-ink)] focus:border-[var(--p-ink)] focus:outline-none"
              />
              <span className="text-xs text-[var(--p-muted)]">—</span>
              <input
                type="date"
                aria-label="Bitiş tarihi"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                min={fromDate || undefined}
                className="h-9 rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-2.5 text-xs text-[var(--p-ink)] focus:border-[var(--p-ink)] focus:outline-none"
              />
            </div>
          )}

          {cannotDownload ? (
            <button
              type="button"
              disabled
              className="inline-flex h-9 cursor-not-allowed items-center gap-2 rounded-lg bg-[var(--p-accent)] px-4 text-xs font-medium text-[var(--p-accent-ink)] opacity-50"
            >
              <FileDown className="h-4 w-4" />
              <span>PDF Raporu İndir</span>
            </button>
          ) : (
            <a
              href={buildReportUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-step inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--p-accent)] px-4 text-xs font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)]"
            >
              <FileDown className="h-4 w-4" />
              <span>PDF Raporu İndir</span>
            </a>
          )}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--p-border)] pt-4 text-[11px] text-[var(--p-muted)]">
        <span className="inline-flex items-center gap-1.5"><UsersRound className="h-3.5 w-3.5 text-[var(--p-accent)]" />Yeni müşteri kaydı</span>
        <span>En çok satan ürünler</span>
        <span>Stok riski ve envanter değeri</span>
        <span>Sipariş durumları ve son kayıtlar</span>
        {isCustomRangeInvalid && <span className="font-medium text-rose-600 dark:text-rose-300">Bitiş tarihi başlangıç tarihinden önce olamaz.</span>}
      </div>
    </section>
  );
}
