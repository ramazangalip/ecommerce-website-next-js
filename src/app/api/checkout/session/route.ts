import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { withTransaction, query } from '@/lib/db';
import { getStripe } from '@/lib/stripe';
import { getCurrentCustomer } from '@/lib/customer-auth';

interface CheckoutItemInput {
  productId: string;
  quantity: number;
}

interface CheckoutRequestBody {
  items: CheckoutItemInput[];
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
}

interface DbProductRow {
  id: string;
  title: string;
  price_cents: number;
  stock_quantity: number;
  is_active: boolean;
}

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(1000, 9999);
  const ts = Date.now().toString().slice(-4);
  return `VDS-${year}-${ts}${suffix}`;
}

export async function POST(req: NextRequest) {
  try {
    const currentCustomer = await getCurrentCustomer();
    if (!currentCustomer) {
      return NextResponse.json(
        { error: 'Ödeme işlemi yapabilmek için lütfen hesabınıza giriş yapın.' },
        { status: 401 }
      );
    }

    const body = (await req.json()) as Partial<CheckoutRequestBody>;
    const items = Array.isArray(body.items) ? body.items : [];
    const customerName = (body.customerName ?? '').trim();
    const customerEmail = (body.customerEmail ?? '').trim();
    const shippingAddress = (body.shippingAddress ?? '').trim();

    if (items.length === 0) {
      return NextResponse.json(
        { error: 'Sepetiniz boş. Ödeme başlatmak için en az bir ürün ekleyin.' },
        { status: 400 }
      );
    }

    if (!customerName || customerName.length < 2) {
      return NextResponse.json(
        { error: 'Lütfen geçerli bir ad soyad girin.' },
        { status: 400 }
      );
    }

    if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return NextResponse.json(
        { error: 'Lütfen geçerli bir e-posta adresi girin.' },
        { status: 400 }
      );
    }

    if (!shippingAddress || shippingAddress.length < 8) {
      return NextResponse.json(
        { error: 'Lütfen eksiksiz bir teslimat adresi girin.' },
        { status: 400 }
      );
    }

    // Aynı ürün birden fazla kez gönderildiyse miktarları birleştir
    const mergedMap = new Map<string, number>();
    for (const item of items) {
      if (!item.productId || !Number.isInteger(item.quantity) || item.quantity <= 0) {
        return NextResponse.json(
          { error: 'Geçersiz ürün veya adet bilgisi.' },
          { status: 400 }
        );
      }
      mergedMap.set(item.productId, (mergedMap.get(item.productId) ?? 0) + item.quantity);
    }

    const productIds = Array.from(mergedMap.keys());

    const orderResult = await withTransaction(async (client) => {
      const productsRes = await client.query<DbProductRow>(
        `SELECT id, title, price_cents, stock_quantity, is_active
         FROM products
         WHERE id = ANY($1::uuid[])`,
        [productIds]
      );

      const productById = new Map<string, DbProductRow>();
      for (const row of productsRes.rows) {
        productById.set(row.id, row);
      }

      let totalCents = 0;
      const verifiedItems: Array<{
        productId: string;
        title: string;
        unitPriceCents: number;
        quantity: number;
      }> = [];

      for (const [productId, quantity] of Array.from(mergedMap.entries())) {
        const product = productById.get(productId);
        if (!product) {
          throw new Error('VALIDATION:Sepetinizdeki ürünlerden biri veritabanında bulunamadı.');
        }
        if (!product.is_active) {
          throw new Error(`VALIDATION:"${product.title}" ürünü şu anda satışa kapalıdır.`);
        }
        if (product.stock_quantity < quantity) {
          if (product.stock_quantity === 0) {
            throw new Error(`VALIDATION:"${product.title}" ürünü tükenmiştir.`);
          }
          throw new Error(
            `VALIDATION:"${product.title}" ürünü için yeterli stok yok (Mevcut stok: ${product.stock_quantity}, İstenen: ${quantity}).`
          );
        }

        totalCents += product.price_cents * quantity;
        verifiedItems.push({
          productId: product.id,
          title: product.title,
          unitPriceCents: product.price_cents,
          quantity,
        });
      }

      const orderNumber = generateOrderNumber();
      const insertOrderRes = await client.query<{ id: string; order_number: string }>(
        `INSERT INTO orders (order_number, customer_id, customer_email, customer_name, shipping_address, total_cents, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending')
         RETURNING id, order_number`,
        [orderNumber, currentCustomer?.id ?? null, customerEmail, customerName, shippingAddress, totalCents]
      );

      const order = insertOrderRes.rows[0];

      for (const item of verifiedItems) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, product_title_snapshot, unit_price_cents, quantity)
           VALUES ($1, $2, $3, $4, $5)`,
          [order.id, item.productId, item.title, item.unitPriceCents, item.quantity]
        );
      }

      return {
        orderId: order.id,
        orderNumber: order.order_number,
        verifiedItems,
      };
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const stripe = getStripe();

    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer_email: customerEmail,
        line_items: orderResult.verifiedItems.map((item) => ({
          quantity: item.quantity,
          price_data: {
            currency: 'try',
            unit_amount: item.unitPriceCents,
            product_data: {
              name: item.title,
            },
          },
        })),
        metadata: {
          orderId: orderResult.orderId,
          orderNumber: orderResult.orderNumber,
        },
        success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/checkout/cancel?order_number=${encodeURIComponent(orderResult.orderNumber)}`,
      });

      await query(
        `UPDATE orders SET stripe_session_id = $1 WHERE id = $2`,
        [session.id, orderResult.orderId]
      );

      return NextResponse.json({
        url: session.url,
        sessionId: session.id,
        orderNumber: orderResult.orderNumber,
      });
    } catch (stripeError) {
      await query(
        `UPDATE orders SET status = 'cancelled' WHERE id = $1 AND status = 'pending'`,
        [orderResult.orderId]
      );
      throw stripeError;
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('VALIDATION:')) {
      return NextResponse.json(
        { error: error.message.replace('VALIDATION:', '') },
        { status: 400 }
      );
    }
    console.error('POST /api/checkout/session error:', error);
    return NextResponse.json(
      { error: 'Ödeme oturumu oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.' },
      { status: 500 }
    );
  }
}
