import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { Product } from '@/types/ecommerce';
import { formatPriceTRY } from '@/lib/format';

export const dynamic = 'force-dynamic';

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
  // Try direct JSON parse first
  try {
    return JSON.parse(trimmed) as ParsedAssistantJson;
  } catch {
    // Try extracting JSON block from markdown fences or surrounding text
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

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    const model =
      process.env.OPENROUTER_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b:free';

    if (!apiKey) {
      return NextResponse.json(
        { error: 'OpenRouter API anahtarı yapılandırılmamış.' },
        { status: 500 }
      );
    }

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
    const productById = new Map<string, Product>();
    for (const p of catalogProducts) {
      productById.set(p.id, p);
    }

    const catalogSummary = catalogProducts.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category_name || 'Genel',
      price: formatPriceTRY(p.price_cents),
      price_tl: Number((p.price_cents / 100).toFixed(2)),
      stock: p.stock_quantity,
      description: p.description,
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

    const openRouterRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'X-Title': 'VisionDevStudio AI Shopping Assistant',
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 900,
        messages: [
          { role: 'system', content: systemPrompt },
          ...sanitizedMessages,
        ],
      }),
    });

    if (!openRouterRes.ok) {
      const errText = await openRouterRes.text();
      console.error('OpenRouter API error:', openRouterRes.status, errText);
      return NextResponse.json(
        { error: 'Yapay zeka servisinden yanıt alınamadı.' },
        { status: 502 }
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
    const parsed = parseAssistantOutput(rawContent);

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
      reply:
        parsed.reply?.trim() ||
        'Size uygun ürünleri aşağıda listeledim.',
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
