'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  Bot,
  Send,
  X,
  ShoppingCart,
  Loader2,
  Sparkles,
  Check,
} from 'lucide-react';
import { Product } from '@/types/ecommerce';
import { formatPriceTRY } from '@/lib/format';
import { useCart } from '@/context/CartContext';

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: Product[];
}

const STARTER_PROMPTS = [
  'Yazılım geliştirme için hangi ürünleri önerirsin?',
  'Stokta olan en uygun fiyatlı ürün hangisi?',
  'Masaüstü çalışma alanım için öneri yap',
];

export default function ShoppingAssistant() {
  const pathname = usePathname();
  const { addItem } = useCart();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Merhaba! Ben VisionDevStudio alışveriş asistanıyım. İhtiyacınızı veya bütçenizi yazın, canlı stoktaki en uygun donanımları hemen önereyim.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const apiMessages = nextMessages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 12000);

      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
      });
      window.clearTimeout(timeoutId);

      const data = (await res.json()) as {
        reply?: string;
        products?: Product[];
        error?: string;
      };

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: data.error || 'Şu anda yanıt veremiyorum, lütfen tekrar deneyin.',
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: data.reply || 'Önerilerimi aşağıda görebilirsiniz.',
            products: data.products ?? [],
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: 'Bağlantı hatası oluştu, lütfen tekrar deneyin.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleQuickAdd = (product: Product) => {
    addItem(product, 1);
    setAddedProductId(product.id);
    window.setTimeout(() => setAddedProductId(null), 1500);
  };

  return (
    <>
      {/* Floating Trigger Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Akıllı Alışveriş Asistanını Aç"
          className="btn-step fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2.5 rounded-full border border-[var(--p-border-strong)] bg-[var(--p-ink)] px-5 text-sm font-medium text-[var(--p-bg)] shadow-2xl hover:bg-[var(--p-accent)] hover:text-[var(--p-accent-ink)]"
        >
          <Sparkles className="h-4 w-4 text-[var(--p-accent)] group-hover:text-white" />
          <span>Asistana Sor</span>
        </button>
      )}

      {/* Assistant Chat Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="VisionDevStudio Alışveriş Asistanı"
          className="surface-card fixed bottom-5 right-5 z-50 flex h-[540px] max-h-[82vh] w-[calc(100vw-2.5rem)] max-w-[400px] flex-col overflow-hidden rounded-2xl border border-[var(--p-border-strong)] shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--p-border)] bg-[var(--p-bg)] px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--p-accent)] text-[var(--p-accent-ink)]">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-medium text-[var(--p-ink)]">
                  Akıllı Alışveriş Asistanı
                </div>
                <div className="font-mono-spec text-[10px] uppercase tracking-wider text-[var(--p-muted)]">
                  Canlı Katalog • Nemotron 3 Ultra
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Asistanı Kapat"
              className="rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] p-1.5 text-[var(--p-muted)] hover:text-[var(--p-ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-4 overflow-y-auto bg-[var(--p-surface)] p-4"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                      : 'border border-[var(--p-border)] bg-[var(--p-bg)] text-[var(--p-ink)]'
                  }`}
                >
                  {msg.content}
                </div>

                {/* Recommended Product Cards */}
                {msg.products && msg.products.length > 0 && (
                  <div className="mt-2.5 w-full space-y-2">
                    {msg.products.map((prod) => {
                      const outOfStock = prod.stock_quantity <= 0;
                      const justAdded = addedProductId === prod.id;
                      return (
                        <div
                          key={prod.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--p-border)] bg-[var(--p-bg)] p-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <img
                              src={prod.image_url}
                              alt={prod.title}
                              className="h-11 w-11 shrink-0 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] object-contain p-1"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-[var(--p-ink)]">
                                {prod.title}
                              </p>
                              <div className="font-mono-spec mt-0.5 flex items-center gap-2 text-[11px] text-[var(--p-muted)]">
                                <span className="font-semibold text-[var(--p-ink)]">
                                  {formatPriceTRY(prod.price_cents)}
                                </span>
                                <span>•</span>
                                <span>
                                  {outOfStock ? 'Tükendi' : `Stok: ${prod.stock_quantity}`}
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => handleQuickAdd(prod)}
                            className="btn-step inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[var(--p-ink)] px-2.5 text-[11px] font-medium text-[var(--p-bg)] hover:bg-[var(--p-accent)] hover:text-[var(--p-accent-ink)] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {justAdded ? (
                              <>
                                <Check className="h-3 w-3" />
                                <span>Eklendi</span>
                              </>
                            ) : (
                              <>
                                <ShoppingCart className="h-3 w-3" />
                                <span>Ekle</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-[var(--p-muted)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--p-accent)]" />
                <span>Katalog taranıyor ve yanıt hazırlanıyor...</span>
              </div>
            )}

            {messages.length === 1 && !loading && (
              <div className="space-y-1.5 pt-1">
                <span className="font-mono-spec block text-[10px] uppercase tracking-wider text-[var(--p-muted)]">
                  Örnek Sorular
                </span>
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="block w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-3 py-2 text-left text-xs text-[var(--p-ink)] transition-colors hover:border-[var(--p-accent)]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[var(--p-border)] bg-[var(--p-bg)] p-3"
          >
            <input
              type="text"
              placeholder="Bütçe veya ürün ihtiyacınızı yazın..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              className="h-10 flex-1 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface)] px-3 text-xs text-[var(--p-ink)] placeholder-[var(--p-muted)] focus:border-[var(--p-ink)] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Gönder"
              className="btn-step inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--p-accent)] text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
