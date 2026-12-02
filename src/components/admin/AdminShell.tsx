'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  LogOut,
  ExternalLink,
  Sun,
  Moon,
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { href: '/admin', label: 'Genel Bakış', icon: LayoutDashboard },
    { href: '/admin/products', label: 'Ürün ve Stok', icon: Package },
    { href: '/admin/orders', label: 'Siparişler', icon: ShoppingCart },
  ];

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    router.push('/admin/login');
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--p-bg)] text-[var(--p-ink)] lg:flex-row">
      {/* Sidebar */}
      <aside className="flex w-full flex-col justify-between border-b border-[var(--p-border)] bg-[var(--p-surface)] p-5 lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
        <div>
          <div className="flex items-center justify-between pb-6">
            <Link href="/admin" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--p-border-strong)] bg-[var(--p-bg)]">
                <svg viewBox="0 0 28 28" className="h-5 w-5" aria-hidden="true">
                  <circle
                    cx="14"
                    cy="14"
                    r="9.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    className="text-[var(--p-ink)]"
                  />
                  <circle cx="19.5" cy="8.5" r="2.6" fill="var(--p-accent)" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-medium tracking-[-0.02em] text-[var(--p-ink)]">
                  VisionDevAdmin
                </div>
                <div className="font-mono-spec text-[10px] uppercase tracking-[0.12em] text-[var(--p-muted)]">
                  Yönetim
                </div>
              </div>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Tema Değiştir"
              className="btn-step inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] text-[var(--p-ink)] hover:border-[var(--p-border-strong)]"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>

          <nav className="flex gap-2 overflow-x-auto lg:flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`btn-step flex items-center gap-3 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                      : 'text-[var(--p-muted)] hover:bg-[var(--p-bg)] hover:text-[var(--p-ink)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 flex items-center gap-2 border-t border-[var(--p-border)] pt-4 lg:flex-col lg:items-stretch">
          <Link
            href="/"
            className="btn-step flex items-center justify-center gap-2 rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-3.5 py-2 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-border-strong)]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Mağazayı Gör</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-step flex items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Çıkış Yap</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8">{children}</main>
    </div>
  );
}
