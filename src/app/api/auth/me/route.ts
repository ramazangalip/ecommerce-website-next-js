import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import {
  getCurrentCustomer,
  hashPassword,
  verifyPassword,
} from '@/lib/customer-auth';
import { Order, OrderItem } from '@/types/ecommerce';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json({ customer: null, orders: [] });
    }

    const ordersRes = await query<Order>(
      `SELECT id, order_number, customer_email, customer_name, shipping_address,
              total_cents, status, stripe_session_id, stripe_payment_intent_id, created_at
       FROM orders
       WHERE customer_id = $1 OR LOWER(customer_email) = LOWER($2)
       ORDER BY created_at DESC`,
      [customer.id, customer.email]
    );

    const orderIds = ordersRes.rows.map((o) => o.id);
    const itemsByOrder = new Map<string, OrderItem[]>();
    if (orderIds.length > 0) {
      const itemsRes = await query<OrderItem>(
        `SELECT id, order_id, product_id, product_title_snapshot, unit_price_cents, quantity
         FROM order_items
         WHERE order_id = ANY($1::uuid[])`,
        [orderIds]
      );
      for (const item of itemsRes.rows) {
        const list = itemsByOrder.get(item.order_id) ?? [];
        list.push(item);
        itemsByOrder.set(item.order_id, list);
      }
    }

    const orders = ordersRes.rows.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) ?? [],
    }));

    return NextResponse.json({ customer, orders });
  } catch (error) {
    console.error('GET /api/auth/me error:', error);
    return NextResponse.json(
      { error: 'Profil bilgileri alınamadı.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json({ error: 'Oturum açmanız gerekiyor.' }, { status: 401 });
    }

    const body = (await req.json()) as {
      fullName?: string;
      phone?: string;
      defaultAddress?: string;
      currentPassword?: string;
      newPassword?: string;
    };

    const fullName =
      body.fullName !== undefined ? body.fullName.trim() : customer.full_name;
    const phone = body.phone !== undefined ? body.phone.trim() : customer.phone;
    const defaultAddress =
      body.defaultAddress !== undefined
        ? body.defaultAddress.trim()
        : customer.default_address;

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: 'Ad soyad en az 2 karakter olmalıdır.' },
        { status: 400 }
      );
    }

    if (body.newPassword) {
      if (body.newPassword.length < 6) {
        return NextResponse.json(
          { error: 'Yeni şifre en az 6 karakter olmalıdır.' },
          { status: 400 }
        );
      }
      const pwRow = await query<{ password_hash: string }>(
        `SELECT password_hash FROM customers WHERE id = $1`,
        [customer.id]
      );
      const currentHash = pwRow.rows[0]?.password_hash;
      if (!currentHash || !verifyPassword(body.currentPassword ?? '', currentHash)) {
        return NextResponse.json(
          { error: 'Mevcut şifreniz hatalı.' },
          { status: 400 }
        );
      }

      const newHash = hashPassword(body.newPassword);
      await query(
        `UPDATE customers
         SET full_name = $1, phone = $2, default_address = $3, password_hash = $4
         WHERE id = $5`,
        [fullName, phone, defaultAddress, newHash, customer.id]
      );
    } else {
      await query(
        `UPDATE customers
         SET full_name = $1, phone = $2, default_address = $3
         WHERE id = $4`,
        [fullName, phone, defaultAddress, customer.id]
      );
    }

    const updated = await getCurrentCustomer();
    return NextResponse.json({ customer: updated });
  } catch (error) {
    console.error('PATCH /api/auth/me error:', error);
    return NextResponse.json(
      { error: 'Profil güncellenemedi.' },
      { status: 500 }
    );
  }
}
