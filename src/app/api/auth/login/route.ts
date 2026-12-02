import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import {
  createCustomerToken,
  getCustomerCookieOptions,
  verifyPassword,
} from '@/lib/customer-auth';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';

    if (!email || !password) {
      return NextResponse.json(
        { error: 'E-posta ve şifre alanları zorunludur.' },
        { status: 400 }
      );
    }

    const resDb = await query<{
      id: string;
      full_name: string;
      email: string;
      password_hash: string;
      phone: string;
      default_address: string;
      created_at: string;
    }>(
      `SELECT id, full_name, email, password_hash, phone, default_address, created_at
       FROM customers
       WHERE email = $1`,
      [email]
    );

    const customer = resDb.rows[0];
    if (!customer || !verifyPassword(password, customer.password_hash)) {
      return NextResponse.json(
        { error: 'E-posta veya şifre hatalı.' },
        { status: 401 }
      );
    }

    const token = createCustomerToken(customer.id);
    const res = NextResponse.json({
      customer: {
        id: customer.id,
        full_name: customer.full_name,
        email: customer.email,
        phone: customer.phone,
        default_address: customer.default_address,
        created_at: customer.created_at,
      },
    });
    res.cookies.set({ ...getCustomerCookieOptions(), value: token });
    return res;
  } catch (error) {
    console.error('POST /api/auth/login error:', error);
    return NextResponse.json(
      { error: 'Giriş sırasında bir hata oluştu.' },
      { status: 500 }
    );
  }
}
