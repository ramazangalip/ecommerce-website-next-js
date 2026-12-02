'use client';

import React from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  ShieldCheck,
  Sun,
  Moon,
  User,
  LogIn,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useTheme } from '@/context/ThemeContext';
import { useCustomer } from '@/context/CustomerContext';

export default function Navbar() {
  const { totalItems, setIsOpen } = useCart();
  const { theme, toggleTheme } = useTheme();
  const { customer } = useCustomer();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--p-border)] bg-[var(--p-bg)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Dealt "ring" Brand Mark + Wordmark */}
        <Link href="/" className="group flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--p-border-strong)] bg-[var(--p-surface)] transition-transform duration-200 group-hover:-translate-y-0.5">
            <svg
              viewBox="0 0 28 28"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <circle
                cx="14"
                cy="14"
                r="9.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                className="text-[var(--p-ink)]"
              />
              <circle
                cx="19.5"
                cy="8.5"
                r="2.6"
                fill="var(--p-accent)"
              />
            </svg>
          </div>
          <div className="leading-none">
            <span className="block text-base font-medium tracking-[-0.02em] text-[var(--p-ink)]">
              VisionDevStudio
            </span>
            <span className="font-mono-spec mt-1 block text-[10px] uppercase tracking-[0.14em] text-[var(--p-muted)]">
              Donanım &amp; Stüdyo
            </span>
          </div>
        </Link>

        {/* Primary Navigation */}
        <nav
          aria-label="Ana gezinme"
          className="hidden items-center gap-8 text-sm font-medium text-[var(--p-muted)] md:flex"
        >
          <Link
            href="/#vitrin"
            className="transition-colors hover:text-[var(--p-ink)]"
          >
            3D Vitrin
          </Link>
          <Link
            href="/#urunler"
            className="transition-colors hover:text-[var(--p-ink)]"
          >
            Katalog
          </Link>
          <Link
            href="/#ozellikler"
            className="transition-colors hover:text-[var(--p-ink)]"
          >
            Mimari
          </Link>
          <Link
            href="/#iletisim"
            className="transition-colors hover:text-[var(--p-ink)]"
          >
            İletişim
          </Link>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Koyu temaya geç' : 'Açık temaya geç'}
            title={theme === 'light' ? 'Koyu Tema' : 'Açık Tema'}
            className="btn-step inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] text-[var(--p-ink)] hover:border-[var(--p-border-strong)]"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {customer ? (
            <Link
              href="/profile"
              className="btn-step inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] px-3.5 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-border-strong)]"
            >
              <User className="h-4 w-4" />
              <span className="hidden max-w-[120px] truncate sm:inline">
                {customer.full_name}
              </span>
            </Link>
          ) : (
            <Link
              href="/auth/login"
              className="btn-step inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] px-3.5 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-border-strong)]"
            >
              <LogIn className="h-4 w-4" />
              <span className="hidden sm:inline">Giriş Yap</span>
            </Link>
          )}

          <Link
            href="/admin"
            className="btn-step inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] px-3 text-xs font-medium text-[var(--p-muted)] hover:border-[var(--p-border-strong)] hover:text-[var(--p-ink)]"
            title="Yönetici Paneli"
          >
            <ShieldCheck className="h-4 w-4" />
            <span className="hidden lg:inline">Yönetim</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label="Sepeti Aç"
            className="btn-step inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--p-accent)] px-4 text-xs font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Sepet</span>
            {totalItems > 0 && customer && (
              <span className="font-mono-spec inline-flex h-5 min-w-[20px] items-center justify-center rounded bg-black/25 px-1.5 text-[11px] font-semibold text-white">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
