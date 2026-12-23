"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const adjustmentSchema = z.object({
  variant_id: z.string().uuid(),
  quantity: z.coerce.number().int().refine((v) => v !== 0, "Cantidad no puede ser 0"),
  movement_type: z.enum(["purchase", "adjustment", "loss", "correction", "return"]),
  reason: z.string().min(3, "Motivo requerido").max(300),
});

export async function createInventoryAdjustment(formData: FormData) {
  const parsed = adjustmentSchema.safeParse({
    variant_id: formData.get("variant_id"),
    quantity: formData.get("quantity"),
    movement_type: formData.get("movement_type"),
    reason: String(formData.get("reason") ?? "").trim(),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  // Bloquear variante
  const { data: variant } = await supabase
    .from("product_variants")
    .select("id, stock, reserved_stock, sku")
    .eq("id", parsed.data.variant_id)
    .single();

  if (!variant) return { error: "Variante no encontrada" };

  const newStock = variant.stock + parsed.data.quantity;
  if (newStock < 0) {
    return { error: "El ajuste dejaría el stock en negativo" };
  }
  if (newStock < variant.reserved_stock) {
    return {
      error: `El ajuste dejaría el stock (${newStock}) por debajo del reservado (${variant.reserved_stock})`,
    };
  }

  const { error: updErr } = await supabase
    .from("product_variants")
    .update({ stock: newStock })
    .eq("id", parsed.data.variant_id);

  if (updErr) return { error: updErr.message };

  const { error: movErr } = await supabase
    .from("inventory_movements")
    .insert({
      variant_id: parsed.data.variant_id,
      movement_type: parsed.data.movement_type,
      quantity: parsed.data.quantity,
      previous_stock: variant.stock,
      new_stock: newStock,
      reason: parsed.data.reason,
      user_id: user.id,
    });

  if (movErr) return { error: movErr.message };

  revalidatePath("/inventario");
  revalidatePath("/productos");
  revalidatePath("/");
  return { success: true };
}
