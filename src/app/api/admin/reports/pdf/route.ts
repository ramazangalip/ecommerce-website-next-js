import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { generateAdminReportPdf } from '@/lib/admin-report-pdf';
import { OrderStatus } from '@/types/ecommerce';

export const dynamic = 'force-dynamic';

function resolvePeriodRange(
  period: string,
  fromParam: string | null,
  toParam: string | null
): { startDate: Date | null; endDate: Date | null; label: string } | null {
  const now = new Date();

  if (period === 'custom') {
    if (!fromParam || !toParam || !/^\d{4}-\d{2}-\d{2}$/.test(fromParam) || !/^\d{4}-\d{2}-\d{2}$/.test(toParam)) {
      return null;
    }
    const start = new Date(`${fromParam}T00:00:00.000Z`);
    const end = new Date(`${toParam}T23:59:59.999Z`);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start <= end) {
      return {
        startDate: start,
        endDate: end,
        label: `${fromParam} — ${toParam}`,
      };
    }
    return null;
  }

  if (period === '7d') {
    const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return { startDate: start, endDate: now, label: 'Son 7 Gün' };
  }

  if (period === '30d') {
    const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { startDate: start, endDate: now, label: 'Son 30 Gün' };
  }

  if (period === '90d') {
    const start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    return { startDate: start, endDate: now, label: 'Son 90 Gün' };
  }

  if (period === 'all') return { startDate: null, endDate: null, label: 'Tüm Zamanlar' };

  return null;
}

