import { createClient } from "@/lib/supabase/server";
import { LayawaysClient } from "./layaways-client";
import type { PosProduct } from "../pos/types";

export const dynamic = "force-dynamic";

export default async function LayawaysPage() {
  const supabase = await createClient();

  const [layawaysRes, productsRes, variantsRes, customersRes, settingsRes] =
    await Promise.all([
      supabase
        .from("layaways")
        .select(
          "id, folio, customer_name, customer_phone, total, deposit, paid, balance, due_date, status, created_at"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("products")
        .select("id, name")
        .eq("is_active", true)
        .order("name"),
      supabase
        .from("product_variants")
        .select("id, product_id, sku, attributes, price, stock, reserved_stock")
        .eq("is_active", true),
      supabase
        .from("customers")
        .select("id, full_name, phone")
        .eq("is_active", true)
        .order("full_name"),
      supabase
        .from("layaway_settings")
        .select("default_duration_days")
        .single(),
    ]);

  const layaways = layawaysRes.data ?? [];
  const productsData = productsRes.data ?? [];
  const variantsData = variantsRes.data ?? [];

  // Contar items por layaway
  const layawayIds = layaways.map((l) => l.id);
  const { data: itemsData } = await supabase
    .from("layaway_items")
    .select("layaway_id")
    .in("layaway_id", layawayIds);

  const itemCountMap = new Map<string, number>();
  itemsData?.forEach((i) => {
    itemCountMap.set(i.layaway_id, (itemCountMap.get(i.layaway_id) ?? 0) + 1);
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const enriched = layaways.map((l) => {
    const due = l.due_date ? new Date(l.due_date + "T12:00:00") : null;
    const isOverdue =
      l.status === "active" && due !== null && due < today;
    return {
      ...l,
      total: Number(l.total),
      deposit: Number(l.deposit),
      paid: Number(l.paid),
      balance: Number(l.balance),
      item_count: itemCountMap.get(l.id) ?? 0,
      is_overdue: isOverdue,
    };
  });

  // Productos con variantes disponibles para el modal
  const variantsByProduct = new Map<string, PosProduct["variants"]>();
  variantsData.forEach((v) => {
    const available = Math.max(0, v.stock - v.reserved_stock);
    const list = variantsByProduct.get(v.product_id) ?? [];
    list.push({
      ...v,
      attributes: (v.attributes as Record<string, unknown>) ?? {},
      available_stock: available,
      price: Number(v.price),
      reserved_stock: v.reserved_stock,
      is_active: true,
    });
    variantsByProduct.set(v.product_id, list);
  });

  const products: PosProduct[] = productsData.map((p) => ({
    id: p.id,
    name: p.name,
    category_id: null,
    category_name: null,
    brand_name: null,
    is_active: true,
    variants: variantsByProduct.get(p.id) ?? [],
    min_price: 0,
    total_available: 0,
  }));

  return (
    <LayawaysClient
      layaways={enriched}
      products={products}
      customers={customersRes.data ?? []}
      defaultDurationDays={settingsRes.data?.default_duration_days ?? 30}
    />
  );
}
