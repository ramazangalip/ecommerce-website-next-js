import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminCookieOptions,
  isAdminAuthenticated,
  verifyAdminPassword,
} from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ authenticated: isAdminAuthenticated() });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { password?: string };
    const password = body.password ?? '';

    if (!password) {
      return NextResponse.json(
        { error: 'Lütfen yönetici parolasını girin.' },
        { status: 400 }
      );
    }

    if (!verifyAdminPassword(password)) {
      return NextResponse.json(
        { error: 'Yönetici parolası hatalı.' },
        { status: 401 }
      );
    }

    const forwardedProto = req.headers.get('x-forwarded-proto');
    const isHttps =
      forwardedProto === 'https' || req.nextUrl.protocol === 'https:';

    const token = createAdminSessionToken();
    const res = NextResponse.json({ success: true });
    res.cookies.set({
      ...getAdminCookieOptions(isHttps),
      value: token,
    });
    return res;
  } catch (error) {
    console.error('POST /api/admin/auth error:', error);
    return NextResponse.json(
      { error: 'Giriş işlemi sırasında bir hata oluştu.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: '',
    path: '/',
    maxAge: 0,
  });
  return res;
}
