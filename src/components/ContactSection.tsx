'use client';

import React, { useState } from 'react';
import {
  Mail,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import Geometric3DCanvas from '@/components/Geometric3DCanvas';

export default function ContactSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });

      const data = (await res.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Mesaj gönderilemedi.' });
      } else {
        setFeedback({
          type: 'ok',
          text:
            data.message ||
            'Mesajınız başarıyla gönderildi. En kısa sürede dönüş yapılacaktır.',
        });
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setFeedback({ type: 'err', text: 'Sunucuya bağlanırken bir hata oluştu.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      id="iletisim"
      className="relative overflow-hidden border-t border-[var(--p-border)] px-4 py-20 sm:px-6 lg:px-8"
    >
      {/* 3D Wave Terrain Canvas */}
      <Geometric3DCanvas
        variant="wave"
        className="absolute inset-0 z-0 h-full w-full opacity-75"
      />

      <div className="relative z-10 mx-auto grid max-w-7xl items-start gap-10 lg:grid-cols-12">
        {/* Left Info Column */}
        <div className="space-y-6 lg:col-span-5">
          <div>
            <span className="font-mono-spec text-xs uppercase tracking-[0.14em] text-[var(--p-accent)]">
              Doğrudan İletişim
            </span>
            <h2 className="mt-1.5 text-3xl font-medium tracking-[-0.025em] text-[var(--p-ink)] sm:text-4xl">
              Bize Ulaşın
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--p-muted)]">
              Sipariş, toplu donanım tedariki veya teknik destek talepleriniz için
              formu doldurun; mesajınız doğrudan e-posta kutumuza iletilir.
            </p>
          </div>

          <div className="space-y-3">
            <div className="preserve-3d surface-card rounded-xl p-4 transition-transform duration-200 hover:[transform:perspective(800px)_rotateX(3deg)_rotateY(-3deg)_translateY(-2px)]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)]">
                  <Mail className="h-4 w-4 text-[var(--p-accent)]" />
                </div>
                <div>
                  <div className="font-mono-spec text-[11px] uppercase tracking-wider text-[var(--p-muted)]">
                    E-posta
                  </div>
                  <div className="font-mono-spec text-xs font-medium text-[var(--p-ink)]">
                    ramazansaidgalip@gmail.com
                  </div>
                </div>
              </div>
            </div>

            <div className="preserve-3d surface-card rounded-xl p-4 transition-transform duration-200 hover:[transform:perspective(800px)_rotateX(3deg)_rotateY(-3deg)_translateY(-2px)]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)]">
                  <Clock className="h-4 w-4 text-[var(--p-accent)]" />
                </div>
                <div>
                  <div className="font-mono-spec text-[11px] uppercase tracking-wider text-[var(--p-muted)]">
                    Yanıt Süresi
                  </div>
                  <div className="text-xs font-medium text-[var(--p-ink)]">
                    Aynı gün içinde doğrudan e-posta yanıtı
                  </div>
                </div>
              </div>
            </div>

            <div className="preserve-3d surface-card rounded-xl p-4 transition-transform duration-200 hover:[transform:perspective(800px)_rotateX(3deg)_rotateY(-3deg)_translateY(-2px)]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--p-accent)]" />
                </div>
                <div>
                  <div className="font-mono-spec text-[11px] uppercase tracking-wider text-[var(--p-muted)]">
                    Garanti &amp; Destek
                  </div>
                  <div className="text-xs font-medium text-[var(--p-ink)]">
                    Sipariş numaranızı belirterek hızlı destek alın
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 3D Elevated Form Card */}
        <div className="surface-card rounded-2xl p-6 sm:p-8 lg:col-span-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            {feedback && (
              <div
                className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs ${
                  feedback.type === 'ok'
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200'
                    : 'border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-200'
                }`}
              >
                {feedback.type === 'ok' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-name"
                  className="font-mono-spec mb-1.5 block text-[11px] uppercase tracking-wider text-[var(--p-muted)]"
                >
                  Ad Soyad
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  placeholder="Adınız Soyadınız"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-3.5 text-sm text-[var(--p-ink)] placeholder-[var(--p-muted)] focus:border-[var(--p-ink)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-email"
                  className="font-mono-spec mb-1.5 block text-[11px] uppercase tracking-wider text-[var(--p-muted)]"
                >
                  E-posta Adresiniz
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  placeholder="ornek@alanadi.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-3.5 text-sm text-[var(--p-ink)] placeholder-[var(--p-muted)] focus:border-[var(--p-ink)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="font-mono-spec mb-1.5 block text-[11px] uppercase tracking-wider text-[var(--p-muted)]"
              >
                Konu
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                placeholder="Sipariş durumu, ürün bilgisi veya iş birliği"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="h-11 w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-3.5 text-sm text-[var(--p-ink)] placeholder-[var(--p-muted)] focus:border-[var(--p-ink)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="font-mono-spec mb-1.5 block text-[11px] uppercase tracking-wider text-[var(--p-muted)]"
              >
                Mesajınız
              </label>
              <textarea
                id="contact-message"
                required
                rows={4}
                placeholder="Mesajınızı buraya yazın..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-3.5 py-2.5 text-sm text-[var(--p-ink)] placeholder-[var(--p-muted)] focus:border-[var(--p-ink)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="btn-step inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--p-accent)] px-6 text-sm font-medium text-[var(--p-accent-ink)] hover:bg-[var(--p-accent-hover)] disabled:opacity-60 sm:w-auto"
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Gönderiliyor...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Mesaj Gönder</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
