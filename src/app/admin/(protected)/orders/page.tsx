'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Eye, X, Package, MapPin, Mail, User, MailCheck, AlertCircle } from 'lucide-react';
import { Order, OrderStatus } from '@/types/ecommerce';
import { formatDateTR, formatPriceTRY, ORDER_STATUS_META } from '@/lib/format';

const STATUS_OPTIONS: OrderStatus[] = [
  'pending',
  'paid',
  'preparing',
  'shipped',
  'delivered',
  'cancelled',
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/orders');
      const data = (await res.json()) as { orders?: Order[] };
      setOrders(data.orders ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    setUpdatingId(orderId);
    setStatusFeedback(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { error?: string; emailSent?: boolean | null; emailNotice?: string };
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status } : o))
        );
        if (selectedOrder?.id === orderId) {
          setSelectedOrder((prev) => (prev ? { ...prev, status } : null));
        }
        setStatusFeedback(
          data.emailSent === false
            ? { type: 'warn', text: data.emailNotice || 'Sipariş güncellendi; müşteri e-postası gönderilemedi.' }
            : data.emailSent === true
              ? { type: 'ok', text: 'Sipariş durumu güncellendi ve müşteriye e-posta gönderildi.' }
              : { type: 'ok', text: 'Sipariş durumu güncellendi.' }
        );
      } else {
        setStatusFeedback({ type: 'err', text: data.error || 'Sipariş durumu güncellenemedi.' });
      }
    } catch {
      setStatusFeedback({ type: 'err', text: 'Sipariş durumu güncellenemedi.' });
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders =
    statusFilter === 'all'
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Sipariş Takibi
          </span>
          <h1 className="mt-1 text-2xl font-extrabold text-zinc-950 dark:text-white sm:text-3xl">
            Sipariş Yönetimi
          </h1>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-900 focus:border-zinc-900 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
        >
          <option value="all">Tüm Durumlar ({orders.length})</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_META[st].label}
            </option>
          ))}
        </select>
      </div>

      {statusFeedback && (
        <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
          statusFeedback.type === 'ok'
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200'
            : statusFeedback.type === 'warn'
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-200'
        }`}>
          {statusFeedback.type === 'ok' ? <MailCheck className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{statusFeedback.text}</span>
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
                  <th className="px-5 py-3.5">Sipariş No</th>
                  <th className="px-4 py-3.5">Müşteri</th>
                  <th className="px-4 py-3.5">Kalem</th>
                  <th className="px-4 py-3.5">Toplam</th>
                  <th className="px-4 py-3.5">Durum</th>
                  <th className="px-4 py-3.5">Tarih</th>
                  <th className="px-5 py-3.5 text-right">Detay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-white/5">
                {filteredOrders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];
                  return (
                    <tr key={order.id} className="hover:bg-zinc-50 dark:hover:bg-white/[0.02]">
                      <td className="px-5 py-4 font-mono text-xs font-bold text-zinc-950 dark:text-white">
                        {order.order_number}
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-semibold text-zinc-950 dark:text-white">
                          {order.customer_name}
                        </div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                          {order.customer_email}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs text-zinc-600 dark:text-zinc-300">
                        {order.items?.reduce((acc, i) => acc + i.quantity, 0) ?? 0} ürün
                      </td>
                      <td className="px-4 py-4 font-bold text-zinc-950 dark:text-white">
                        {formatPriceTRY(order.total_cents)}
                      </td>
                      <td className="px-4 py-4">
                        <select
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(e) =>
                            void updateOrderStatus(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none ${meta.badgeClass}`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option
                              key={st}
                              value={st}
                              className="bg-white text-zinc-950 dark:bg-zinc-900 dark:text-white"
                            >
                              {ORDER_STATUS_META[st].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-4 text-xs text-zinc-500 dark:text-zinc-400">
                        {formatDateTR(order.created_at)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          İncele
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-zinc-500 dark:text-zinc-400">
                      Bu filtrede sipariş bulunmuyor.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="glass-panel-strong w-full max-w-xl rounded-3xl p-6">
            <div className="mb-4 flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-white/10">
              <div>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Sipariş Detayı</span>
                <h2 className="font-mono text-lg font-bold text-zinc-950 dark:text-white">
                  {selectedOrder.order_number}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-xs dark:border-white/10 dark:bg-zinc-900">
                <div className="flex items-center gap-2 text-zinc-900 dark:text-zinc-200">
                  <User className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                  <span className="font-semibold">{selectedOrder.customer_name}</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
                  <Mail className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                  <span>{selectedOrder.customer_email}</span>
                </div>
                <div className="flex items-start gap-2 text-zinc-600 dark:text-zinc-300">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
                  <span>{selectedOrder.shipping_address}</span>
                </div>
              </div>

              <div>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  <Package className="h-4 w-4" />
                  Sipariş Kalemleri
                </h3>
                <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-zinc-900">
                  {selectedOrder.items?.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-zinc-950 dark:text-white">
                          {item.product_title_snapshot}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {item.quantity} adet × {formatPriceTRY(item.unit_price_cents)}
                        </p>
                      </div>
                      <span className="font-bold text-zinc-950 dark:text-white">
                        {formatPriceTRY(item.unit_price_cents * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-zinc-100 px-4 py-3 dark:border-white/10 dark:bg-zinc-900">
                <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                  Sipariş Toplamı
                </span>
                <span className="text-xl font-extrabold text-zinc-950 dark:text-white">
                  {formatPriceTRY(selectedOrder.total_cents)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
