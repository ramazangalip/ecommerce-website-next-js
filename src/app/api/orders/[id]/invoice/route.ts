import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getCurrentCustomer } from '@/lib/customer-auth';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { generateOrderInvoicePdf } from '@/lib/invoice-pdf';
import { Order, OrderItem } from '@/types/ecommerce';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = params.id;
    const sessionIdParam = req.nextUrl.searchParams.get('session_id');

    const orderRes = await query<Order & { customer_id: string | null }>(
      `SELECT id, order_number, customer_id, customer_email, customer_name, shipping_address,
              total_cents, status, stripe_session_id, stripe_payment_intent_id, created_at
       FROM orders
       WHERE id = $1
       LIMIT 1`,
      [orderId]
    );

    const order = orderRes.rows[0];
    if (!order) {
      return NextResponse.json({ error: 'Sipariş bulunamadı.' }, { status: 404 });
    }

    const isAdmin = isAdminAuthenticated();
    const customer = await getCurrentCustomer();
    const ownsByCustomer =
      customer !== null &&
      (order.customer_id === customer.id ||
        order.customer_email.toLowerCase() === customer.email.toLowerCase());
    const ownsBySession =
      Boolean(sessionIdParam) &&
      (order.stripe_session_id === sessionIdParam ||
        order.stripe_payment_intent_id === sessionIdParam);

    if (!isAdmin && !ownsByCustomer && !ownsBySession) {
      return NextResponse.json({ error: 'Bu faturaya erişim yetkiniz yok.' }, { status: 403 });
    }

    const itemsRes = await query<OrderItem>(
      `SELECT id, order_id, product_id, product_title_snapshot, unit_price_cents, quantity
       FROM order_items
       WHERE order_id = $1`,
      [order.id]
    );

    const pdfBytes = await generateOrderInvoicePdf({
      ...order,
      items: itemsRes.rows,
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="e-fatura-${order.order_number}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('GET /api/orders/[id]/invoice error:', error);
    return NextResponse.json(
      { error: 'e-Fatura PDF oluşturulamadı.' },
      { status: 500 }
    );
  }
}
