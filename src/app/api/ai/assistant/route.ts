import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { Product } from '@/types/ecommerce';
import { formatPriceTRY } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

interface ParsedAssistantJson {
  reply?: string;
  recommendedProductIds?: string[];
}

function parseAssistantOutput(raw: string): ParsedAssistantJson {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as ParsedAssistantJson;
  } catch {
    const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]) as ParsedAssistantJson;
      } catch {
        // fall through
      }
    }
  }
  return { reply: trimmed, recommendedProductIds: [] };
}

function buildFallbackRecommendation(
  userQuery: string,
  catalogProducts: Product[]
): { reply: string; products: Product[] } {
  const q = userQuery.toLowerCase();
  const inStock = catalogProducts.filter((p) => p.stock_quantity > 0);
  const pool = inStock.length > 0 ? inStock : catalogProducts;

  // Check for budget number (e.g. "5000 tl", "3000")
  const budgetMatch = q.match(/(\d[\d.]*)\s*(?:tl|₺|lira)?/);
  const maxTl = budgetMatch ? Number(budgetMatch[1].replace(/\./g, '')) : null;

  const keywords = q
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  const scored = pool.map((p) => {
    let score = p.stock_quantity > 0 ? 1 : 0;
    const hay = `${p.title} ${p.category_name || ''} ${p.description}`.toLowerCase();
    for (const kw of keywords) {
      if (hay.includes(kw)) score += 3;
    }
    if (maxTl && p.price_cents / 100 <= maxTl) {
      score += 4;
    }
    if (q.includes('ucuz') || q.includes('uygun') || q.includes('ekonomik')) {
      score += Math.max(0, 5 - p.price_cents / 200000);
    }
    return { product: p, score };
  });

  scored.sort((a, b) => b.score - a.score || a.product.price_cents - b.product.price_cents);
  const picked = scored.slice(0, 3).map((s) => s.product);

  const top = picked[0];
  const reply =
    picked.length > 0 && top
      ? `Canlı kataloğumuzdan talebinize en uygun seçenek: ${top.title} (${formatPriceTRY(top.price_cents)}, ${top.stock_quantity > 0 ? `${top.stock_quantity} adet stokta` : 'tükendi'}). Diğer önerileri aşağıdan inceleyip doğrudan sepete ekleyebilirsiniz.`
      : 'Şu anda kataloğumuzda aktif ürün bulunamadı.';

  return { reply, products: picked };
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    const model =
      process.env.OPENROUTER_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b:free';

    const body = (await req.json()) as {
      messages?: ChatMessageInput[];
    };

    const incoming = Array.isArray(body.messages) ? body.messages : [];
    const sanitizedMessages = incoming
      .filter(
        (m) =>
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0
      )
      .slice(-8)
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 1000),
      }));

    if (sanitizedMessages.length === 0) {
      return NextResponse.json(
        { error: 'Lütfen bir soru veya mesaj yazın.' },
        { status: 400 }
      );
    }

    const productsRes = await query<Product>(`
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
      ORDER BY p.stock_quantity DESC, p.created_at DESC
    `);

    const catalogProducts = productsRes.rows;
    const lastUserMessage =
      [...sanitizedMessages].reverse().find((m) => m.role === 'user')?.content ?? '';

    if (!apiKey) {
      return NextResponse.json(
        buildFallbackRecommendation(lastUserMessage, catalogProducts)
      );
    }

    const productById = new Map<string, Product>();
    for (const p of catalogProducts) {
      productById.set(p.id, p);
    }

    const catalogSummary = catalogProducts.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category_name || 'Genel',
      price: formatPriceTRY(p.price_cents),
      stock: p.stock_quantity,
      description: p.description.slice(0, 140),
    }));

    const systemPrompt = `Sen VisionDevStudio e-ticaret mağazasının akıllı alışveriş asistanısın.
Kullanıcıya Türkçe, net, samimi ve profesyonel yardımcı ol.

KURALLAR:
1. Yalnızca aşağıdaki CANLI VERİTABANI KATALOĞU içindeki gerçek ürünleri öner. Katalogda olmayan hiçbir ürün, fiyat veya stok uydurma.
2. Stok 0 olan ürünleri önerirken tükendiğini açıkça belirt; önceliği stok > 0 olan ürünlere ver.
3. Cevabını mutlaka geçerli JSON formatında döndür, başka hiçbir metin ekleme:
{"reply": "Kullanıcıya kısa ve yardımcı Türkçe yanıt", "recommendedProductIds": ["ürün-id-1", "ürün-id-2"]}
4. Önerdiğin ürün yoksa "recommendedProductIds" alanını [] olarak bırak; en fazla 3 ürün ID'si ekle.

CANLI VERİTABANI KATALOĞU:
${JSON.stringify(catalogSummary)}`;

    let openRouterRes: Response;
    try {
      openRouterRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        signal: AbortSignal.timeout(8500),
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
          'X-Title': 'VisionDevStudio AI Shopping Assistant',
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: 450,
          reasoning: { effort: 'none' },
          messages: [
            { role: 'system', content: systemPrompt },
            ...sanitizedMessages,
          ],
        }),
      });
    } catch (fetchErr) {
      console.warn('OpenRouter timeout/network fallback triggered:', fetchErr);
      return NextResponse.json(
        buildFallbackRecommendation(lastUserMessage, catalogProducts)
      );
    }

    if (!openRouterRes.ok) {
      console.warn('OpenRouter API fallback triggered:', openRouterRes.status);
      return NextResponse.json(
        buildFallbackRecommendation(lastUserMessage, catalogProducts)
      );
    }

    const completion = (await openRouterRes.json()) as {
      choices?: Array<{
        message?: {
          content?: string;
        };
      }>;
    };

    const rawContent = completion.choices?.[0]?.message?.content ?? '';
    if (!rawContent.trim()) {
      console.warn('OpenRouter returned empty content, using catalog fallback');
      return NextResponse.json(
        buildFallbackRecommendation(lastUserMessage, catalogProducts)
      );
    }

    const parsed = parseAssistantOutput(rawContent);
    if (!parsed.reply?.trim()) {
      return NextResponse.json(
        buildFallbackRecommendation(lastUserMessage, catalogProducts)
      );
    }

    const recommendedProducts: Product[] = [];
    const seen = new Set<string>();
    for (const id of parsed.recommendedProductIds ?? []) {
      const found = productById.get(id);
      if (found && !seen.has(found.id)) {
        seen.add(found.id);
        recommendedProducts.push(found);
      }
    }

    return NextResponse.json({
      reply: parsed.reply.trim(),
      products: recommendedProducts.slice(0, 3),
    });
  } catch (error) {
    console.error('POST /api/ai/assistant error:', error);
    return NextResponse.json(
      { error: 'Alışveriş asistanı şu anda yanıt veremiyor.' },
      { status: 500 }
    );
  }
}
