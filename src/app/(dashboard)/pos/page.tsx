import { createClient } from "@/lib/supabase/server";
import { PosClient } from "./pos-client";
import type { PosProduct, Category } from "./types";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const supabase = await createClient();

  const [productsRes, variantsRes, categoriesRes, brandsRes, imagesRes] =
    await Promise.all([
      supabase
        .from("products")
        .select("id, name, category_id, brand_id, is_active")
        .eq("is_active", true)
        .order("name"),
      supabase
        .from("product_variants")
        .select("id, product_id, sku, attributes, price, stock, reserved_stock, is_active")
        .eq("is_active", true),
      supabase
        .from("categories")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("name"),
      supabase.from("brands").select("id, name"),
      supabase
        .from("product_images")
        .select("product_id, storage_path")
        .eq("is_primary", true),
    ]);

  const products = productsRes.data ?? [];
  const variants = variantsRes.data ?? [];
  const categories: Category[] = categoriesRes.data ?? [];
  const brands = brandsRes.data ?? [];

  const imageByProduct = new Map<string, string>();
  imagesRes.data?.forEach((img) => {
    if (img.storage_path) imageByProduct.set(img.product_id, img.storage_path);
  });

  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const brandMap = new Map(brands.map((b) => [b.id, b.name]));

  const variantsByProduct = new Map<string, PosProduct["variants"]>();
  variants.forEach((v) => {
    const available = Math.max(0, v.stock - v.reserved_stock);
    const existing = variantsByProduct.get(v.product_id) ?? [];
    existing.push({
      ...v,
      attributes: (v.attributes as Record<string, unknown>) ?? {},
      available_stock: available,
      price: Number(v.price),
    });
    variantsByProduct.set(v.product_id, existing);
  });

  const enriched: PosProduct[] = products.map((p) => {
    const vs = variantsByProduct.get(p.id) ?? [];
    const prices = vs.map((v) => v.price);
    const totalAvailable = vs.reduce((s, v) => s + v.available_stock, 0);
    return {
      id: p.id,
      name: p.name,
      category_id: p.category_id,
      category_name: p.category_id ? catMap.get(p.category_id) ?? null : null,
      brand_name: p.brand_id ? brandMap.get(p.brand_id) ?? null : null,
      is_active: p.is_active,
      variants: vs,
      min_price: prices.length > 0 ? Math.min(...prices) : 0,
      total_available: totalAvailable,
      image_url: imageByProduct.get(p.id) ?? null,
    };
  });

  return <PosClient products={enriched} categories={categories} />;
}
