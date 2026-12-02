import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { Order } from '@/types/ecommerce';
import { formatDateTR, formatPriceTRY, ORDER_STATUS_META } from '@/lib/format';

let cachedFontBytes: Buffer | null = null;

async function getUnicodeFontBytes(): Promise<Buffer> {
  if (cachedFontBytes) return cachedFontBytes;
  const fontPath = path.join(process.cwd(), 'src', 'assets', 'fonts', 'arial.ttf');
  cachedFontBytes = await readFile(fontPath);
  return cachedFontBytes;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

export async function generateOrderInvoicePdf(order: Order): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const fontBytes = await getUnicodeFontBytes();
  const font = await pdfDoc.embedFont(fontBytes);

  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();

  const ink = rgb(0.04, 0.04, 0.04);
  const muted = rgb(0.38, 0.38, 0.38);
  const border = rgb(0.86, 0.86, 0.86);
  const accent = rgb(0.694, 0.071, 0.149); // #b11226
  const white = rgb(1, 1, 1);
  const surface = rgb(0.96, 0.96, 0.95);

  // Header Banner
  page.drawRectangle({
    x: 0,
    y: height - 110,
    width,
    height: 110,
    color: ink,
  });
  page.drawRectangle({
    x: 0,
    y: height - 114,
    width,
    height: 4,
    color: accent,
  });

  page.drawText('VisionDevStudio', {
    x: 44,
    y: height - 50,
    size: 20,
    font,
    color: white,
  });
  page.drawText('ELEKTRONİK ARŞİV FATURA (e-FATURA)', {
    x: 44,
    y: height - 72,
    size: 9.5,
    font,
    color: rgb(0.72, 0.72, 0.72),
  });

  const invoiceNo = `EF-${order.order_number}`;
  page.drawText(`Fatura No: ${invoiceNo}`, {
    x: width - 220,
    y: height - 46,
    size: 10.5,
    font,
    color: white,
  });
  page.drawText(`Sipariş No: ${order.order_number}`, {
    x: width - 220,
    y: height - 63,
    size: 9.5,
    font,
    color: rgb(0.82, 0.82, 0.82),
  });
  page.drawText(`Tarih: ${formatDateTR(order.created_at)}`, {
    x: width - 220,
    y: height - 79,
    size: 9.5,
    font,
    color: rgb(0.82, 0.82, 0.82),
  });

  let y = height - 148;

  // Seller & Buyer Boxes
  const boxWidth = (width - 88 - 16) / 2;
  page.drawRectangle({
    x: 44,
    y: y - 98,
    width: boxWidth,
    height: 98,
    color: surface,
    borderColor: border,
    borderWidth: 1,
  });
  page.drawRectangle({
    x: 44 + boxWidth + 16,
    y: y - 98,
    width: boxWidth,
    height: 98,
    color: surface,
    borderColor: border,
    borderWidth: 1,
  });

  // Seller info
  page.drawText('SATICI BİLGİLERİ', {
    x: 56,
    y: y - 20,
    size: 8.5,
    font,
    color: accent,
  });
  page.drawText('VisionDevStudio Teknoloji Tic. Ltd. Şti.', {
    x: 56,
    y: y - 38,
    size: 9.5,
    font,
    color: ink,
  });
  page.drawText('E-posta: destek@visiondevstudio.com', {
    x: 56,
    y: y - 54,
    size: 8.5,
    font,
    color: muted,
  });
  const statusLabel = ORDER_STATUS_META[order.status]?.label ?? order.status;
  page.drawText(`Ödeme / Sipariş Durumu: ${statusLabel}`, {
    x: 56,
    y: y - 70,
    size: 8.5,
    font,
    color: muted,
  });

  // Buyer info
  const buyerX = 44 + boxWidth + 28;
  page.drawText('ALICI / TESLİMAT BİLGİLERİ', {
    x: buyerX,
    y: y - 20,
    size: 8.5,
    font,
    color: accent,
  });
  page.drawText(order.customer_name, {
    x: buyerX,
    y: y - 38,
    size: 9.5,
    font,
    color: ink,
  });
  page.drawText(order.customer_email, {
    x: buyerX,
    y: y - 53,
    size: 8.5,
    font,
    color: muted,
  });
  const addrLines = wrapText(order.shipping_address || '-', 38).slice(0, 2);
  addrLines.forEach((line, idx) => {
    page.drawText(line, {
      x: buyerX,
      y: y - 69 - idx * 12,
      size: 8.5,
      font,
      color: ink,
    });
  });

  y -= 130;

  // Table Header
  page.drawRectangle({
    x: 44,
    y: y - 26,
    width: width - 88,
    height: 26,
    color: ink,
  });
  page.drawText('ÜRÜN / HİZMET', { x: 56, y: y - 17, size: 8.5, font, color: white });
  page.drawText('ADET', { x: 335, y: y - 17, size: 8.5, font, color: white });
  page.drawText('BİRİM FİYAT', { x: 392, y: y - 17, size: 8.5, font, color: white });
  page.drawText('TUTAR', { x: 486, y: y - 17, size: 8.5, font, color: white });

  y -= 26;

  const items = order.items ?? [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const rowHeight = 28;
    if (i % 2 === 1) {
      page.drawRectangle({
        x: 44,
        y: y - rowHeight,
        width: width - 88,
        height: rowHeight,
        color: surface,
      });
    }
    page.drawLine({
      start: { x: 44, y: y - rowHeight },
      end: { x: width - 44, y: y - rowHeight },
      thickness: 0.7,
      color: border,
    });

    const titleText =
      item.product_title_snapshot.length > 44
        ? `${item.product_title_snapshot.slice(0, 41)}...`
        : item.product_title_snapshot;

    page.drawText(titleText, { x: 56, y: y - 18, size: 9, font, color: ink });
    page.drawText(String(item.quantity), { x: 342, y: y - 18, size: 9, font, color: ink });
    page.drawText(formatPriceTRY(item.unit_price_cents), {
      x: 392,
      y: y - 18,
      size: 9,
      font,
      color: ink,
    });
    page.drawText(formatPriceTRY(item.unit_price_cents * item.quantity), {
      x: 486,
      y: y - 18,
      size: 9,
      font,
      color: ink,
    });

    y -= rowHeight;
  }

  y -= 28;

  // Totals Box (KDV %20 inclusive breakdown)
  const netCents = Math.round(order.total_cents / 1.2);
  const vatCents = order.total_cents - netCents;

  const totalsX = width - 250;
  page.drawRectangle({
    x: totalsX,
    y: y - 82,
    width: 206,
    height: 82,
    color: surface,
    borderColor: border,
    borderWidth: 1,
  });

  page.drawText('Ara Toplam (KDV Hariç):', {
    x: totalsX + 12,
    y: y - 22,
    size: 8.5,
    font,
    color: muted,
  });
  page.drawText(formatPriceTRY(netCents), {
    x: totalsX + 132,
    y: y - 22,
    size: 8.5,
    font,
    color: ink,
  });

  page.drawText('KDV (%20):', {
    x: totalsX + 12,
    y: y - 40,
    size: 8.5,
    font,
    color: muted,
  });
  page.drawText(formatPriceTRY(vatCents), {
    x: totalsX + 132,
    y: y - 40,
    size: 8.5,
    font,
    color: ink,
  });

  page.drawLine({
    start: { x: totalsX + 10, y: y - 50 },
    end: { x: totalsX + 196, y: y - 50 },
    thickness: 1,
    color: border,
  });

  page.drawText('GENEL TOPLAM:', {
    x: totalsX + 12,
    y: y - 69,
    size: 9.5,
    font,
    color: accent,
  });
  page.drawText(formatPriceTRY(order.total_cents), {
    x: totalsX + 126,
    y: y - 69,
    size: 10.5,
    font,
    color: ink,
  });

  // Footer
  page.drawLine({
    start: { x: 44, y: 74 },
    end: { x: width - 44, y: 74 },
    thickness: 0.7,
    color: border,
  });
  page.drawText(
    'Bu belge VisionDevStudio tarafından elektronik ortamda oluşturulmuştur. Fiyatlara %20 KDV dahildir.',
    {
      x: 44,
      y: 56,
      size: 8,
      font,
      color: muted,
    }
  );
  if (order.stripe_session_id) {
    page.drawText(`Ödeme Referansı: ${order.stripe_session_id}`, {
      x: 44,
      y: 42,
      size: 7.5,
      font,
      color: muted,
    });
  }

  return pdfDoc.save();
}
