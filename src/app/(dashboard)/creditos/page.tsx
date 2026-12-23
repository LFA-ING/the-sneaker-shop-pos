import { createClient } from "@/lib/supabase/server";
import { CreditsClient } from "./credits-client";
import type { PosProduct } from "../pos/types";

export const dynamic = "force-dynamic";

export default async function CreditsPage() {
  const supabase = await createClient();

  const [creditsRes, productsRes, variantsRes, customersRes] = await Promise.all([
    supabase
      .from("credits")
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
  ]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const credits = (creditsRes.data ?? []).map((c) => {
    const due = new Date(c.due_date + "T12:00:00");
    return {
      ...c,
      total: Number(c.total),
      deposit: Number(c.deposit),
      paid: Number(c.paid),
      balance: Number(c.balance),
      is_overdue: c.status === "active" && due < today,
    };
  });

  const variantsByProduct = new Map<string, PosProduct["variants"]>();
  (variantsRes.data ?? []).forEach((v) => {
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

  const products: PosProduct[] = (productsRes.data ?? []).map((p) => ({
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
    <CreditsClient
      credits={credits}
      products={products}
      customers={customersRes.data ?? []}
    />
  );
}