export async function GET(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const period = req.nextUrl.searchParams.get('period') || '30d';
    const fromParam = req.nextUrl.searchParams.get('from');
    const toParam = req.nextUrl.searchParams.get('to');

    const range = resolvePeriodRange(
      period,
      fromParam,
      toParam
    );

    if (!range) {
      return NextResponse.json(
        { error: 'Geçerli bir rapor dönemi veya tarih aralığı seçin.' },
        { status: 400 }
      );
    }

    const { startDate, endDate, label } = range;

    const hasRange = Boolean(startDate && endDate);
    const rangeParams = hasRange ? [startDate!.toISOString(), endDate!.toISOString()] : [];
    const orderWhere = hasRange ? `WHERE created_at >= $1 AND created_at <= $2` : '';
    const joinedOrderWhere = hasRange
      ? `WHERE o.created_at >= $1 AND o.created_at <= $2 AND o.status <> 'cancelled'`
      : `WHERE o.status <> 'cancelled'`;

    const [
      orderStatsRes,
      customerStatsRes,
      statusRes,
      topProductsRes,
      inventoryRes,
      recentOrdersRes,
    ] = await Promise.all([
      query<{
        total_orders: string;
        paid_orders: string;
        pending_orders: string;
        cancelled_orders: string;
        total_revenue_cents: string;
      }>(
        `SELECT
           COUNT(*)::text AS total_orders,
           COUNT(*) FILTER (WHERE status IN ('paid', 'preparing', 'shipped', 'delivered'))::text AS paid_orders,
           COUNT(*) FILTER (WHERE status = 'pending')::text AS pending_orders,
           COUNT(*) FILTER (WHERE status = 'cancelled')::text AS cancelled_orders,
           COALESCE(SUM(total_cents) FILTER (WHERE status IN ('paid', 'preparing', 'shipped', 'delivered')), 0)::text AS total_revenue_cents
         FROM orders
         ${orderWhere}`,
        rangeParams
      ),
      query<{
        total_customers: string;
        new_customers: string;
      }>(
        `SELECT
           COUNT(*)::text AS total_customers,
           COUNT(*) FILTER (WHERE created_at >= COALESCE($1::timestamptz, '-infinity'::timestamptz) AND created_at <= COALESCE($2::timestamptz, 'infinity'::timestamptz))::text AS new_customers
         FROM customers`,
        hasRange ? rangeParams : [null, null]
      ),
      query<{
        status: OrderStatus;
        count: string;
        revenue_cents: string;
      }>(
        `SELECT
           status,
           COUNT(*)::text AS count,
           COALESCE(SUM(total_cents), 0)::text AS revenue_cents
         FROM orders
         ${orderWhere}
         GROUP BY status
         ORDER BY COUNT(*) DESC`,
        rangeParams
      ),
      query<{
        title: string;
        sold_quantity: string;
        revenue_cents: string;
      }>(
        `SELECT
           oi.product_title_snapshot AS title,
           SUM(oi.quantity)::text AS sold_quantity,
           SUM(oi.unit_price_cents * oi.quantity)::text AS revenue_cents
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         ${joinedOrderWhere}
         GROUP BY oi.product_title_snapshot
         ORDER BY SUM(oi.quantity) DESC
         LIMIT 10`,
        rangeParams
      ),
      query<{
        title: string;
        category_name: string;
        price_cents: number;
        stock_quantity: number;
      }>(
        `SELECT p.title, c.name AS category_name, p.price_cents, p.stock_quantity
         FROM products p
         JOIN categories c ON c.id = p.category_id
         ORDER BY p.stock_quantity ASC, p.title ASC`
      ),
      query<{
        order_number: string;
        customer_name: string;
        total_cents: number;
        status: OrderStatus;
        created_at: string;
      }>(
        `SELECT order_number, customer_name, total_cents, status, created_at
         FROM orders
         ${orderWhere}
         ORDER BY created_at DESC
         LIMIT 12`,
        rangeParams
      ),
    ]);

    const os = orderStatsRes.rows[0];
    const totalOrders = Number(os?.total_orders ?? 0);
    const paidOrders = Number(os?.paid_orders ?? 0);
    const pendingOrders = Number(os?.pending_orders ?? 0);
    const cancelledOrders = Number(os?.cancelled_orders ?? 0);
    const totalRevenueCents = Number(os?.total_revenue_cents ?? 0);
    const avgOrderCents = paidOrders > 0 ? Math.round(totalRevenueCents / paidOrders) : 0;
    const customerStats = customerStatsRes.rows[0];

    const invRows = inventoryRes.rows;
    const totalUnits = invRows.reduce((s, r) => s + r.stock_quantity, 0);
    const totalValueCents = invRows.reduce(
      (s, r) => s + r.stock_quantity * r.price_cents,
      0
    );
    const outOfStockCount = invRows.filter((r) => r.stock_quantity === 0).length;
    const criticalCount = invRows.filter(
      (r) => r.stock_quantity > 0 && r.stock_quantity <= 5
    ).length;
    const healthyCount = invRows.filter((r) => r.stock_quantity > 5).length;

    const pdfBytes = await generateAdminReportPdf({
      periodLabel: label,
      generatedAt: new Date().toISOString(),
      orderStats: {
        totalOrders,
        paidOrders,
        pendingOrders,
        cancelledOrders,
        totalRevenueCents,
        avgOrderCents,
      },
      customerStats: {
        totalCustomers: Number(customerStats?.total_customers ?? 0),
        newCustomers: Number(customerStats?.new_customers ?? 0),
      },
      statusBreakdown: statusRes.rows.map((r) => ({
        status: r.status,
        count: Number(r.count),
        revenueCents: Number(r.revenue_cents),
      })),
      topProducts: topProductsRes.rows.map((r) => ({
        title: r.title,
        soldQuantity: Number(r.sold_quantity),
        revenueCents: Number(r.revenue_cents),
      })),
      inventory: {
        totalProducts: invRows.length,
        totalUnits,
        totalValueCents,
        outOfStockCount,
        criticalCount,
        healthyCount,
        criticalList: invRows
          .filter((r) => r.stock_quantity <= 5)
          .map((r) => ({
            title: r.title,
            stockQuantity: r.stock_quantity,
            categoryName: r.category_name,
          })),
      },
      recentOrders: recentOrdersRes.rows.map((r) => ({
        orderNumber: r.order_number,
        customerName: r.customer_name,
        totalCents: r.total_cents,
        status: r.status,
        createdAt: r.created_at,
      })),
    });

    const safeFilePeriod = period.replace(/[^a-z0-9_-]/gi, '');
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="visiondevstudio-rapor-${safeFilePeriod}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('GET /api/admin/reports/pdf error:', error);
    return NextResponse.json(
      { error: 'PDF raporu oluşturulamadı.' },
      { status: 500 }
    );
  }
}
