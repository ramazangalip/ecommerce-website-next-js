import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { query } from '@/lib/db';
import { Product } from '@/types/ecommerce';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const id = params.id;
    const body = (await req.json()) as {
      title?: string;
      description?: string;
      category_id?: string;
      price_cents?: number;
      price_tl?: number;
      stock_quantity?: number;
      stock_delta?: number;
      image_url?: string;
      is_active?: boolean;
    };

    // Tek tıkla stok artırma/azaltma desteği
    if (typeof body.stock_delta === 'number') {
      const delta = Math.trunc(body.stock_delta);
      const res = await query<Product>(
        `UPDATE products
         SET stock_quantity = GREATEST(0, stock_quantity + $1)
         WHERE id = $2
         RETURNING *`,
        [delta, id]
      );
      if (res.rowCount === 0) {
        return NextResponse.json({ error: 'Ürün bulunamadı.' }, { status: 404 });
      }
      return NextResponse.json({ product: res.rows[0] });
    }

    const existingRes = await query<Product>(`SELECT * FROM products WHERE id = $1`, [id]);
    const existing = existingRes.rows[0];
    if (!existing) {
      return NextResponse.json({ error: 'Ürün bulunamadı.' }, { status: 404 });
    }

    const title = body.title !== undefined ? body.title.trim() : existing.title;
    const description = body.description !== undefined ? body.description.trim() : existing.description;
    const categoryId = body.category_id !== undefined ? body.category_id : existing.category_id;
    const imageUrl = body.image_url !== undefined ? body.image_url.trim() : existing.image_url;
    const isActive = body.is_active !== undefined ? body.is_active : existing.is_active;

    let priceCents = existing.price_cents;
    if (typeof body.price_cents === 'number') {
      priceCents = Math.round(body.price_cents);
    } else if (typeof body.price_tl === 'number') {
      priceCents = Math.round(body.price_tl * 100);
    }

    const stockQuantity =
      typeof body.stock_quantity === 'number'
        ? Math.max(0, Math.trunc(body.stock_quantity))
        : existing.stock_quantity;

    if (!title || priceCents < 0 || stockQuantity < 0) {
      return NextResponse.json({ error: 'Geçersiz ürün bilgileri.' }, { status: 400 });
    }

    const updated = await query<Product>(
      `UPDATE products
       SET title = $1,
           description = $2,
           category_id = $3,
           price_cents = $4,
           stock_quantity = $5,
           image_url = $6,
           is_active = $7
       WHERE id = $8
       RETURNING *`,
      [title, description, categoryId, priceCents, stockQuantity, imageUrl, isActive, id]
    );

    return NextResponse.json({ product: updated.rows[0] });
  } catch (error) {
    console.error('PATCH /api/admin/products/[id] error:', error);
    return NextResponse.json({ error: 'Ürün güncellenemedi.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const id = params.id;
    const refRes = await query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM order_items WHERE product_id = $1`,
      [id]
    );
    const hasOrders = Number(refRes.rows[0]?.count ?? 0) > 0;

    if (hasOrders) {
      await query(`UPDATE products SET is_active = FALSE WHERE id = $1`, [id]);
      return NextResponse.json({
        deactivated: true,
        message: 'Bu ürün geçmiş siparişlerde bulunduğu için silinmedi, pasife alındı.',
      });
    }

    const del = await query(`DELETE FROM products WHERE id = $1`, [id]);
    if (del.rowCount === 0) {
      return NextResponse.json({ error: 'Ürün bulunamadı.' }, { status: 404 });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/admin/products/[id] error:', error);
    return NextResponse.json({ error: 'Ürün silinemedi.' }, { status: 500 });
  }
}
