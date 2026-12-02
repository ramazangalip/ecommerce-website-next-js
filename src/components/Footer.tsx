import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Truck, Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer
      className="border-t border-[var(--p-border)] bg-[#0a0a0a] px-4 py-14 text-[#efefef] sm:px-6 lg:px-8"
    >
      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#151515]">
              <svg viewBox="0 0 28 28" className="h-5 w-5" aria-hidden="true">
                <circle
                  cx="14"
                  cy="14"
                  r="9.5"
                  fill="none"
                  stroke="#efefef"
                  strokeWidth="2.4"
                />
                <circle cx="19.5" cy="8.5" r="2.6" fill="#b11226" />
              </svg>
            </div>
            <span className="text-lg font-medium tracking-[-0.02em] text-white">
              VisionDevStudio
            </span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#8c8c8c]">
            Geliştirici donanımları, masaüstü ekipmanları ve akıllı giyilebilir
            ürünler için doğrulanmış stok ve güvenli ödeme altyapısı.
          </p>
        </div>

        <div className="space-y-3 text-sm md:col-span-3">
          <h3 className="font-mono-spec text-xs font-medium uppercase tracking-[0.14em] text-[#8c8c8c]">
            Bağlantılar
          </h3>
          <ul className="space-y-2 text-[#efefef]">
            <li>
              <Link href="/#vitrin" className="transition-colors hover:text-white/70">
                3D Vitrin
              </Link>
            </li>
            <li>
              <Link href="/#urunler" className="transition-colors hover:text-white/70">
                Ürün Kataloğu
              </Link>
            </li>
            <li>
              <Link href="/profile" className="transition-colors hover:text-white/70">
                Siparişlerim &amp; Profil
              </Link>
            </li>
            <li>
              <Link href="/admin" className="transition-colors hover:text-white/70">
                Yönetici Paneli
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3 text-sm md:col-span-4">
          <h3 className="font-mono-spec text-xs font-medium uppercase tracking-[0.14em] text-[#8c8c8c]">
            Altyapı &amp; Destek
          </h3>
          <div className="flex items-center gap-2.5 text-[#efefef]">
            <ShieldCheck className="h-4 w-4 text-[#b11226]" />
            <span>256-Bit SSL &amp; Stripe Güvenli Ödeme</span>
          </div>
          <div className="flex items-center gap-2.5 text-[#efefef]">
            <Truck className="h-4 w-4 text-[#b11226]" />
            <span>24 Saat İçinde Kargoya Teslim</span>
          </div>
          <div className="flex items-center gap-2.5 text-[#efefef]">
            <Mail className="h-4 w-4 text-[#b11226]" />
            <span className="font-mono-spec text-xs">ramazansaidgalip@gmail.com</span>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 flex max-w-7xl flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#8c8c8c] sm:flex-row sm:items-center">
        <span>© {new Date().getFullYear()} VisionDevStudio. Tüm hakları saklıdır.</span>
        <span className="font-mono-spec text-[11px]">TR / TRY • KDV DAHİL FİYATLANDIRMA</span>
      </div>
    </footer>
  );
}
