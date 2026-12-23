"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const layawayItemSchema = z.object({
  variant_id: z.string().uuid(),
  product_name: z.string(),
  variant_description: z.string().optional().default(""),
  sku: z.string(),
  quantity: z.number().int().min(1),
  unit_price: z.number().min(0),
});

const createLayawaySchema = z.object({
  items: z.array(layawayItemSchema).min(1, "Al menos un producto"),
  customer_id: z.string().uuid().nullable().optional(),
  customer_name: z.string().min(2, "Nombre requerido"),
  customer_phone: z.string().optional().or(z.literal("")),
  deposit: z.number().min(0.01, "Anticipo mayor a cero"),
  deposit_method: z.enum(["cash", "card", "transfer", "other"]),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
  notes: z.string().max(500).optional().default(""),
  discount: z.number().min(0).default(0),
});

export async function createLayaway(input: z.infer<typeof createLayawaySchema>) {
  const parsed = createLayawaySchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_layaway", {
    p_items: parsed.data.items,
    p_customer_id: parsed.data.customer_id ?? null,
    p_customer_name: parsed.data.customer_name,
    p_customer_phone: parsed.data.customer_phone || null,
    p_deposit: parsed.data.deposit,
    p_deposit_method: parsed.data.deposit_method,
    p_due_date: parsed.data.due_date,
    p_notes: parsed.data.notes ?? null,
    p_discount: parsed.data.discount ?? 0,
  });

  if (error) return { error: error.message };

  revalidatePath("/apartados");
  revalidatePath("/");
  revalidatePath("/productos");
  revalidatePath("/notificaciones");

  return {
    success: true,
    layaway: data as {
      layaway_id: string;
      folio: string;
      total: number;
      balance: number;
    },
  };
}

export async function addLayawayPayment(
  layawayId: string,
  amount: number,
  method: "cash" | "card" | "transfer" | "other",
  reference?: string
) {
  if (amount <= 0) return { error: "Monto mayor a cero" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("add_layaway_payment", {
    p_layaway_id: layawayId,
    p_amount: amount,
    p_method: method,
    p_reference: reference || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/apartados");
  revalidatePath(`/apartados/${layawayId}`);
  revalidatePath("/");
  revalidatePath("/notificaciones");

  return { success: true, result: data };
}

export async function cancelLayaway(layawayId: string, reason: string) {
  if (reason.trim().length < 8) {
    return { error: "Motivo requerido (mínimo 8 caracteres)" };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_layaway", {
    p_layaway_id: layawayId,
    p_reason: reason.trim(),
  });

  if (error) return { error: error.message };

  revalidatePath("/apartados");
  revalidatePath(`/apartados/${layawayId}`);
  revalidatePath("/");
  revalidatePath("/productos");
  revalidatePath("/notificaciones");

  return { success: true };
}

export async function exchangeLayawayItem(input: {
  request_id: string;
  layaway_id: string;
  old_item_id: string;
  new_variant_id: string;
  quantity: number;
  reason: string;
}) {
  if (input.quantity <= 0) return { error: "Cantidad inválida" };
  if (input.reason.trim().length < 8) {
    return { error: "Motivo requerido (mínimo 8 caracteres)" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("exchange_layaway_item", {
    p_request_id: input.request_id,
    p_layaway_id: input.layaway_id,
    p_old_item_id: input.old_item_id,
    p_new_variant_id: input.new_variant_id,
    p_quantity: input.quantity,
    p_reason: input.reason.trim(),
  });

  if (error) return { error: error.message };

  revalidatePath("/apartados");
  revalidatePath(`/apartados/${input.layaway_id}`);
  revalidatePath("/productos");
  revalidatePath("/");

  return { success: true, result: data };
}
