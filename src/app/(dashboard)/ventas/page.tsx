import { createClient } from "@/lib/supabase/server";
import { SalesClient, type Sale, type SaleItem, type SalePayment } from "./sales-client";

export const dynamic = "force-dynamic";

export default async function VentasPage() {
  const supabase = await createClient();

  const [salesRes, productsRes, variantsRes, customersRes] = await Promise.all([
    supabase
      .from("sales")
      .select(
        "id, folio, subtotal, discount, total, status, created_at, cancelled_at, notes, customer_id, sale_items(id, variant_id, product_name, variant_description, sku, quantity, unit_price, line_total), payments(id, method, amount, reference)"
      )
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("products")
      .select("id, name")
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("product_variants")
      .select("id, product_id, sku, attributes, price, stock, reserved_stock")
      .eq("is_active", true),
    supabase.from("customers").select("id, full_name").eq("is_active", true),
  ]);

  const variantsByProduct = new Map<
    string,
    Array<{
      id: string;
      sku: string;
      attributes: Record<string, unknown>;
      price: number;
      available_stock: number;
    }>
  >();

  (variantsRes.data ?? []).forEach((v) => {
    const available = Math.max(0, v.stock - v.reserved_stock);
    const list = variantsByProduct.get(v.product_id) ?? [];
    list.push({
      id: v.id,
      sku: v.sku,
      attributes: (v.attributes as Record<string, unknown>) ?? {},
      price: Number(v.price),
      available_stock: available,
    });
    variantsByProduct.set(v.product_id, list);
  });

  const products = (productsRes.data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    variants: variantsByProduct.get(p.id) ?? [],
  }));

  const sales: Sale[] = (salesRes.data ?? []).map((s) => ({
    id: s.id as string,
    folio: s.folio as string,
    subtotal: Number(s.subtotal),
    discount: Number(s.discount),
    total: Number(s.total),
    status: s.status as string,
    created_at: s.created_at as string,
    cancelled_at: (s.cancelled_at as string | null) ?? null,
    notes: (s.notes as string | null) ?? null,
    customer_id: (s.customer_id as string | null) ?? null,
    items: ((s.sale_items ?? []) as Array<Record<string, unknown>>).map(
      (i): SaleItem => ({
        id: i.id as string,
        variant_id: (i.variant_id as string | null) ?? null,
        product_name: i.product_name as string,
        variant_description: (i.variant_description as string | null) ?? null,
        sku: i.sku as string,
        quantity: Number(i.quantity),
        unit_price: Number(i.unit_price),
        line_total: Number(i.line_total),
      })
    ),
    payments: ((s.payments ?? []) as Array<Record<string, unknown>>).map(
      (p): SalePayment => ({
        id: p.id as string,
        method: p.method as string,
        amount: Number(p.amount),
        reference: (p.reference as string | null) ?? null,
      })
    ),
  }));

  return (
    <SalesClient
      sales={sales}
      products={products}
      customers={customersRes.data ?? []}
    />
  );
}
