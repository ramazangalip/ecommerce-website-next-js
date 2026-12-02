import { withTransaction } from '@/lib/db';

export async function fulfillPendingOrder(params: {
  orderId?: string | null;
  stripeSessionId?: string | null;
  paymentIntentId?: string | null;
}): Promise<boolean> {
  const { orderId, stripeSessionId, paymentIntentId } = params;
  if (!orderId && !stripeSessionId && !paymentIntentId) {
    return false;
  }

  return withTransaction(async (client) => {
    let queryText = '';
    let queryValue = '';

    if (orderId) {
      queryText = `SELECT id, status FROM orders WHERE id = $1 FOR UPDATE`;
      queryValue = orderId;
    } else if (stripeSessionId) {
      queryText = `SELECT id, status FROM orders WHERE stripe_session_id = $1 FOR UPDATE`;
      queryValue = stripeSessionId;
    } else if (paymentIntentId) {
      queryText = `SELECT id, status FROM orders WHERE stripe_payment_intent_id = $1 FOR UPDATE`;
      queryValue = paymentIntentId;
    }

    const orderRes = await client.query<{ id: string; status: string }>(
      queryText,
      [queryValue]
    );
    const order = orderRes.rows[0];
    if (!order) {
      return false;
    }

    if (order.status !== 'pending') {
      return true;
    }

    const itemsRes = await client.query<{ product_id: string; quantity: number }>(
      `SELECT product_id, quantity FROM order_items WHERE order_id = $1`,
      [order.id]
    );

    for (const item of itemsRes.rows) {
      const updated = await client.query(
        `UPDATE products
         SET stock_quantity = stock_quantity - $1
         WHERE id = $2 AND stock_quantity >= $1
         RETURNING id`,
        [item.quantity, item.product_id]
      );

      if (updated.rowCount === 0) {
        await client.query(
          `UPDATE products SET stock_quantity = 0 WHERE id = $1`,
          [item.product_id]
        );
      }
    }

    await client.query(
      `UPDATE orders
       SET status = 'paid',
           stripe_session_id = COALESCE(stripe_session_id, $1),
           stripe_payment_intent_id = COALESCE($2, stripe_payment_intent_id)
       WHERE id = $3`,
      [stripeSessionId ?? null, paymentIntentId ?? null, order.id]
    );

    return true;
  });
}
