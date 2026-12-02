import React from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { query } from '@/lib/db';
import { Order, Product } from '@/types/ecommerce';
import { formatDateTR, formatPriceTRY, ORDER_STATUS_META } from '@/lib/format';
import AdminAiStockPanel from '@/components/admin/AdminAiStockPanel';
import AdminPdfReportCard from '@/components/admin/AdminPdfReportCard';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const [statsRes, criticalStockRes, allStockRes, recentOrdersRes] = await Promise.all([
    query<{
      total_orders: string;
      pending_orders: string;
      paid_orders: string;
      total_revenue_cents: string;
    }>(`
      SELECT
        COUNT(*)::text AS total_orders,
        COUNT(*) FILTER (WHERE status = 'pending')::text AS pending_orders,
        COUNT(*) FILTER (WHERE status IN ('paid', 'preparing', 'shipped', 'delivered'))::text AS paid_orders,
        COALESCE(SUM(total_cents) FILTER (WHERE status IN ('paid', 'preparing', 'shipped', 'delivered')), 0)::text AS total_revenue_cents
      FROM orders
    `),
    query<Product>(`
      SELECT p.id, p.category_id, c.name AS category_name, p.title, p.slug,
             p.price_cents, p.stock_quantity, p.image_url, p.is_active, p.created_at
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.stock_quantity <= 5
      ORDER BY p.stock_quantity ASC, p.title ASC
    `),
    query<{
      id: string;
      title: string;
      category_name: string;
      price_cents: number;
      stock_quantity: number;
      is_active: boolean;
    }>(`
      SELECT p.id, p.title, c.name AS category_name, p.price_cents, p.stock_quantity, p.is_active
      FROM products p
      JOIN categories c ON c.id = p.category_id
      ORDER BY p.stock_quantity ASC, p.title ASC
    `),
    query<Order>(`
      SELECT id, order_number, customer_email, customer_name, shipping_address,
             total_cents, status, stripe_session_id, stripe_payment_intent_id, created_at
      FROM orders
      ORDER BY created_at DESC
      LIMIT 8
    `),
  ]);

  const stats = statsRes.rows[0];
  const criticalProducts = criticalStockRes.rows;
  const allStockProducts = allStockRes.rows.map((p) => ({
    id: p.id,
    title: p.title,
    categoryName: p.category_name,
    priceCents: p.price_cents,
    stockQuantity: p.stock_quantity,
    isActive: p.is_active,
  }));
  const recentOrders = recentOrdersRes.rows;

  const totalOrders = Number(stats?.total_orders ?? 0);
  const pendingOrders = Number(stats?.pending_orders ?? 0);
  const paidOrders = Number(stats?.paid_orders ?? 0);
  const totalRevenueCents = Number(stats?.total_revenue_cents ?? 0);

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
          Yönetici Paneli
        </span>
        <h1 className="mt-1 text-2xl font-extrabold text-zinc-950 dark:text-white sm:text-3xl">
          Genel Bakış
        </h1>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Toplam Sipariş</span>
            <ShoppingBag className="h-5 w-5 text-zinc-900 dark:text-white" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-zinc-950 dark:text-white">{totalOrders}</div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Tüm zamanlar</div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Bekleyen / Ödenmiş</span>
            <div className="flex gap-1.5">
              <Clock className="h-4 w-4 text-amber-500" />
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-zinc-950 dark:text-white">
            <span className="text-amber-600 dark:text-amber-300">{pendingOrders}</span>
            <span className="mx-1.5 text-zinc-400">/</span>
            <span className="text-emerald-600 dark:text-emerald-300">{paidOrders}</span>
          </div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Ödeme bekleyen / Tamamlanan</div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Toplam Ciro</span>
            <TrendingUp className="h-5 w-5 text-zinc-900 dark:text-white" />
          </div>
          <div className="mt-3 text-2xl font-extrabold text-zinc-950 dark:text-white">
            {formatPriceTRY(totalRevenueCents)}
          </div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Ödenmiş sipariş toplamı</div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Kritik Stok (≤ 5)</span>
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-amber-600 dark:text-amber-300">
            {criticalProducts.length}
          </div>
          <Link
            href="/admin/products"
            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-zinc-900 hover:underline dark:text-white"
          >
            Stokları Yönet <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Period-based PDF Statistics Report */}
      <AdminPdfReportCard />

      {/* AI Stock Analysis (Graphical + Plain Text) */}
      <AdminAiStockPanel initialProducts={allStockProducts} />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Orders */}
        <div className="glass-panel rounded-3xl p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-zinc-950 dark:text-white">Son Siparişler</h2>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-zinc-900 hover:underline dark:text-white"
            >
              Tümünü Gör →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-xs uppercase text-zinc-500 dark:border-white/10 dark:text-zinc-400">
                  <th className="pb-3 pr-4">Sipariş No</th>
                  <th className="pb-3 pr-4">Müşteri</th>
                  <th className="pb-3 pr-4">Tutar</th>
                  <th className="pb-3 pr-4">Durum</th>
                  <th className="pb-3">Tarih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-white/5">
                {recentOrders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];
                  return (
                    <tr key={order.id} className="hover:bg-zinc-50 dark:hover:bg-white/[0.02]">
                      <td className="py-3 pr-4 font-mono text-xs font-bold text-zinc-950 dark:text-white">
                        {order.order_number}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-zinc-950 dark:text-white">{order.customer_name}</div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">{order.customer_email}</div>
                      </td>
                      <td className="py-3 pr-4 font-semibold text-zinc-950 dark:text-white">
                        {formatPriceTRY(order.total_cents)}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 text-xs text-zinc-500 dark:text-zinc-400">
                        {formatDateTR(order.created_at)}
                      </td>
                    </tr>
                  );
                })}
                {recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-zinc-500 dark:text-zinc-400">
                      Henüz sipariş bulunmuyor.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Critical Stock */}
        <div className="glass-panel rounded-3xl p-6 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-zinc-950 dark:text-white">Kritik Stok Uyarıları</h2>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>

          <div className="space-y-3">
            {criticalProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/70 p-3 dark:border-amber-400/20 dark:bg-zinc-900"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={p.image_url}
                    alt={p.title}
                    className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain p-1 dark:bg-zinc-950"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-zinc-950 dark:text-white">{p.title}</p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{p.category_name}</p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${
                    p.stock_quantity === 0
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                  }`}
                >
                  {p.stock_quantity} adet
                </span>
              </div>
            ))}
            {criticalProducts.length === 0 && (
              <p className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                Kritik stok seviyesinde ürün bulunmuyor.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
