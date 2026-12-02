import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { formatDateTR, formatPriceTRY, ORDER_STATUS_META } from '@/lib/format';
import { OrderStatus } from '@/types/ecommerce';

export interface AdminReportData {
  periodLabel: string;
  generatedAt: string;
  orderStats: {
    totalOrders: number;
    paidOrders: number;
    pendingOrders: number;
    cancelledOrders: number;
    totalRevenueCents: number;
    avgOrderCents: number;
  };
  customerStats: {
    totalCustomers: number;
    newCustomers: number;
  };
  statusBreakdown: Array<{
    status: OrderStatus;
    count: number;
    revenueCents: number;
  }>;
  topProducts: Array<{
    title: string;
    soldQuantity: number;
    revenueCents: number;
  }>;
  inventory: {
    totalProducts: number;
    totalUnits: number;
    totalValueCents: number;
    outOfStockCount: number;
    criticalCount: number;
    healthyCount: number;
    criticalList: Array<{ title: string; stockQuantity: number; categoryName: string }>;
  };
  recentOrders: Array<{
    orderNumber: string;
    customerName: string;
    totalCents: number;
    status: OrderStatus;
    createdAt: string;
  }>;
}

let cachedFontBytes: Buffer | null = null;

async function getUnicodeFontBytes(): Promise<Buffer> {
  if (cachedFontBytes) return cachedFontBytes;
  const fontPath = path.join(process.cwd(), 'src', 'assets', 'fonts', 'arial.ttf');
  cachedFontBytes = await readFile(fontPath);
  return cachedFontBytes;
}

