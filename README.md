# VisionDevStudio — Yeni Nesil 3D E-Ticaret Demo

**Antigravity Design** prensipleriyle tasarlanmış, glassmorphism, 3D CSS perspektif ve GSAP animasyonları kullanan modern e-ticaret demo uygulaması. Supabase PostgreSQL veritabanı, Stripe Test Modu ödemeler ve korumalı yönetici paneli ile uçtan uca çalışır.

## 🏗️ Teknoloji Mimarisi

| Katman | Teknoloji |
|--------|-----------|
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS |
| Tasarım | Antigravity Design — Glassmorphism, GSAP ScrollTrigger, 3D CSS Transforms |
| Veritabanı | Supabase PostgreSQL (Transaction Pooler port 6543) |
| Ödeme | Stripe Test Modu (Checkout Sessions + Webhook) |
| Auth | ADMIN_PASSWORD tabanlı sunucu taraflı cookie oturumu (HMAC-SHA256) |

## 📂 Proje Yapısı

```
src/
├── app/
│   ├── page.tsx                 # Ana sayfa (3D Hero + Katalog)
│   ├── layout.tsx               # Root layout (CartProvider)
│   ├── checkout/
│   │   ├── success/page.tsx     # Başarılı ödeme
│   │   └── cancel/page.tsx      # İptal edilen ödeme
│   ├── admin/
│   │   ├── login/page.tsx       # Yönetici giriş
│   │   └── (protected)/
│   │       ├── layout.tsx       # Auth korumalı layout
│   │       ├── page.tsx         # Genel Bakış Dashboard
│   │       ├── products/page.tsx# Ürün & Stok Yönetimi
│   │       └── orders/page.tsx  # Sipariş Yönetimi
│   └── api/
│       ├── products/route.ts    # GET ürün listesi
│       ├── checkout/session/route.ts  # POST Stripe session oluştur
│       ├── webhooks/stripe/route.ts   # Stripe webhook handler
│       ├── orders/session/[sessionId]/route.ts
│       └── admin/
│           ├── auth/route.ts    # Login/Logout/Status
│           ├── overview/route.ts
│           ├── products/route.ts & [id]/route.ts
│           └── orders/route.ts & [id]/route.ts
├── components/
│   ├── Navbar.tsx               # Glassmorphism navbar
│   ├── Hero3D.tsx               # 3D isometric ürün vitrini
│   ├── ProductCatalog.tsx       # Filtrelenebilir ürün grid
│   ├── CartDrawer.tsx           # Sepet drawer + checkout form
│   ├── Footer.tsx
│   └── admin/AdminShell.tsx     # Admin sidebar layout
├── context/CartContext.tsx       # Client-side sepet state
├── lib/
│   ├── db.ts                    # PostgreSQL pool (prepared statement'sız)
│   ├── stripe.ts                # Stripe SDK singleton
│   ├── admin-auth.ts            # HMAC session token
│   └── format.ts                # TRY formatlama, slug, durum etiketleri
├── types/ecommerce.ts
db/
├── schema.sql                   # DDL
├── seed.sql                     # Demo verileri
scripts/
└── setup-db.mjs                 # Schema + Seed çalıştırıcı
```

## 🚀 Kurulum ve Çalıştırma

### 1. Bağımlılıkları Kur
```bash
npm install
```

### 2. Ortam Değişkenlerini Ayarla
`.env.example` dosyasını `.env.local` olarak kopyala ve değerleri doldur:
```bash
cp .env.example .env.local
```

### 3. Veritabanını Oluştur
```bash
npm run db:setup
```
Bu komut Supabase PostgreSQL üzerinde tabloları oluşturur ve Türkçe demo verileri yükler.

### 4. Geliştirme Sunucusunu Başlat
```bash
npm run dev
```
Tarayıcıda [http://localhost:3000](http://localhost:3000) adresini aç.

## 🧪 Stripe Test Akışı

1. Mağazadan ürün(ler)i sepete ekle
2. Sepette müşteri bilgilerini doldur → **"Stripe ile Güvenli Ödeme Yap"**
3. Stripe Checkout sayfasında test kartı kullan: `4242 4242 4242 4242` (herhangi tarih, CVC)
4. Başarılı ödeme sonrası `/checkout/success` sayfasında sipariş özeti görünür
5. Webhook ile sipariş `paid` olur ve stok atomik olarak düşer

### Yerel Webhook Testi (Stripe CLI)
```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
# Çıktıdaki whsec_... değerini .env.local'daki STRIPE_WEBHOOK_SECRET'a yapıştır
```

## 🔐 Yönetici Paneli

| URL | Açıklama |
|-----|----------|
| `/admin/login` | Parola ile giriş |
| `/admin` | Genel bakış dashboard |
| `/admin/products` | Ürün CRUD + tek tıkla stok |
| `/admin/orders` | Sipariş listeleme + durum güncelleme |

Varsayılan parola `.env.local` içindeki `ADMIN_PASSWORD` değeridir.

## 🛡️ Güvenlik Prensipleri

- **Sunucu taraflı fiyat hesaplama:** Fiyatlar client'tan alınmaz; her ödeme isteğinde DB'den güncel fiyat sorgulanır.
- **Atomik stok düşümü:** `UPDATE ... WHERE stock_quantity >= $qty` ile negatif stoğa düşme engellenir.
- **Idempotent webhook:** Zaten `paid` olan siparişte tekrar stok düşmez.
- **Webhook imza doğrulaması:** `stripe.webhooks.constructEvent` ile `STRIPE_WEBHOOK_SECRET` kontrol edilir.
- **HMAC-SHA256 admin oturumu:** 12 saat süreli, `httpOnly` ve `sameSite: lax` cookie.
