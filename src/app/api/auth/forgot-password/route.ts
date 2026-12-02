import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string };
    const email = (body.email ?? '').trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Lütfen geçerli bir e-posta adresi girin.' },
        { status: 400 }
      );
    }

    const customerRes = await query<{ id: string }>(
      `SELECT id FROM customers WHERE email = $1`,
      [email]
    );

    if (customerRes.rowCount === 0) {
      // Güvenlik açısından kayıtlı olup olmadığını belli etmeden genel başarı döneriz
      return NextResponse.json({
        message:
          'Eğer bu e-posta adresi sistemimizde kayıtlıysa şifre sıfırlama bağlantısı hazırlanmıştır.',
      });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 dakika

    await query(
      `UPDATE customers
       SET reset_token_hash = $1, reset_token_expires_at = $2
       WHERE id = $3`,
      [tokenHash, expiresAt, customerRes.rows[0].id]
    );

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const demoResetUrl = `${appUrl}/auth/reset-password?token=${rawToken}`;

    return NextResponse.json({
      message:
        'Şifre sıfırlama bağlantısı oluşturuldu. Demo ortamında doğrudan aşağıdaki bağlantıdan şifrenizi yenileyebilirsiniz.',
      demoResetUrl,
    });
  } catch (error) {
    console.error('POST /api/auth/forgot-password error:', error);
    return NextResponse.json(
      { error: 'Şifre sıfırlama isteği işlenemedi.' },
      { status: 500 }
    );
  }
}
