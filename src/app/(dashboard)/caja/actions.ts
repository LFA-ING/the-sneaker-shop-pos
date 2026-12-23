"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const openSessionSchema = z.object({
  initial_cash: z.coerce.number().min(0, "Fondo inicial debe ser ≥ 0"),
  notes: z.string().max(300).optional().or(z.literal("")),
});

export async function openCashSession(formData: FormData) {
  const parsed = openSessionSchema.safeParse({
    initial_cash: formData.get("initial_cash"),
    notes: String(formData.get("notes") ?? "").trim() || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  // Verificar que no haya una sesión abierta
  const { data: existing } = await supabase
    .from("cash_sessions")
    .select("id")
    .eq("status", "open")
    .limit(1);

  if (existing && existing.length > 0) {
    return { error: "Ya hay una sesión de caja abierta. Ciérrala antes de abrir otra." };
  }

  const { error } = await supabase.from("cash_sessions").insert({
    user_id: user.id,
    initial_cash: parsed.data.initial_cash,
    notes: parsed.data.notes ?? null,
  });

  if (error) return { error: error.message };

  revalidatePath("/caja");
  revalidatePath("/");
  return { success: true };
}

export async function closeCashSession(
  sessionId: string,
  actualCash: number,
  notes: string
) {
  if (actualCash < 0) return { error: "El efectivo contado debe ser ≥ 0" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("close_cash_session", {
    p_session_id: sessionId,
    p_actual_cash: actualCash,
    p_notes: notes.trim() || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/caja");
  revalidatePath("/");
  return { success: true, result: data };
}
