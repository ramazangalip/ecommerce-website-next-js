import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { query } from '@/lib/db';

export const CUSTOMER_COOKIE_NAME = 'vds_customer_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 gün

export interface CustomerSessionUser {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  default_address: string;
  created_at: string;
}

function getSigningSecret(): string {
  return (
    process.env.CUSTOMER_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    'visiondevstudio-demo-secret-key'
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hashHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function sign(payload: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex');
}

export function createCustomerToken(customerId: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `${customerId}:${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyCustomerToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const [customerId, expStr] = payload.split(':');
  const exp = Number(expStr);
  if (!customerId || !Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return null;
  }
  const expected = sign(payload);
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return customerId;
}

export async function getCurrentCustomer(): Promise<CustomerSessionUser | null> {
  const token = cookies().get(CUSTOMER_COOKIE_NAME)?.value;
  const customerId = verifyCustomerToken(token);
  if (!customerId) return null;

  const res = await query<CustomerSessionUser>(
    `SELECT id, full_name, email, phone, default_address, created_at
     FROM customers
     WHERE id = $1`,
    [customerId]
  );
  return res.rows[0] ?? null;
}

export function getCustomerCookieOptions() {
  return {
    name: CUSTOMER_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  };
}
