import { createClient } from "@/lib/supabase/server";
import { CategoriesClient } from "./categories-client";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const supabase = await createClient();

  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, slug, description, is_active, created_at")
    .order("name", { ascending: true });

  // Contar productos por categoría
  const { data: productCounts } = await supabase
    .from("products")
    .select("category_id")
    .not("category_id", "is", null);

  const counts = new Map<string, number>();
  productCounts?.forEach((p) => {
    if (p.category_id) {
      counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);
    }
  });

  const categoriesWithCount = (categories ?? []).map((c) => ({
    ...c,
    product_count: counts.get(c.id) ?? 0,
  }));

  return <CategoriesClient categories={categoriesWithCount} />;
}
