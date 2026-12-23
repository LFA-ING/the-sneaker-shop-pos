import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { LayawayDetailClient } from "./layaway-detail-client";
import type { PosProduct } from "../../pos/types";

export const dynamic = "force-dynamic";

export default async function LayawayDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: layaway } = await supabase
    .from("layaways")
    .select("*")
    .eq("id", id)
    .single();

  if (!layaway) notFound();

  const [itemsRes, paymentsRes, productsRes, variantsRes, exchangesRes, businessRes] =
    await Promise.all([
      supabase
        .from("layaway_items")
        .select("*")
        .eq("layaway_id", id)
        .order("created_at"),
      supabase
        .from("layaway_payments")
        .select("*")
        .eq("layaway_id", id)
        .order("created_at", { ascending: false }),
      supabase
        .from("products")
        .select("id, name")
        .eq("is_active", true),
      supabase
        .from("product_variants")
        .select("id, product_id, sku, attributes, price, stock, reserved_stock")
        .eq("is_active", true),
      supabase
        .from("layaway_item_exchanges")
        .select("*")
        .eq("layaway_id", id)
        .order("created_at", { ascending: false }),
      supabase
        .from("business_settings")
        .select("business_name, tagline, logo_url, ticket_show_logo, whatsapp_phone, address, email")
        .eq("id", 1)
        .single(),
    ]);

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
    <LayawayDetailClient
      layaway={{
        ...layaway,
        total: Number(layaway.total),
        deposit: Number(layaway.deposit),
        paid: Number(layaway.paid),
        balance: Number(layaway.balance),
        subtotal: Number(layaway.subtotal),
        discount: Number(layaway.discount),
      }}
      items={(itemsRes.data ?? []).map((i) => ({
        ...i,
        unit_price: Number(i.unit_price),
        line_total: Number(i.line_total),
      }))}
      payments={(paymentsRes.data ?? []).map((p) => ({
        ...p,
        amount: Number(p.amount),
      }))}
      products={products}
      exchanges={exchangesRes.data ?? []}
      businessSettings={businessRes.data ?? {
        business_name: "THE SNEAKER SHOP",
        tagline: null,
        logo_url: null,
        ticket_show_logo: false,
        whatsapp_phone: null,
        address: null,
        email: null,
      }}
    />
  );
}
