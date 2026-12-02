import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { withTransaction } from '@/lib/db';
import { Order, OrderStatus } from '@/types/ecommerce';
import { sendOrderStatusEmail } from '@/lib/order-status-email';

export const dynamic = 'force-dynamic';

const VALID_STATUSES: OrderStatus[] = [
  'pending',
  'paid',
  'preparing',
  'shipped',
  'delivered',
  'cancelled',
];

function getRequestOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get('x-forwarded-host');
  const host = forwardedHost || req.headers.get('host');
  const forwardedProtocol = req.headers.get('x-forwarded-proto')?.split(',')[0];
  const protocol = forwardedProtocol || req.nextUrl.protocol.replace(':', '');
  return host ? `${protocol}://${host}` : req.nextUrl.origin;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const id = params.id;
    const body = (await req.json()) as { status?: OrderStatus };
    const status = body.status;

    if (!status || !VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: 'Geçersiz sipariş durumu.' },
        { status: 400 }
      );
    }

    const updated = await withTransaction(async (client) => {
      const currentRes = await client.query<Pick<Order, 'status' | 'customer_email' | 'customer_name' | 'order_number'>>(
        `SELECT status, customer_email, customer_name, order_number FROM orders WHERE id = $1 FOR UPDATE`,
        [id]
      );
      const current = currentRes.rows[0];
      if (!current) return null;

      const orderRes = await client.query<Order>(
        `UPDATE orders SET status = $1 WHERE id = $2 RETURNING *`,
        [status, id]
      );
      return { order: orderRes.rows[0], previousStatus: current.status };
    });

    if (!updated) {
      return NextResponse.json({ error: 'Sipariş bulunamadı.' }, { status: 404 });
    }

    let emailSent: boolean | null = null;
    let emailNotice: string | undefined;
    if (updated.previousStatus !== status) {
      try {
        await sendOrderStatusEmail({
          customerName: updated.order.customer_name,
          customerEmail: updated.order.customer_email,
          orderNumber: updated.order.order_number,
          status,
          siteUrl: getRequestOrigin(req),
        });
        emailSent = true;
      } catch (emailError) {
        emailSent = false;
        emailNotice = 'Sipariş durumu güncellendi; ancak müşteri e-postası gönderilemedi.';
        console.error('Order status email error:', emailError);
      }
    }

    return NextResponse.json({ order: updated.order, emailSent, emailNotice });
  } catch (error) {
    console.error('PATCH /api/admin/orders/[id] error:', error);
    return NextResponse.json(
      { error: 'Sipariş durumu güncellenemedi.' },
      { status: 500 }
    );
  }
}
