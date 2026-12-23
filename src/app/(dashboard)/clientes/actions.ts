"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const customerSchema = z.object({
  full_name: z.string().min(2, "Mínimo 2 caracteres").max(120, "Máximo 120 caracteres"),
  phone: z.string().max(30).optional().or(z.literal("")),
  email: z.string().email("Correo inválido").optional().or(z.literal("")),
  address: z.string().max(200).optional().or(z.literal("")),
  notes: z.string().max(500).optional().or(z.literal("")),
});

export async function createCustomer(formData: FormData) {
  const parsed = customerSchema.safeParse({
    full_name: String(formData.get("full_name") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim() || undefined,
    email: String(formData.get("email") ?? "").trim() || undefined,
    address: String(formData.get("address") ?? "").trim() || undefined,
    notes: String(formData.get("notes") ?? "").trim() || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("customers").insert({
    full_name: parsed.data.full_name,
    phone: parsed.data.phone ?? null,
    email: parsed.data.email ?? null,
    address: parsed.data.address ?? null,
    notes: parsed.data.notes ?? null,
  });

  if (error) return { error: error.message };
  revalidatePath("/clientes");
  return { success: true };
}

export async function updateCustomer(id: string, formData: FormData) {
  const parsed = customerSchema.safeParse({
    full_name: String(formData.get("full_name") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim() || undefined,
    email: String(formData.get("email") ?? "").trim() || undefined,
    address: String(formData.get("address") ?? "").trim() || undefined,
    notes: String(formData.get("notes") ?? "").trim() || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone ?? null,
      email: parsed.data.email ?? null,
      address: parsed.data.address ?? null,
      notes: parsed.data.notes ?? null,
    })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidatePath("/clientes");
  return { success: true };
}

export async function toggleCustomerActive(id: string, isActive: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update({ is_active: !isActive })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/clientes");
  return { success: true };
}

export async function deleteCustomer(id: string) {
  const supabase = await createClient();

  // Bloquear si tiene apartados o créditos activos
  const [{ count: layawayCount }, { count: creditCount }] = await Promise.all([
    supabase
      .from("layaways")
      .select("*", { count: "exact", head: true })
      .eq("customer_id", id)
      .in("status", ["active", "paid"]),
    supabase
      .from("credits")
      .select("*", { count: "exact", head: true })
      .eq("customer_id", id)
      .eq("status", "active"),
  ]);

  if ((layawayCount ?? 0) + (creditCount ?? 0) > 0) {
    return {
      error: "No se puede eliminar: el cliente tiene apartados o créditos activos.",
    };
  }

  const { error } = await supabase.from("customers").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/clientes");
  return { success: true };
}
