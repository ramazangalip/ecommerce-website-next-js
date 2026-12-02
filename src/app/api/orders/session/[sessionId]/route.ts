import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getStripe } from '@/lib/stripe';
import { fulfillPendingOrder } from '@/lib/order-fulfillment';
import { Order, OrderItem } from '@/types/ecommerce';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: { sessionId: string } }
) {
  try {
    const sessionId = params.sessionId;
    if (!sessionId) {
      return NextResponse.json({ error: 'Oturum ID gerekli.' }, { status: 400 });
    }

    let orderRes = await query<Order>(
      `SELECT id, order_number, customer_email, customer_name, shipping_address,
              total_cents, status, stripe_session_id, stripe_payment_intent_id, created_at
       FROM orders
       WHERE stripe_session_id = $1 OR stripe_payment_intent_id = $1
       LIMIT 1`,
      [sessionId]
    );

    let order = orderRes.rows[0];
    if (!order) {
      return NextResponse.json({ error: 'Sipariş bulunamadı.' }, { status: 404 });
    }

    // If still pending and we have a PaymentIntent ID, verify directly with Stripe
    if (order.status === 'pending' && sessionId.startsWith('pi_')) {
      try {
        const stripe = getStripe();
        const pi = await stripe.paymentIntents.retrieve(sessionId);
        if (pi.status === 'succeeded') {
          await fulfillPendingOrder({
            orderId: order.id,
            paymentIntentId: pi.id,
          });
          orderRes = await query<Order>(
            `SELECT id, order_number, customer_email, customer_name, shipping_address,
                    total_cents, status, stripe_session_id, stripe_payment_intent_id, created_at
             FROM orders
             WHERE id = $1
             LIMIT 1`,
            [order.id]
          );
          order = orderRes.rows[0] ?? order;
        }
      } catch (verifyErr) {
        console.warn('PaymentIntent verification skipped:', verifyErr);
      }
    }

    const itemsRes = await query<OrderItem>(
      `SELECT id, order_id, product_id, product_title_snapshot, unit_price_cents, quantity
       FROM order_items
       WHERE order_id = $1`,
      [order.id]
    );

    return NextResponse.json({
      order: {
        ...order,
        items: itemsRes.rows,
      },
    });
  } catch (error) {
    console.error('GET /api/orders/session/[sessionId] error:', error);
    return NextResponse.json(
      { error: 'Sipariş bilgisi alınırken hata oluştu.' },
      { status: 500 }
    );
  }
}
