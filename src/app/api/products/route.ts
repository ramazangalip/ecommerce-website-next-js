import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { Category, Product } from '@/types/ecommerce';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const categorySlug = searchParams.get('category')?.trim() || '';
    const search = searchParams.get('q')?.trim() || '';

    const categoriesRes = await query<Category>(
      `SELECT id, name, slug, created_at FROM categories ORDER BY name ASC`
    );

    const conditions: string[] = ['p.is_active = TRUE'];
    const params: unknown[] = [];

    if (categorySlug && categorySlug !== 'all') {
      params.push(categorySlug);
      conditions.push(`c.slug = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(p.title ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
    }

    const productsRes = await query<Product>(
      `SELECT
         p.id,
         p.category_id,
         c.name AS category_name,
         c.slug AS category_slug,
         p.title,
         p.slug,
         p.description,
         p.price_cents,
         p.stock_quantity,
         p.image_url,
         p.is_active,
         p.created_at
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY p.created_at DESC`,
      params
    );

    return NextResponse.json({
      categories: categoriesRes.rows,
      products: productsRes.rows,
    });
  } catch (error) {
    console.error('GET /api/products error:', error);
    return NextResponse.json(
      { error: 'Ürünler yüklenirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
