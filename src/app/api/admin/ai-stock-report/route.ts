import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { formatPriceTRY } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

interface StockProductRow {
  id: string;
  title: string;
  category_name: string;
  price_cents: number;
  stock_quantity: number;
  is_active: boolean;
  sold_quantity: string;
}

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    const model =
      process.env.OPENROUTER_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b:free';

    const res = await query<StockProductRow>(`
      SELECT
        p.id,
        p.title,
        c.name AS category_name,
        p.price_cents,
        p.stock_quantity,
        p.is_active,
        COALESCE(SUM(oi.quantity) FILTER (WHERE o.status <> 'cancelled'), 0)::text AS sold_quantity
      FROM products p
      JOIN categories c ON c.id = p.category_id
      LEFT JOIN order_items oi ON oi.product_id = p.id
      LEFT JOIN orders o ON o.id = oi.order_id
      GROUP BY p.id, c.name
      ORDER BY p.stock_quantity ASC, p.title ASC
    `);

    const products = res.rows.map((r) => ({
      id: r.id,
      title: r.title,
      categoryName: r.category_name,
      priceCents: r.price_cents,
      priceLabel: formatPriceTRY(r.price_cents),
      stockQuantity: r.stock_quantity,
      isActive: r.is_active,
      soldQuantity: Number(r.sold_quantity),
    }));

    const outOfStock = products.filter((p) => p.stockQuantity === 0);
    const critical = products.filter((p) => p.stockQuantity > 0 && p.stockQuantity <= 5);
    const healthy = products.filter((p) => p.stockQuantity > 5);
    const totalUnits = products.reduce((sum, p) => sum + p.stockQuantity, 0);
    const totalInventoryValueCents = products.reduce(
      (sum, p) => sum + p.stockQuantity * p.priceCents,
      0
    );

    const categoryMap = new Map<
      string,
      { category: string; totalStock: number; productCount: number; criticalCount: number }
    >();
    for (const p of products) {
      const entry = categoryMap.get(p.categoryName) ?? {
        category: p.categoryName,
        totalStock: 0,
        productCount: 0,
        criticalCount: 0,
      };
      entry.totalStock += p.stockQuantity;
      entry.productCount += 1;
      if (p.stockQuantity <= 5) entry.criticalCount += 1;
      categoryMap.set(p.categoryName, entry);
    }
    const categories = Array.from(categoryMap.values());

    let summaryText = '';

    if (apiKey) {
      const promptData = {
        totalProducts: products.length,
        totalUnits,
        totalInventoryValue: formatPriceTRY(totalInventoryValueCents),
        outOfStockCount: outOfStock.length,
        criticalCount: critical.length,
        healthyCount: healthy.length,
        categories,
        products: products.map((p) => ({
          title: p.title,
          category: p.categoryName,
          stock: p.stockQuantity,
          sold: p.soldQuantity,
          active: p.isActive,
          price: p.priceLabel,
        })),
      };

      const systemPrompt = `Sen VisionDevStudio e-ticaret yöneticisinin stok analisti yapay zekasısın.
Sadece aşağıdaki GERÇEK VERİTABANI STOK VERİLERİNE dayanarak yöneticiye kısa, net ve aksiyon odaklı bir Türkçe stok bilgilendirmesi yaz.

KURALLAR:
1. Düz metin (plain text) yaz; markdown başlık (#), yıldız (**), tablo veya kod bloğu kullanma.
2. Kısa paragraflar ve tire (-) ile madde işaretleri kullan.
3. Şu 3 başlığı kapsa:
   - Genel Stok Özeti (toplam ürün, toplam adet, envanter değeri)
   - Acil Aksiyon Gerektirenler (tükenen veya 5 adet ve altındaki kritik ürünler)
   - Kategori ve Satış Önerisi (hangi kategoride stok yoğunluğu veya satış hareketi var)
4. Veride olmayan hiçbir sayı, ürün veya tahmin uydurma.

VERİLER:
${JSON.stringify(promptData)}`;

      try {
        const openRouterRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          signal: AbortSignal.timeout(8500),
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
            'X-Title': 'VisionDevStudio Admin Stock Analyst',
          },
          body: JSON.stringify({
            model,
            temperature: 0.2,
            max_tokens: 500,
            reasoning: { effort: 'none' },
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: 'Güncel stok durumunu yönetici için özetle.' },
            ],
          }),
        });

        if (openRouterRes.ok) {
          const completion = (await openRouterRes.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          summaryText = (completion.choices?.[0]?.message?.content ?? '').trim();
        }
      } catch (fetchErr) {
        console.warn('Admin AI stock report timeout/fallback triggered:', fetchErr);
      }
    }

    if (!summaryText) {
      const criticalNames = [...outOfStock, ...critical]
        .slice(0, 5)
        .map((p) => `${p.title} (${p.stockQuantity} adet)`)
        .join(', ');

      summaryText = [
        `Genel Stok Özeti: Mağazada toplam ${products.length} ürün ve ${totalUnits} adet stok bulunuyor. Toplam envanter değeri ${formatPriceTRY(totalInventoryValueCents)}.`,
        `Acil Aksiyon: ${outOfStock.length} ürün tamamen tükenmiş, ${critical.length} ürün kritik seviyede (5 adet ve altı).${criticalNames ? ` Öncelikli ürünler: ${criticalNames}.` : ''}`,
        `Sağlıklı Stok: ${healthy.length} ürün yeterli stok seviyesinde bulunuyor.`,
      ].join('\n\n');
    }

    return NextResponse.json({
      summaryText,
      generatedAt: new Date().toISOString(),
      metrics: {
        totalProducts: products.length,
        totalUnits,
        totalInventoryValueCents,
        outOfStockCount: outOfStock.length,
        criticalCount: critical.length,
        healthyCount: healthy.length,
      },
      categories,
      products,
    });
  } catch (error) {
    console.error('GET /api/admin/ai-stock-report error:', error);
    return NextResponse.json(
      { error: 'Stok analizi oluşturulamadı.' },
      { status: 500 }
    );
  }
}
