import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { query } from '@/lib/db';
import { Order, Product } from '@/types/ecommerce';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const statsRes = await query<{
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
    `);

    const criticalStockRes = await query<Product>(`
      SELECT p.id, p.category_id, c.name AS category_name, p.title, p.slug,
             p.price_cents, p.stock_quantity, p.image_url, p.is_active, p.created_at
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.stock_quantity <= 5
      ORDER BY p.stock_quantity ASC, p.title ASC
    `);

    const recentOrdersRes = await query<Order>(`
      SELECT id, order_number, customer_email, customer_name, shipping_address,
             total_cents, status, stripe_session_id, stripe_payment_intent_id, created_at
      FROM orders
      ORDER BY created_at DESC
      LIMIT 8
    `);

    const row = statsRes.rows[0];
    return NextResponse.json({
      stats: {
        totalOrders: Number(row?.total_orders ?? 0),
        pendingOrders: Number(row?.pending_orders ?? 0),
        paidOrders: Number(row?.paid_orders ?? 0),
        totalRevenueCents: Number(row?.total_revenue_cents ?? 0),
        criticalStockCount: criticalStockRes.rows.length,
      },
      criticalStockProducts: criticalStockRes.rows,
      recentOrders: recentOrdersRes.rows,
    });
  } catch (error) {
    console.error('GET /api/admin/overview error:', error);
    return NextResponse.json(
      { error: 'Genel bakış verileri alınamadı.' },
      { status: 500 }
    );
  }
}
