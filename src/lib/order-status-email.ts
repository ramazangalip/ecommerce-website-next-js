import nodemailer from 'nodemailer';
import { ORDER_STATUS_META } from '@/lib/format';
import { OrderStatus } from '@/types/ecommerce';

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;',
    };
    return entities[char];
  });
}

export async function sendOrderStatusEmail(params: {
  customerName: string;
  customerEmail: string;
  orderNumber: string;
  status: OrderStatus;
  siteUrl?: string;
}): Promise<void> {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpUser || !smtpPass) {
    throw new Error('SMTP e-posta servisi yapılandırılmamış.');
  }

  const statusLabel = ORDER_STATUS_META[params.status].label;
  const configuredUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || '';
  const configuredIsLocal = /:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(configuredUrl);
  const requestUrl = params.siteUrl || '';
  const requestIsLocal = /:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(requestUrl);
  const appUrl = (configuredIsLocal && !requestIsLocal ? requestUrl : configuredUrl || requestUrl).replace(/\/$/, '');
  const loginUrl = appUrl ? `${appUrl}/auth/login?next=%2Fprofile` : null;
  const safeCustomerName = escapeHtml(params.customerName);
  const safeOrderNumber = escapeHtml(params.orderNumber);

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: (process.env.SMTP_SECURE || 'true') !== 'false',
    auth: { user: smtpUser, pass: smtpPass },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"VisionDevStudio" <${smtpUser}>`,
    to: params.customerEmail,
    subject: `Siparişiniz güncellendi: ${params.orderNumber}`,
    text: `Merhaba ${params.customerName},\n\n${params.orderNumber} numaralı siparişinizin durumu güncellendi: ${statusLabel}.\n${loginUrl ? `Sipariş geçmişinizi görüntülemek için önce giriş yapın: ${loginUrl}` : ''}\n\nVisionDevStudio`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e5e5e5;border-radius:8px;overflow:hidden">
        <div style="background:#0a0a0a;color:#fff;padding:18px 24px;border-bottom:3px solid #b11226"><strong style="font-size:16px">VisionDevStudio — Sipariş Güncellemesi</strong></div>
        <div style="padding:24px;color:#111;line-height:1.6">
          <p>Merhaba ${safeCustomerName},</p>
          <p><strong>${safeOrderNumber}</strong> numaralı siparişinizin durumu güncellendi.</p>
          <div style="margin:18px 0;padding:14px 16px;background:#f5f5f5;border-left:3px solid #b11226"><strong>Güncel durum:</strong> ${escapeHtml(statusLabel)}</div>
          ${loginUrl ? `<p><a href="${escapeHtml(loginUrl)}" style="color:#b11226;font-weight:700">Sipariş geçmişinizi görüntülemek için giriş yapın</a></p>` : ''}
        </div>
      </div>
    `,
  });
}
