import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { VariantManager } from "./variant-manager";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: product } = await supabase
    .from("products")
    .select("id, name, description, is_active, category_id, brand_id")
    .eq("id", id)
    .single();

  if (!product) notFound();

  const [variantsRes, catRes, brandRes] = await Promise.all([
    supabase
      .from("product_variants")
      .select("*")
      .eq("product_id", id)
      .order("created_at"),
    product.category_id
      ? supabase
          .from("categories")
          .select("name")
          .eq("id", product.category_id)
          .single()
      : Promise.resolve({ data: null }),
    product.brand_id
      ? supabase
          .from("brands")
          .select("name")
          .eq("id", product.brand_id)
          .single()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/productos"
          className="inline-flex items-center gap-2 text-sm text-[#8A8A8A] hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a productos
        </Link>

        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
            {product.name}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-[#8A8A8A]">
            {catRes.data?.name && <span>{catRes.data.name}</span>}
            {brandRes.data?.name && <span>· {brandRes.data.name}</span>}
            {!product.is_active && (
              <span className="px-2 py-1 rounded-md bg-[#1F1F1F] text-[#666] text-xs">
                Inactivo
              </span>
            )}
          </div>
          {product.description && (
            <p className="text-sm text-[#8A8A8A] mt-3 max-w-2xl">
              {product.description}
            </p>
          )}
        </div>

        <VariantManager productId={product.id} variants={variantsRes.data ?? []} />
      </div>
    </div>
  );
}
