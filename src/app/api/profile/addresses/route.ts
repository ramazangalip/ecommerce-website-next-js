import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getCurrentCustomer } from '@/lib/customer-auth';
import { CustomerAddress } from '@/types/ecommerce';

export const dynamic = 'force-dynamic';

async function ensureAddressesTable() {
  await query(`
    CREATE TABLE IF NOT EXISTS customer_addresses (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      label TEXT NOT NULL DEFAULT 'Ev',
      recipient_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      address_line TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT '',
      is_default BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

function formatFullAddress(addr: {
  address_line: string;
  city: string;
}): string {
  return addr.city ? `${addr.address_line}, ${addr.city}` : addr.address_line;
}

async function syncCustomerDefaultAddress(customerId: string) {
  const res = await query<CustomerAddress>(
    `SELECT id, customer_id, label, recipient_name, phone, address_line, city, is_default, created_at
     FROM customer_addresses
     WHERE customer_id = $1
     ORDER BY is_default DESC, created_at DESC
     LIMIT 1`,
    [customerId]
  );

  const primary = res.rows[0];
  const formatted = primary ? formatFullAddress(primary) : '';
  await query(`UPDATE customers SET default_address = $1 WHERE id = $2`, [
    formatted,
    customerId,
  ]);
}

export async function GET() {
  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json({ error: 'Oturum açmanız gerekiyor.' }, { status: 401 });
    }

    await ensureAddressesTable();

    let res = await query<CustomerAddress>(
      `SELECT id, customer_id, label, recipient_name, phone, address_line, city, is_default, created_at
       FROM customer_addresses
       WHERE customer_id = $1
       ORDER BY is_default DESC, created_at DESC`,
      [customer.id]
    );

    if (res.rows.length === 0 && customer.default_address.trim().length > 0) {
      await query(
        `INSERT INTO customer_addresses (customer_id, label, recipient_name, phone, address_line, city, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, TRUE)`,
        [
          customer.id,
          'Varsayılan Adres',
          customer.full_name,
          customer.phone || '',
          customer.default_address.trim(),
          '',
        ]
      );

      res = await query<CustomerAddress>(
        `SELECT id, customer_id, label, recipient_name, phone, address_line, city, is_default, created_at
         FROM customer_addresses
         WHERE customer_id = $1
         ORDER BY is_default DESC, created_at DESC`,
        [customer.id]
      );
    }

    return NextResponse.json({ addresses: res.rows });
  } catch (error) {
    console.error('GET /api/profile/addresses error:', error);
    return NextResponse.json(
      { error: 'Adresler alınamadı.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json({ error: 'Oturum açmanız gerekiyor.' }, { status: 401 });
    }

    await ensureAddressesTable();

    const body = (await req.json()) as {
      label?: string;
      recipientName?: string;
      phone?: string;
      addressLine?: string;
      city?: string;
      isDefault?: boolean;
    };

    const label = (body.label ?? 'Ev').trim() || 'Ev';
    const recipientName = (body.recipientName ?? customer.full_name).trim();
    const phone = (body.phone ?? customer.phone ?? '').trim();
    const addressLine = (body.addressLine ?? '').trim();
    const city = (body.city ?? '').trim();

    if (recipientName.length < 2) {
      return NextResponse.json(
        { error: 'Alıcı adı en az 2 karakter olmalıdır.' },
        { status: 400 }
      );
    }
    if (addressLine.length < 5) {
      return NextResponse.json(
        { error: 'Lütfen geçerli bir teslimat adresi girin.' },
        { status: 400 }
      );
    }

    const existingCountRes = await query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM customer_addresses WHERE customer_id = $1`,
      [customer.id]
    );
    const hasNone = Number(existingCountRes.rows[0]?.count ?? '0') === 0;
    const isDefault = Boolean(body.isDefault) || hasNone;

    if (isDefault) {
      await query(
        `UPDATE customer_addresses SET is_default = FALSE WHERE customer_id = $1`,
        [customer.id]
      );
    }

    const insertRes = await query<CustomerAddress>(
      `INSERT INTO customer_addresses (customer_id, label, recipient_name, phone, address_line, city, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, customer_id, label, recipient_name, phone, address_line, city, is_default, created_at`,
      [customer.id, label, recipientName, phone, addressLine, city, isDefault]
    );

    await syncCustomerDefaultAddress(customer.id);

    return NextResponse.json({ address: insertRes.rows[0] }, { status: 201 });
  } catch (error) {
    console.error('POST /api/profile/addresses error:', error);
    return NextResponse.json(
      { error: 'Adres eklenemedi.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json({ error: 'Oturum açmanız gerekiyor.' }, { status: 401 });
    }

    await ensureAddressesTable();

    const body = (await req.json()) as {
      id?: string;
      label?: string;
      recipientName?: string;
      phone?: string;
      addressLine?: string;
      city?: string;
      isDefault?: boolean;
    };

    if (!body.id) {
      return NextResponse.json({ error: 'Adres ID gereklidir.' }, { status: 400 });
    }

    const existingRes = await query<CustomerAddress>(
      `SELECT id, customer_id, label, recipient_name, phone, address_line, city, is_default, created_at
       FROM customer_addresses
       WHERE id = $1 AND customer_id = $2`,
      [body.id, customer.id]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      return NextResponse.json({ error: 'Adres bulunamadı.' }, { status: 404 });
    }

    const label = body.label !== undefined ? body.label.trim() || 'Ev' : existing.label;
    const recipientName =
      body.recipientName !== undefined ? body.recipientName.trim() : existing.recipient_name;
    const phone = body.phone !== undefined ? body.phone.trim() : existing.phone;
    const addressLine =
      body.addressLine !== undefined ? body.addressLine.trim() : existing.address_line;
    const city = body.city !== undefined ? body.city.trim() : existing.city;
    const isDefault =
      body.isDefault !== undefined ? Boolean(body.isDefault) : existing.is_default;

    if (recipientName.length < 2 || addressLine.length < 5) {
      return NextResponse.json(
        { error: 'Alıcı adı ve adres bilgisi geçerli olmalıdır.' },
        { status: 400 }
      );
    }

    if (isDefault) {
      await query(
        `UPDATE customer_addresses SET is_default = FALSE WHERE customer_id = $1`,
        [customer.id]
      );
    }

    const updateRes = await query<CustomerAddress>(
      `UPDATE customer_addresses
       SET label = $1, recipient_name = $2, phone = $3, address_line = $4, city = $5, is_default = $6
       WHERE id = $7 AND customer_id = $8
       RETURNING id, customer_id, label, recipient_name, phone, address_line, city, is_default, created_at`,
      [label, recipientName, phone, addressLine, city, isDefault, body.id, customer.id]
    );

    await syncCustomerDefaultAddress(customer.id);

    return NextResponse.json({ address: updateRes.rows[0] });
  } catch (error) {
    console.error('PATCH /api/profile/addresses error:', error);
    return NextResponse.json(
      { error: 'Adres güncellenemedi.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json({ error: 'Oturum açmanız gerekiyor.' }, { status: 401 });
    }

    await ensureAddressesTable();

    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Adres ID gereklidir.' }, { status: 400 });
    }

    const delRes = await query<{ is_default: boolean }>(
      `DELETE FROM customer_addresses
       WHERE id = $1 AND customer_id = $2
       RETURNING is_default`,
      [id, customer.id]
    );

    if (delRes.rowCount === 0) {
      return NextResponse.json({ error: 'Adres bulunamadı.' }, { status: 404 });
    }

    if (delRes.rows[0]?.is_default) {
      await query(
        `UPDATE customer_addresses
         SET is_default = TRUE
         WHERE id = (
           SELECT id FROM customer_addresses
           WHERE customer_id = $1
           ORDER BY created_at DESC
           LIMIT 1
         )`,
        [customer.id]
      );
    }

    await syncCustomerDefaultAddress(customer.id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/profile/addresses error:', error);
    return NextResponse.json(
      { error: 'Adres silinemedi.' },
      { status: 500 }
    );
  }
}
