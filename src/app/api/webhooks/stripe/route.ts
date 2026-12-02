import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getStripe } from '@/lib/stripe';
import { query } from '@/lib/db';
import { fulfillPendingOrder } from '@/lib/order-fulfillment';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error('STRIPE_WEBHOOK_SECRET tanımlı değil.');
    return NextResponse.json({ error: 'Webhook yapılandırma hatası.' }, { status: 500 });
  }

  const signature = req.headers.get('stripe-signature');
  if (!signature) {
    return NextResponse.json({ error: 'Stripe imza başlığı eksik.' }, { status: 400 });
  }

  const rawBody = await req.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error('Webhook imza doğrulama hatası:', err);
    return NextResponse.json({ error: 'Geçersiz webhook imzası.' }, { status: 400 });
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const paymentIntentId =
        typeof session.payment_intent === 'string'
          ? session.payment_intent
          : session.payment_intent?.id ?? null;

      await fulfillPendingOrder({
        orderId: session.metadata?.orderId ?? null,
        stripeSessionId: session.id,
        paymentIntentId,
      });
    } else if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      await fulfillPendingOrder({
        orderId: paymentIntent.metadata?.orderId ?? null,
        paymentIntentId: paymentIntent.id,
      });
    } else if (event.type === 'checkout.session.expired') {
      const session = event.data.object as Stripe.Checkout.Session;
      await query(
        `UPDATE orders
         SET status = 'cancelled'
         WHERE stripe_session_id = $1 AND status = 'pending'`,
        [session.id]
      );
    } else if (event.type === 'payment_intent.payment_failed') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      await query(
        `UPDATE orders
         SET status = 'cancelled'
         WHERE stripe_payment_intent_id = $1 AND status = 'pending'`,
        [paymentIntent.id]
      );
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook işleme hatası:', error);
    return NextResponse.json({ error: 'Webhook işlenemedi.' }, { status: 500 });
  }
}
