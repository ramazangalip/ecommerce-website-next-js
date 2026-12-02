-- VisionDevStudio Demo Seed Data
INSERT INTO categories (name, slug) VALUES
  ('Elektronik', 'elektronik'),
  ('Aksesuar & Giyilebilir', 'aksesuar'),
  ('Erkek Giyim', 'erkek-giyim'),
  ('Kadın Giyim', 'kadin-giyim'),
  ('Çalışma Alanı', 'calisma-alani')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (category_id, title, slug, description, price_cents, stock_quantity, image_url, is_active)
SELECT
  c.id,
  p.title,
  p.slug,
  p.description,
  p.price_cents,
  p.stock_quantity,
  p.image_url,
  p.is_active
FROM (
  VALUES
    (
      'elektronik',
      'ASUS TUF Gaming A15 Dizüstü Bilgisayar',
      'asus-tuf-gaming-a15',
      '144Hz IPS ekran, yüksek performanslı soğutma mimarisi ve yeni nesil işlemci ile geliştiriciler ve oyuncular için üstün güç.',
      3499900,
      4,
      '/ürün1.png',
      true
    ),
    (
      'elektronik',
      'VisionKey Pro Mekanik Klavye (RGB)',
      'visionkey-pro-mekanik-klavye',
      'Alüminyum kasa, hot-swappable sessiz tactile switchler ve düşük gecikmeli kablosuz bağlantı.',
      389900,
      14,
      '/products/keyboard.svg',
      true
    ),
    (
      'aksesuar',
      'Xiaomi Redmi Watch 3 Akıllı Saat',
      'xiaomi-redmi-watch-3',
      '1.75 inç AMOLED ekran, dahili GPS, Bluetooth arama ve 12 güne kadar pil ömrü ile günlük performans takibi.',
      219900,
      18,
      '/ürün4.png',
      true
    ),
    (
      'aksesuar',
      'NovaPulse ANC Stüdyo Kulaklık',
      'novapulse-anc-studyo-kulaklik',
      'Hibrit aktif gürültü engelleme, 40mm neodim sürücüler ve 45 saat kesintisiz kablosuz çalma süresi.',
      459900,
      3,
      '/products/headphones.svg',
      true
    ),
    (
      'calisma-alani',
      'AeroDock 11-in-1 Thunderbolt Hub',
      'aerodock-11-in-1-hub',
      'Çift 4K 60Hz HDMI çıkışı, 100W PD şarj desteği ve 10Gbps veri aktarımı sunan uzay grisi alüminyum dock.',
      279900,
      9,
      '/products/dock.svg',
      true
    ),
    (
      'calisma-alani',
      'HaloBeam Monitör Işık Barı',
      'halobeam-monitor-isik-bari',
      'Ekranda yansıma yapmayan asimetrik optik tasarım, dokunmatik parlaklık ve renk sıcaklığı kontrolü.',
      164900,
      2,
      '/products/lightbar.svg',
      true
    ),
    (
      'erkek-giyim',
      'Bisiklet Yaka Organik Pamuk Sweatshirt',
      'bisiklet-yaka-yesil-sweatshirt',
      '3 iplik şardonlu %100 organik pamuk dokuma, rahat kesim ve nefes alabilen premium kumaş.',
      64900,
      25,
      '/ürün2.png',
      true
    ),
    (
      'kadin-giyim',
      'Siyah Palazzo Yüksek Bel Pantolon',
      'siyah-palazzo-kadin-pantolon',
      'Akışkan dokusu ve modern geniş paça kesimiyle gün boyu konfor ve şıklık sunan tasarım.',
      79900,
      16,
      '/ürün3.png',
      true
    )
) AS p(cat_slug, title, slug, description, price_cents, stock_quantity, image_url, is_active)
JOIN categories c ON c.slug = p.cat_slug
ON CONFLICT (slug) DO NOTHING;

-- Demo Orders (idempotent via order_number)
INSERT INTO orders (order_number, customer_email, customer_name, shipping_address, total_cents, status, stripe_session_id)
VALUES
  ('VDS-2026-1001', 'ahmet.yilmaz@example.com', 'Ahmet Yılmaz', 'Levent Mah. Büyükdere Cad. No:185 Beşiktaş / İstanbul', 3499900, 'delivered', 'cs_test_demo_1001'),
  ('VDS-2026-1002', 'zeynep.kaya@example.com', 'Zeynep Kaya', 'Çankaya Mah. Atatürk Bulvarı No:94 Çankaya / Ankara', 679800, 'shipped', 'cs_test_demo_1002'),
  ('VDS-2026-1003', 'mert.demir@example.com', 'Mert Demir', 'Alsancak Mah. Kıbrıs Şehitleri Cad. No:42 Konak / İzmir', 459900, 'preparing', 'cs_test_demo_1003'),
  ('VDS-2026-1004', 'elif.arslan@example.com', 'Elif Arslan', 'Nilüfer Mah. FSM Bulvarı No:18 Nilüfer / Bursa', 144800, 'paid', 'cs_test_demo_1004')
ON CONFLICT (order_number) DO NOTHING;

INSERT INTO order_items (order_id, product_id, product_title_snapshot, unit_price_cents, quantity)
SELECT o.id, p.id, p.title, p.price_cents, 1
FROM orders o
JOIN products p ON p.slug = 'asus-tuf-gaming-a15'
WHERE o.order_number = 'VDS-2026-1001'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id);

INSERT INTO order_items (order_id, product_id, product_title_snapshot, unit_price_cents, quantity)
SELECT o.id, p.id, p.title, p.price_cents, 1
FROM orders o
JOIN products p ON p.slug = 'visionkey-pro-mekanik-klavye'
WHERE o.order_number = 'VDS-2026-1002'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.product_id = p.id);

INSERT INTO order_items (order_id, product_id, product_title_snapshot, unit_price_cents, quantity)
SELECT o.id, p.id, p.title, p.price_cents, 1
FROM orders o
JOIN products p ON p.slug = 'aerodock-11-in-1-hub'
WHERE o.order_number = 'VDS-2026-1002'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.product_id = p.id);

INSERT INTO order_items (order_id, product_id, product_title_snapshot, unit_price_cents, quantity)
SELECT o.id, p.id, p.title, p.price_cents, 1
FROM orders o
JOIN products p ON p.slug = 'novapulse-anc-studyo-kulaklik'
WHERE o.order_number = 'VDS-2026-1003'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id);

INSERT INTO order_items (order_id, product_id, product_title_snapshot, unit_price_cents, quantity)
SELECT o.id, p.id, p.title, p.price_cents, 1
FROM orders o
JOIN products p ON p.slug = 'bisiklet-yaka-yesil-sweatshirt'
WHERE o.order_number = 'VDS-2026-1004'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.product_id = p.id);

INSERT INTO order_items (order_id, product_id, product_title_snapshot, unit_price_cents, quantity)
SELECT o.id, p.id, p.title, p.price_cents, 1
FROM orders o
JOIN products p ON p.slug = 'siyah-palazzo-kadin-pantolon'
WHERE o.order_number = 'VDS-2026-1004'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.product_id = p.id);
