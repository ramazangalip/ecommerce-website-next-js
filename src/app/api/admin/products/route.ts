import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { query } from '@/lib/db';
import { slugifyTR } from '@/lib/format';
import { Category, Product } from '@/types/ecommerce';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const [categoriesRes, productsRes] = await Promise.all([
      query<Category>(`SELECT id, name, slug, created_at FROM categories ORDER BY name ASC`),
      query<Product>(`
        SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
               p.title, p.slug, p.description, p.price_cents, p.stock_quantity,
               p.image_url, p.is_active, p.created_at
        FROM products p
        JOIN categories c ON c.id = p.category_id
        ORDER BY p.created_at DESC
      `),
    ]);

    return NextResponse.json({
      categories: categoriesRes.rows,
      products: productsRes.rows,
    });
  } catch (error) {
    console.error('GET /api/admin/products error:', error);
    return NextResponse.json({ error: 'Ürünler yüklenemedi.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      category_id?: string;
      title?: string;
      description?: string;
      price_tl?: number;
      price_cents?: number;
      stock_quantity?: number;
      image_url?: string;
      is_active?: boolean;
    };

    const title = (body.title ?? '').trim();
    const categoryId = (body.category_id ?? '').trim();
    const description = (body.description ?? '').trim();
    const imageUrl = (body.image_url ?? '').trim() || '/products/keyboard.svg';
    const isActive = body.is_active ?? true;
    const stockQuantity = Number(body.stock_quantity ?? 0);

    const priceCents =
      typeof body.price_cents === 'number'
        ? Math.round(body.price_cents)
        : Math.round(Number(body.price_tl ?? 0) * 100);

    if (!title || !categoryId) {
      return NextResponse.json(
        { error: 'Ürün adı ve kategori zorunludur.' },
        { status: 400 }
      );
    }

    if (!Number.isFinite(priceCents) || priceCents < 0) {
      return NextResponse.json({ error: 'Geçersiz fiyat.' }, { status: 400 });
    }

    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      return NextResponse.json({ error: 'Stok adedi 0 veya daha büyük tam sayı olmalıdır.' }, { status: 400 });
    }

    const baseSlug = slugifyTR(title) || `urun-${Date.now()}`;
    const uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const inserted = await query<Product>(
      `INSERT INTO products (category_id, title, slug, description, price_cents, stock_quantity, image_url, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [categoryId, title, uniqueSlug, description, priceCents, stockQuantity, imageUrl, isActive]
    );

    return NextResponse.json({ product: inserted.rows[0] }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/products error:', error);
    return NextResponse.json({ error: 'Ürün eklenemedi.' }, { status: 500 });
  }
}
