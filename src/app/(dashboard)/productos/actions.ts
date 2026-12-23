"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const productSchema = z.object({
  name: z.string().min(2, "Mínimo 2 caracteres").max(120, "Máximo 120 caracteres"),
  description: z.string().max(1000).optional().or(z.literal("")),
  category_id: z.string().uuid().optional().nullable(),
  brand_id: z.string().uuid().optional().nullable(),
});

const variantSchema = z.object({
  sku: z.string().min(1, "SKU requerido").max(20, "Máximo 20 caracteres"),
  price: z.coerce.number().min(0, "Precio debe ser ≥ 0"),
  cost: z.coerce.number().min(0, "Costo debe ser ≥ 0"),
  stock: z.coerce.number().int().min(0, "Stock debe ser ≥ 0"),
  min_stock: z.coerce.number().int().min(0, "Stock mínimo debe ser ≥ 0"),
  attributes: z.record(z.string(), z.string()).optional(),
});

export type VariantInput = z.infer<typeof variantSchema>;

function parseVariantJson(raw: string): unknown[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function createProduct(formData: FormData) {
  const productParsed = productSchema.safeParse({
    name: String(formData.get("name") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim() || undefined,
    category_id: String(formData.get("category_id") ?? "") || null,
    brand_id: String(formData.get("brand_id") ?? "") || null,
  });

  if (!productParsed.success) {
    return { error: productParsed.error.issues[0].message };
  }

  const variantsRaw = parseVariantJson(String(formData.get("variants") ?? "[]"));
  if (variantsRaw.length === 0) {
    return { error: "Debes agregar al menos una variante" };
  }

  const variants: VariantInput[] = [];
  for (const v of variantsRaw) {
    const parsed = variantSchema.safeParse(v);
    if (!parsed.success) {
      return { error: `Variante inválida: ${parsed.error.issues[0].message}` };
    }
    variants.push(parsed.data);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  // Insertar producto
  const { data: product, error: productError } = await supabase
    .from("products")
    .insert({
      name: productParsed.data.name,
      description: productParsed.data.description ?? null,
      category_id: productParsed.data.category_id,
      brand_id: productParsed.data.brand_id,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (productError || !product) {
    return { error: productError?.message ?? "Error al crear producto" };
  }

  // Insertar variantes
  const variantRows = variants.map((v) => ({
    product_id: product.id,
    sku: v.sku,
    attributes: v.attributes ?? {},
    price: v.price,
    cost: v.cost,
    stock: v.stock,
    min_stock: v.min_stock,
  }));

  const { error: variantsError } = await supabase
    .from("product_variants")
    .insert(variantRows);

  if (variantsError) {
    // Rollback manual del producto
    await supabase.from("products").delete().eq("id", product.id);
    if (variantsError.code === "23505") {
      return { error: "Uno o más SKUs ya existen. Verifica los códigos." };
    }
    return { error: variantsError.message };
  }

  revalidatePath("/productos");
  revalidatePath("/");
  return { success: true, product_id: product.id };
}

export async function updateProduct(id: string, formData: FormData) {
  const productParsed = productSchema.safeParse({
    name: String(formData.get("name") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim() || undefined,
    category_id: String(formData.get("category_id") ?? "") || null,
    brand_id: String(formData.get("brand_id") ?? "") || null,
  });

  if (!productParsed.success) {
    return { error: productParsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({
      name: productParsed.data.name,
      description: productParsed.data.description ?? null,
      category_id: productParsed.data.category_id,
      brand_id: productParsed.data.brand_id,
    })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/productos");
  revalidatePath("/");
  return { success: true };
}

export async function toggleProductActive(id: string, isActive: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({ is_active: !isActive })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidatePath("/productos");
  revalidatePath("/");
  return { success: true };
}

export async function deleteProduct(id: string) {
  const supabase = await createClient();

  // Verificar si tiene ventas asociadas
  const { count: saleCount } = await supabase
    .from("sale_items")
    .select("*", { count: "exact", head: true })
    .in(
      "variant_id",
      (
        await supabase
          .from("product_variants")
          .select("id")
          .eq("product_id", id)
      ).data?.map((v) => v.id) ?? []
    );

  if (saleCount && saleCount > 0) {
    return {
      error: "No se puede eliminar: el producto tiene ventas asociadas. Desactívalo.",
    };
  }

  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/productos");
  revalidatePath("/");
  return { success: true };
}

export async function generateSkuAction() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("generate_sku");
  if (error || !data) return { error: error?.message ?? "Error al generar SKU" };
  return { sku: String(data) };
}

export async function addVariant(productId: string, formData: FormData) {
  const parsed = variantSchema.safeParse({
    sku: String(formData.get("sku") ?? "").trim(),
    price: formData.get("price"),
    cost: formData.get("cost") ?? 0,
    stock: formData.get("stock") ?? 0,
    min_stock: formData.get("min_stock") ?? 0,
    attributes: JSON.parse(String(formData.get("attributes") ?? "{}") || "{}"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("product_variants").insert({
    product_id: productId,
    sku: parsed.data.sku,
    attributes: parsed.data.attributes ?? {},
    price: parsed.data.price,
    cost: parsed.data.cost,
    stock: parsed.data.stock,
    min_stock: parsed.data.min_stock,
  });

  if (error) {
    if (error.code === "23505") return { error: "El SKU ya existe" };
    return { error: error.message };
  }

  revalidatePath("/productos");
  return { success: true };
}

export async function updateVariant(id: string, formData: FormData) {
  const parsed = variantSchema.safeParse({
    sku: String(formData.get("sku") ?? "").trim(),
    price: formData.get("price"),
    cost: formData.get("cost") ?? 0,
    stock: formData.get("stock") ?? 0,
    min_stock: formData.get("min_stock") ?? 0,
    attributes: JSON.parse(String(formData.get("attributes") ?? "{}") || "{}"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("product_variants")
    .update({
      sku: parsed.data.sku,
      attributes: parsed.data.attributes ?? {},
      price: parsed.data.price,
      cost: parsed.data.cost,
      stock: parsed.data.stock,
      min_stock: parsed.data.min_stock,
    })
    .eq("id", id);

  if (error) {
    if (error.code === "23505") return { error: "El SKU ya existe" };
    return { error: error.message };
  }

  revalidatePath("/productos");
  return { success: true };
}

export async function deleteVariant(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("product_variants").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/productos");
  return { success: true };
}
