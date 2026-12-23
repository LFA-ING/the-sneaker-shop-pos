"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const saleItemSchema = z.object({
  variant_id: z.string().uuid(),
  product_name: z.string(),
  variant_description: z.string().optional().default(""),
  sku: z.string(),
  quantity: z.number().int().min(1),
  unit_price: z.number().min(0),
  unit_cost: z.number().min(0).optional().default(0),
});

const paymentSchema = z.object({
  method: z.enum(["cash", "card", "transfer", "other"]),
  amount: z.number().min(0),
  cash_received: z.number().min(0).optional(),
  change_given: z.number().min(0).optional(),
  reference: z.string().optional(),
});

const saleSchema = z.object({
  items: z.array(saleItemSchema).min(1, "La venta debe tener al menos un producto"),
  payments: z.array(paymentSchema).min(1, "Debe registrar al menos un pago"),
  customer_id: z.string().uuid().nullable().optional(),
  discount: z.number().min(0).default(0),
  notes: z.string().max(500).optional().default(""),
  idempotency_key: z.string().min(1),
});

export async function createSale(input: {
  items: Array<{
    variant_id: string;
    product_name: string;
    variant_description: string;
    sku: string;
    quantity: number;
    unit_price: number;
    unit_cost: number;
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
  idempotency_key: string;
}) {
  const parsed = saleSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_sale", {
    p_items: parsed.data.items,
    p_payments: parsed.data.payments,
    p_customer_id: parsed.data.customer_id ?? null,
    p_notes: parsed.data.notes ?? null,
    p_idempotency_key: parsed.data.idempotency_key,
    p_discount: parsed.data.discount ?? 0,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/pos");
  revalidatePath("/");
  revalidatePath("/productos");
  revalidatePath("/caja");

  return {
    success: true,
    sale: data as {
      sale_id: string;
      folio: string;
      total: number;
      idempotent: boolean;
    },
  };
}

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

  revalidatePath("/pos");
  revalidatePath("/");
  revalidatePath("/productos");
  revalidatePath("/caja");
  revalidatePath("/reportes");

  return { success: true, result: data };
}
