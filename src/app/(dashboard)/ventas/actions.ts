"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function editSale(input: {
  sale_id: string;
  items: Array<{
    variant_id: string;
    product_name: string;
    variant_description: string;
    sku: string;
    quantity: number;
    unit_price: number;
  }>;
  payments: Array<{
    method: "cash" | "card" | "transfer" | "other";
    amount: number;
    cash_received?: number;
    change_given?: number;
    reference?: string;
  }>;
  customer_id?: string | null;
  discount?: number;
  notes?: string;
  reason: string;
}) {
  if (input.reason.trim().length < 8) {
    return { error: "Motivo requerido (mínimo 8 caracteres)" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("edit_sale", {
    p_sale_id: input.sale_id,
    p_items: input.items,
    p_payments: input.payments,
    p_customer_id: input.customer_id ?? null,
    p_notes: input.notes ?? null,
    p_discount: input.discount ?? 0,
    p_reason: input.reason.trim(),
  });

  if (error) return { error: error.message };

  revalidatePath("/ventas");
  revalidatePath("/pos");
  revalidatePath("/");
  revalidatePath("/productos");
  revalidatePath("/caja");
  revalidatePath("/reportes");

  return { success: true, result: data };
}
