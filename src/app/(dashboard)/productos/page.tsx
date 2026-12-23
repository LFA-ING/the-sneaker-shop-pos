import { createClient } from "@/lib/supabase/server";
import { ProductsClient } from "./products-client";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const supabase = await createClient();

  const [productsRes, categoriesRes, brandsRes, imagesRes] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, description, category_id, brand_id, is_active, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("categories")
      .select("id, name")
      .eq("is_active", true)
      .order("name"),
    supabase.from("brands").select("id, name").order("name"),
    supabase
      .from("product_images")
      .select("product_id, storage_path, is_primary")
      .eq("is_primary", true),
  ]);

  const products = productsRes.data ?? [];
  const categories = categoriesRes.data ?? [];
  const brands = brandsRes.data ?? [];

  const imageByProduct = new Map<string, string>();
  imagesRes.data?.forEach((img) => {
    if (img.is_primary && img.storage_path) {
      imageByProduct.set(img.product_id, img.storage_path);
    }
  });

  const { data: variantsData } = await supabase
    .from("product_variants")
    .select("product_id, stock, price")
    .eq("is_active", true);

  const variantsByProduct = new Map<
    string,
    { count: number; totalStock: number; minPrice: number | null }
  >();

  variantsData?.forEach((v) => {
    const existing = variantsByProduct.get(v.product_id) ?? {
      count: 0,
      totalStock: 0,
      minPrice: null,
    };
    existing.count += 1;
    existing.totalStock += v.stock;
    existing.minPrice =
      existing.minPrice === null || v.price < existing.minPrice
        ? Number(v.price)
        : existing.minPrice;
    variantsByProduct.set(v.product_id, existing);
  });

  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const brandMap = new Map(brands.map((b) => [b.id, b.name]));

  const enriched = products.map((p) => {
    const v = variantsByProduct.get(p.id);
    return {
      ...p,
      category_name: p.category_id ? catMap.get(p.category_id) ?? null : null,
      brand_name: p.brand_id ? brandMap.get(p.brand_id) ?? null : null,
      variant_count: v?.count ?? 0,
      total_stock: v?.totalStock ?? 0,
      min_price: v?.minPrice ?? null,
      image_url: imageByProduct.get(p.id) ?? null,
    };
  });

  return (
    <ProductsClient
      products={enriched}
      categories={categories}
      brands={brands}
    />
  );
}