export async function generateAdminReportPdf(
  data: AdminReportData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);
  const font = await pdfDoc.embedFont(await getUnicodeFontBytes());

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const ink = rgb(0.04, 0.04, 0.04);
  const muted = rgb(0.38, 0.38, 0.38);
  const border = rgb(0.86, 0.86, 0.86);
  const accent = rgb(0.694, 0.071, 0.149); // #b11226
  const surface = rgb(0.96, 0.96, 0.95);
  const white = rgb(1, 1, 1);

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight;

  const ensureSpace = (needed: number) => {
    if (y - needed < 56) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - 44;
    }
  };

  // Header
  page.drawRectangle({
    x: 0,
    y: pageHeight - 98,
    width: pageWidth,
    height: 98,
    color: ink,
  });
  page.drawRectangle({
    x: 0,
    y: pageHeight - 102,
    width: pageWidth,
    height: 4,
    color: accent,
  });

  page.drawText('VisionDevStudio — Yönetici İstatistik Raporu', {
    x: 40,
    y: pageHeight - 44,
    size: 16,
    font,
    color: white,
  });
  page.drawText(`Dönem: ${data.periodLabel}`, {
    x: 40,
    y: pageHeight - 66,
    size: 9.5,
    font,
    color: rgb(0.84, 0.84, 0.84),
  });
  page.drawText(`Oluşturulma: ${formatDateTR(data.generatedAt)}`, {
    x: pageWidth - 210,
    y: pageHeight - 66,
    size: 9,
    font,
    color: rgb(0.84, 0.84, 0.84),
  });

  y = pageHeight - 128;

  // Section 1: KPI Summary
  page.drawText('1. DÖNEM SİPARİŞ VE CİRO ÖZETİ', {
    x: 40,
    y,
    size: 10.5,
    font,
    color: accent,
  });
  y -= 14;

  const kpiCards = [
    { label: 'Toplam Sipariş', value: String(data.orderStats.totalOrders) },
    { label: 'Ödenen / Tamamlanan', value: String(data.orderStats.paidOrders) },
    { label: 'Bekleyen / İptal', value: `${data.orderStats.pendingOrders} / ${data.orderStats.cancelledOrders}` },
    { label: 'Toplam Ciro', value: formatPriceTRY(data.orderStats.totalRevenueCents) },
    { label: 'Ortalama Sipariş', value: formatPriceTRY(data.orderStats.avgOrderCents) },
    { label: 'Dönem Yeni Müşteri', value: String(data.customerStats.newCustomers) },
    { label: 'Toplam Müşteri', value: String(data.customerStats.totalCustomers) },
    { label: 'Envanter Değeri', value: formatPriceTRY(data.inventory.totalValueCents) },
  ];

  const cardW = (pageWidth - 80 - 20) / 3;
  for (let i = 0; i < kpiCards.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = 40 + col * (cardW + 10);
    const cy = y - row * 54 - 46;

    page.drawRectangle({
      x: cx,
      y: cy,
      width: cardW,
      height: 46,
      color: surface,
      borderColor: border,
      borderWidth: 1,
    });
    page.drawText(kpiCards[i].label, {
      x: cx + 10,
      y: cy + 29,
      size: 8,
      font,
      color: muted,
    });
    page.drawText(kpiCards[i].value, {
      x: cx + 10,
      y: cy + 11,
      size: 11,
      font,
      color: ink,
    });
  }

  y -= 180;

  // Section 2: Status Breakdown & Inventory Health
  ensureSpace(130);
  page.drawText('2. SİPARİŞ DURUM DAĞILIMI VE STOK SAĞLIĞI', {
    x: 40,
    y,
    size: 10.5,
    font,
    color: accent,
  });
  y -= 18;

  const halfW = (pageWidth - 80 - 16) / 2;
  const boxH = 112;
  page.drawRectangle({
    x: 40,
    y: y - boxH,
    width: halfW,
    height: boxH,
    color: surface,
    borderColor: border,
    borderWidth: 1,
  });
  page.drawRectangle({
    x: 40 + halfW + 16,
    y: y - boxH,
    width: halfW,
    height: boxH,
    color: surface,
    borderColor: border,
    borderWidth: 1,
  });

  page.drawText('Sipariş Durumları', {
    x: 50,
    y: y - 16,
    size: 9,
    font,
    color: ink,
  });
  data.statusBreakdown.slice(0, 6).forEach((s, idx) => {
    const label = ORDER_STATUS_META[s.status]?.label ?? s.status;
    page.drawText(`${label}: ${s.count} adet (${formatPriceTRY(s.revenueCents)})`, {
      x: 50,
      y: y - 33 - idx * 13,
      size: 8,
      font,
      color: muted,
    });
  });

  const invX = 40 + halfW + 26;
  page.drawText('Güncel Stok Özeti', {
    x: invX,
    y: y - 16,
    size: 9,
    font,
    color: ink,
  });
  const invLines = [
    `Toplam Ürün Çeşidi: ${data.inventory.totalProducts}`,
    `Toplam Stok Adedi: ${data.inventory.totalUnits} adet`,
    `Sağlıklı Stok (>5): ${data.inventory.healthyCount} ürün`,
    `Kritik Stok (1-5): ${data.inventory.criticalCount} ürün`,
    `Tükenen Stok (0): ${data.inventory.outOfStockCount} ürün`,
  ];
  invLines.forEach((line, idx) => {
    page.drawText(line, {
      x: invX,
      y: y - 33 - idx * 14,
      size: 8.5,
      font,
      color: idx >= 3 ? accent : muted,
    });
  });

  y -= boxH + 24;

  // Section 3: Top Products in Period
  ensureSpace(110);
  page.drawText('3. DÖNEMİN EN ÇOK SATAN ÜRÜNLERİ', {
    x: 40,
    y,
    size: 10.5,
    font,
    color: accent,
  });
  y -= 14;

  page.drawRectangle({
    x: 40,
    y: y - 22,
    width: pageWidth - 80,
    height: 22,
    color: ink,
  });
  page.drawText('ÜRÜN ADI', { x: 50, y: y - 15, size: 8, font, color: white });
  page.drawText('SATILAN ADET', { x: 365, y: y - 15, size: 8, font, color: white });
  page.drawText('CİRO', { x: 475, y: y - 15, size: 8, font, color: white });
  y -= 22;

  if (data.topProducts.length === 0) {
    page.drawText('Seçilen dönemde ürün satışı bulunmuyor.', {
      x: 50,
      y: y - 16,
      size: 8.5,
      font,
      color: muted,
    });
    y -= 26;
  } else {
    for (const prod of data.topProducts.slice(0, 8)) {
      ensureSpace(24);
      page.drawLine({
        start: { x: 40, y: y - 22 },
        end: { x: pageWidth - 40, y: y - 22 },
        thickness: 0.6,
        color: border,
      });
      const title =
        prod.title.length > 48 ? `${prod.title.slice(0, 45)}...` : prod.title;
      page.drawText(title, { x: 50, y: y - 15, size: 8.5, font, color: ink });
      page.drawText(`${prod.soldQuantity} adet`, {
        x: 375,
        y: y - 15,
        size: 8.5,
        font,
        color: ink,
      });
      page.drawText(formatPriceTRY(prod.revenueCents), {
        x: 475,
        y: y - 15,
        size: 8.5,
        font,
        color: ink,
      });
      y -= 22;
    }
  }

  y -= 22;

  // Section 4: Critical Stock List
  if (data.inventory.criticalList.length > 0) {
    ensureSpace(80);
    page.drawText('4. KRİTİK VE TÜKENEN STOK LİSTESİ (≤ 5 ADET)', {
      x: 40,
      y,
      size: 10.5,
      font,
      color: accent,
    });
    y -= 16;

    for (const item of data.inventory.criticalList.slice(0, 10)) {
      ensureSpace(20);
      page.drawText(
        `- ${item.title} (${item.categoryName}) — Kalan: ${item.stockQuantity} adet`,
        {
          x: 46,
          y,
          size: 8.5,
          font,
          color: item.stockQuantity === 0 ? accent : ink,
        }
      );
      y -= 15;
    }
    y -= 14;
  }

  // Section 5: Recent Orders in Period
  if (data.recentOrders.length > 0) {
    ensureSpace(80);
    page.drawText('5. DÖNEM İÇİ SİPARİŞ KAYITLARI', {
      x: 40,
      y,
      size: 10.5,
      font,
      color: accent,
    });
    y -= 14;

    for (const ord of data.recentOrders.slice(0, 10)) {
      ensureSpace(20);
      const st = ORDER_STATUS_META[ord.status]?.label ?? ord.status;
      page.drawText(
        `${ord.orderNumber}  |  ${ord.customerName}  |  ${st}  |  ${formatPriceTRY(ord.totalCents)}  |  ${formatDateTR(ord.createdAt)}`,
        {
          x: 46,
          y,
          size: 8,
          font,
          color: muted,
        }
      );
      y -= 14;
    }
  }

  return pdfDoc.save();
}
