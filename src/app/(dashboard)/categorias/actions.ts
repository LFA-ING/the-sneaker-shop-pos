"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const categorySchema = z.object({
  name: z.string().min(2, "Mínimo 2 caracteres").max(60, "Máximo 60 caracteres"),
  slug: z
    .string()
    .min(2, "Mínimo 2 caracteres")
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Solo minúsculas, números y guiones"),
  description: z.string().max(300).optional().or(z.literal("")),
});

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

export async function createCategory(formData: FormData) {
  const nameRaw = String(formData.get("name") ?? "").trim();
  const slugRaw = String(formData.get("slug") ?? "").trim() || slugify(nameRaw);
  const descriptionRaw = String(formData.get("description") ?? "").trim();

  const parsed = categorySchema.safeParse({
    name: nameRaw,
    slug: slugRaw,
    description: descriptionRaw || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description ?? null,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "Ya existe una categoría con ese slug" };
    }
    return { error: error.message };
  }

  revalidatePath("/categorias");
  revalidatePath("/");
  return { success: true };
}

export async function updateCategory(id: string, formData: FormData) {
  const nameRaw = String(formData.get("name") ?? "").trim();
  const slugRaw = String(formData.get("slug") ?? "").trim() || slugify(nameRaw);
  const descriptionRaw = String(formData.get("description") ?? "").trim();

  const parsed = categorySchema.safeParse({
    name: nameRaw,
    slug: slugRaw,
    description: descriptionRaw || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .update({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description ?? null,
    })
    .eq("id", id);

  if (error) {
    if (error.code === "23505") {
      return { error: "Ya existe una categoría con ese slug" };
    }
    return { error: error.message };
  }

  revalidatePath("/categorias");
  revalidatePath("/");
  return { success: true };
}

export async function toggleCategoryActive(id: string, isActive: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .update({ is_active: !isActive })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidatePath("/categorias");
  revalidatePath("/");
  return { success: true };
}

export async function deleteCategory(id: string) {
  const supabase = await createClient();

  // Verificar productos asociados
  const { count } = await supabase
    .from("products")
    .select("*", { count: "exact", head: true })
    .eq("category_id", id);

  if (count && count > 0) {
    return {
      error: `No se puede eliminar: hay ${count} producto(s) asociados. Desactívala en su lugar.`,
    };
  }

  const { error } = await supabase.from("categories").delete().eq("id", id);

  if (error) return { error: error.message };
  revalidatePath("/categorias");
  revalidatePath("/");
  return { success: true };
}
