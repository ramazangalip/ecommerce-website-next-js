import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import {
  createCustomerToken,
  getCustomerCookieOptions,
  hashPassword,
} from '@/lib/customer-auth';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      fullName?: string;
      email?: string;
      password?: string;
      phone?: string;
      defaultAddress?: string;
    };

    const fullName = (body.fullName ?? '').trim();
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';
    const phone = (body.phone ?? '').trim();
    const defaultAddress = (body.defaultAddress ?? '').trim();

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: 'Lütfen en az 2 karakterli ad soyad girin.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Lütfen geçerli bir e-posta adresi girin.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Şifreniz en az 6 karakter olmalıdır.' },
        { status: 400 }
      );
    }

    const existing = await query<{ id: string }>(
      `SELECT id FROM customers WHERE email = $1`,
      [email]
    );
    if (existing.rowCount && existing.rowCount > 0) {
      return NextResponse.json(
        { error: 'Bu e-posta adresi ile zaten kayıtlı bir hesap var.' },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const inserted = await query<{
      id: string;
      full_name: string;
      email: string;
      phone: string;
      default_address: string;
      created_at: string;
    }>(
      `INSERT INTO customers (full_name, email, password_hash, phone, default_address)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, full_name, email, phone, default_address, created_at`,
      [fullName, email, passwordHash, phone, defaultAddress]
    );

    const customer = inserted.rows[0];
    const token = createCustomerToken(customer.id);
    const res = NextResponse.json({ customer }, { status: 201 });
    res.cookies.set({ ...getCustomerCookieOptions(), value: token });
    return res;
  } catch (error) {
    console.error('POST /api/auth/register error:', error);
    return NextResponse.json(
      { error: 'Kayıt işlemi sırasında bir hata oluştu.' },
      { status: 500 }
    );
  }
}
