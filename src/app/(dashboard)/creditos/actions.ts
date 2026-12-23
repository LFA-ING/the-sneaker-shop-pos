"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const creditItemSchema = z.object({
  variant_id: z.string().uuid(),
  product_name: z.string(),
  variant_description: z.string().optional().default(""),
  sku: z.string(),
  quantity: z.number().int().min(1),
  unit_price: z.number().min(0),
});

const createCreditSchema = z.object({
  items: z.array(creditItemSchema).min(1, "Al menos un producto"),
  customer_id: z.string().uuid().nullable().optional(),
  customer_name: z.string().min(2, "Nombre requerido"),
  customer_phone: z.string().optional().or(z.literal("")),
  deposit: z.number().min(0).default(0),
  deposit_method: z.enum(["cash", "card", "transfer", "other"]).default("cash"),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
  notes: z.string().max(500).optional().default(""),
  discount: z.number().min(0).default(0),
});

export async function createCredit(input: z.infer<typeof createCreditSchema>) {
  const parsed = createCreditSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_credit", {
    p_items: parsed.data.items,
    p_customer_id: parsed.data.customer_id ?? null,
    p_customer_name: parsed.data.customer_name,
    p_customer_phone: parsed.data.customer_phone || null,
    p_due_date: parsed.data.due_date,
    p_deposit: parsed.data.deposit,
    p_deposit_method: parsed.data.deposit_method,
    p_notes: parsed.data.notes ?? null,
    p_discount: parsed.data.discount ?? 0,
  });

  if (error) return { error: error.message };

  revalidatePath("/creditos");
  revalidatePath("/");
  revalidatePath("/productos");
  revalidatePath("/notificaciones");

  return {
    success: true,
    credit: data as {
      credit_id: string;
      folio: string;
      total: number;
      balance: number;
    },
  };
}

export async function addCreditPayment(
  creditId: string,
  amount: number,
  method: "cash" | "card" | "transfer" | "other",
  reference?: string
) {
  if (amount <= 0) return { error: "Monto mayor a cero" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("add_credit_payment", {
    p_credit_id: creditId,
    p_amount: amount,
    p_method: method,
    p_reference: reference || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/creditos");
  revalidatePath(`/creditos/${creditId}`);
  revalidatePath("/");
  revalidatePath("/notificaciones");

  return { success: true, result: data };
}
