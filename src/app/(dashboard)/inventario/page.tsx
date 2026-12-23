import { createClient } from "@/lib/supabase/server";
import { InventoryClient } from "./inventory-client";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const supabase = await createClient();

  const [{ data: variants }, { data: products }, { data: categories }, { data: movements }, { data: profiles }] = await Promise.all([
    supabase
      .from("product_variants")
      .select("id, product_id, sku, attributes, price, cost, stock, reserved_stock, min_stock, is_active")
      .eq("is_active", true),
    supabase.from("products").select("id, name, category_id").eq("is_active", true),
    supabase.from("categories").select("id, name"),
    supabase
      .from("inventory_movements")
      .select("id, variant_id, movement_type, quantity, previous_stock, new_stock, reason, created_at, user_id")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("profiles").select("id, full_name"),
  ]);

  const productMap = new Map((products ?? []).map((p) => [p.id, p]));
  const categoryMap = new Map((categories ?? []).map((c) => [c.id, c.name]));
  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));
  const variantMap = new Map((variants ?? []).map((v) => [v.id, v]));

  const enrichedVariants = (variants ?? [])
    .map((v) => {
      const product = productMap.get(v.product_id);
      if (!product) return null;
      return {
        id: v.id,
        product_id: v.product_id,
        product_name: product.name,
        category_name: product.category_id
          ? categoryMap.get(product.category_id) ?? null
          : null,
        sku: v.sku,
        attributes: (v.attributes as Record<string, unknown>) ?? {},
        price: Number(v.price),
        cost: Number(v.cost),
        stock: v.stock,
        reserved_stock: v.reserved_stock,
        available_stock: Math.max(0, v.stock - v.reserved_stock),
        min_stock: v.min_stock,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const enrichedMovements = (movements ?? []).map((m) => {
    const v = variantMap.get(m.variant_id);
    const p = v ? productMap.get(v.product_id) : undefined;
    return {
      id: m.id,
      variant_id: m.variant_id,
      sku: v?.sku ?? "",
      product_name: p?.name ?? "—",
      movement_type: m.movement_type,
      quantity: m.quantity,
      previous_stock: m.previous_stock,
      new_stock: m.new_stock,
      reason: m.reason,
      created_at: m.created_at,
      user_name: m.user_id ? profileMap.get(m.user_id) ?? null : null,
    };
  });

  return (
    <InventoryClient variants={enrichedVariants} movements={enrichedMovements} />
  );
}
