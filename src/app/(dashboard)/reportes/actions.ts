"use server";

import { createClient } from "@/lib/supabase/server";
import { getDateRange, type ReportPeriod } from "@/lib/report-dates";

export async function getSalesReport(
  period: ReportPeriod,
  customStart?: string,
  customEnd?: string
) {
  const supabase = await createClient();
  const { start, end } = getDateRange(period, customStart, customEnd);

  const { data: sales } = await supabase
    .from("sales")
    .select("id, folio, subtotal, discount, total, status, created_at")
    .eq("status", "completed")
    .gte("created_at", start)
    .lte("created_at", end);

  const saleIds = (sales ?? []).map((s) => s.id);

  const { data: saleItems } = saleIds.length > 0
    ? await supabase
        .from("sale_items")
        .select("sale_id, product_name, sku, quantity, unit_price, unit_cost, line_total")
        .in("sale_id", saleIds)
    : { data: [] };

  const { data: payments } = saleIds.length > 0
    ? await supabase
        .from("payments")
        .select("sale_id, method, amount")
        .in("sale_id", saleIds)
    : { data: [] };

  let totalRevenue = 0;
  let totalCost = 0;
  let totalDiscount = 0;
  let totalItems = 0;
  const byMethod: Record<string, number> = { cash: 0, card: 0, transfer: 0, other: 0 };
  const byProduct = new Map<
    string,
    { name: string; sku: string; qty: number; revenue: number; cost: number }
  >();

  (sales ?? []).forEach((s) => {
    totalRevenue += Number(s.total);
    totalDiscount += Number(s.discount);
  });

  (saleItems ?? []).forEach((item) => {
    const qty = item.quantity;
    const revenue = Number(item.line_total);
    const cost = Number(item.unit_cost) * qty;
    totalItems += qty;
    totalCost += cost;

    const existing = byProduct.get(item.sku) ?? {
      name: item.product_name,
      sku: item.sku,
      qty: 0,
      revenue: 0,
      cost: 0,
    };
    existing.qty += qty;
    existing.revenue += revenue;
    existing.cost += cost;
    byProduct.set(item.sku, existing);
  });

  (payments ?? []).forEach((p) => {
    byMethod[p.method] = (byMethod[p.method] ?? 0) + Number(p.amount);
  });

  const topProducts = Array.from(byProduct.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  return {
    period,
    start,
    end,
    summary: {
      salesCount: (sales ?? []).length,
      totalRevenue,
      totalCost,
      totalProfit: totalRevenue - totalCost,
      totalDiscount,
      totalItems,
      averageTicket:
        (sales ?? []).length > 0 ? totalRevenue / (sales ?? []).length : 0,
    },
    byMethod,
    topProducts,
    sales: (sales ?? []).map((s) => ({
      id: s.id,
      folio: s.folio,
      total: Number(s.total),
      created_at: s.created_at,
    })),
  };
}

export async function getInventoryReport() {
  const supabase = await createClient();

  const [{ data: variants }, { data: products }, { data: categories }] =
    await Promise.all([
      supabase
        .from("product_variants")
        .select("id, product_id, sku, price, cost, stock, reserved_stock, min_stock")
        .eq("is_active", true),
      supabase
        .from("products")
        .select("id, name, category_id")
        .eq("is_active", true),
      supabase.from("categories").select("id, name"),
    ]);

  const productMap = new Map((products ?? []).map((p) => [p.id, p]));
  const categoryMap = new Map((categories ?? []).map((c) => [c.id, c.name]));

  let totalStock = 0;
  let totalReserved = 0;
  let totalValueCost = 0;
  let totalValuePrice = 0;
  let lowStockCount = 0;

  const byCategory = new Map<
    string,
    { name: string; stock: number; value: number; lowStock: number }
  >();

  const lowStockItems: Array<{
    sku: string;
    product_name: string;
    stock: number;
    min_stock: number;
  }> = [];

  (variants ?? []).forEach((v) => {
    const product = productMap.get(v.product_id);
    if (!product) return;

    const stock = v.stock;
    const available = Math.max(0, v.stock - v.reserved_stock);
    totalStock += available;
    totalReserved += v.reserved_stock;
    totalValueCost += v.cost * available;
    totalValuePrice += v.price * available;

    const isLow = stock < v.min_stock || (v.min_stock === 0 && stock < 5);
    if (isLow) {
      lowStockCount += 1;
      lowStockItems.push({
        sku: v.sku,
        product_name: product.name,
        stock,
        min_stock: v.min_stock,
      });
    }

    const catId = product.category_id ?? "sin-categoria";
    const catName = product.category_id
      ? categoryMap.get(product.category_id) ?? "Sin categoría"
      : "Sin categoría";
    const cat = byCategory.get(catId) ?? {
      name: catName,
      stock: 0,
      value: 0,
      lowStock: 0,
    };
    cat.stock += available;
    cat.value += v.cost * available;
    if (isLow) cat.lowStock += 1;
    byCategory.set(catId, cat);
  });

  return {
    summary: {
      totalStock,
      totalReserved,
      totalValueCost,
      totalValuePrice,
      lowStockCount,
      variantsCount: (variants ?? []).length,
    },
    byCategory: Array.from(byCategory.values()).sort((a, b) => b.value - a.value),
    lowStockItems: lowStockItems.sort((a, b) => a.stock - b.stock).slice(0, 50),
  };
}

export async function getLayawaysReport(
  period: ReportPeriod,
  customStart?: string,
  customEnd?: string
) {
  const supabase = await createClient();
  const { start, end } = getDateRange(period, customStart, customEnd);

  const { data: layaways } = await supabase
    .from("layaways")
    .select("id, folio, customer_name, total, deposit, paid, balance, status, created_at")
    .gte("created_at", start)
    .lte("created_at", end);

  let totalCreated = 0;
  let totalPaid = 0;
  let totalBalance = 0;
  let activeCount = 0;
  let paidCount = 0;
  let deliveredCount = 0;
  let cancelledCount = 0;

  (layaways ?? []).forEach((l) => {
    totalCreated += Number(l.total);
    totalPaid += Number(l.paid);
    totalBalance += Number(l.balance);
    if (l.status === "active") activeCount += 1;
    else if (l.status === "paid") paidCount += 1;
    else if (l.status === "delivered") deliveredCount += 1;
    else if (l.status === "cancelled") cancelledCount += 1;
  });

  return {
    summary: {
      count: (layaways ?? []).length,
      totalCreated,
      totalPaid,
      totalBalance,
      activeCount,
      paidCount,
      deliveredCount,
      cancelledCount,
    },
  };
}

export async function getCreditsReport(
  period: ReportPeriod,
  customStart?: string,
  customEnd?: string
) {
  const supabase = await createClient();
  const { start, end } = getDateRange(period, customStart, customEnd);

  const { data: credits } = await supabase
    .from("credits")
    .select("id, folio, customer_name, total, deposit, paid, balance, status, created_at")
    .gte("created_at", start)
    .lte("created_at", end);

  let totalCreated = 0;
  let totalPaid = 0;
  let totalBalance = 0;
  let activeCount = 0;
  let paidCount = 0;
  let cancelledCount = 0;

  (credits ?? []).forEach((c) => {
    totalCreated += Number(c.total);
    totalPaid += Number(c.paid);
    totalBalance += Number(c.balance);
    if (c.status === "active") activeCount += 1;
    else if (c.status === "paid") paidCount += 1;
    else if (c.status === "cancelled") cancelledCount += 1;
  });

  return {
    summary: {
      count: (credits ?? []).length,
      totalCreated,
      totalPaid,
      totalBalance,
      activeCount,
      paidCount,
      cancelledCount,
    },
  };
}
