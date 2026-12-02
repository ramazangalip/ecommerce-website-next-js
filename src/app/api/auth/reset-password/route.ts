import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { hashPassword } from '@/lib/customer-auth';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { token?: string; newPassword?: string };
    const token = (body.token ?? '').trim();
    const newPassword = body.newPassword ?? '';

    if (!token) {
      return NextResponse.json(
        { error: 'Sıfırlama anahtarı geçersiz veya eksik.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'Yeni şifreniz en az 6 karakter olmalıdır.' },
        { status: 400 }
      );
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const resDb = await query<{ id: string }>(
      `SELECT id
       FROM customers
       WHERE reset_token_hash = $1
         AND reset_token_expires_at > NOW()`,
      [tokenHash]
    );

    const customer = resDb.rows[0];
    if (!customer) {
      return NextResponse.json(
        { error: 'Şifre sıfırlama bağlantısı geçersiz veya süresi dolmuş.' },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(newPassword);
    await query(
      `UPDATE customers
       SET password_hash = $1,
           reset_token_hash = NULL,
           reset_token_expires_at = NULL
       WHERE id = $2`,
      [passwordHash, customer.id]
    );

    return NextResponse.json({
      success: true,
      message: 'Şifreniz başarıyla güncellendi. Yeni şifrenizle giriş yapabilirsiniz.',
    });
  } catch (error) {
    console.error('POST /api/auth/reset-password error:', error);
    return NextResponse.json(
      { error: 'Şifre sıfırlama sırasında bir hata oluştu.' },
      { status: 500 }
    );
  }
}
