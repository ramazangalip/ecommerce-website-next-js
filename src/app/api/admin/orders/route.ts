import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { query } from '@/lib/db';
import { Order, OrderItem } from '@/types/ecommerce';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const ordersRes = await query<Order>(`
      SELECT id, order_number, customer_email, customer_name, shipping_address,
             total_cents, status, stripe_session_id, stripe_payment_intent_id, created_at
      FROM orders
      ORDER BY created_at DESC
    `);

    const itemsRes = await query<OrderItem>(`
      SELECT id, order_id, product_id, product_title_snapshot, unit_price_cents, quantity
      FROM order_items
    `);

    const itemsByOrder = new Map<string, OrderItem[]>();
    for (const item of itemsRes.rows) {
      const list = itemsByOrder.get(item.order_id) ?? [];
      list.push(item);
      itemsByOrder.set(item.order_id, list);
    }

    const orders = ordersRes.rows.map((order) => ({
      ...order,
      items: itemsByOrder.get(order.id) ?? [],
    }));

    return NextResponse.json({ orders });
  } catch (error) {
    console.error('GET /api/admin/orders error:', error);
    return NextResponse.json({ error: 'Siparişler yüklenemedi.' }, { status: 500 });
  }
}
