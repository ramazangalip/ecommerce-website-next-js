import React from 'react';
import { query } from '@/lib/db';
import { Category, Product } from '@/types/ecommerce';
import Navbar from '@/components/Navbar';
import Hero3D from '@/components/Hero3D';
import ProductCatalog from '@/components/ProductCatalog';
import ContactSection from '@/components/ContactSection';
import Footer from '@/components/Footer';
import { buildHomeJsonLd } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [categoriesRes, productsRes] = await Promise.all([
    query<Category>(`SELECT id, name, slug, created_at FROM categories ORDER BY name ASC`),
    query<Product>(`
      SELECT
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
      WHERE p.is_active = TRUE
      ORDER BY p.created_at DESC
    `),
  ]);

  const categories = categoriesRes.rows;
  const products = productsRes.rows;
  const jsonLd = buildHomeJsonLd(products);

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-zinc-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <Navbar />
      <main className="flex-1">
        <Hero3D
          featuredProducts={products.slice(0, 3)}
          totalProductCount={products.length}
        />
        <ProductCatalog initialProducts={products} categories={categories} />
        <ContactSection />
      </main>
      <Footer />
    </div>
  );
}
