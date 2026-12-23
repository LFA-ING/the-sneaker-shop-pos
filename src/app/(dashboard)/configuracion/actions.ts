"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const businessSchema = z.object({
  business_name: z.string().min(2, "Nombre requerido").max(100),
  tagline: z.string().max(100).optional().or(z.literal("")),
  address: z.string().max(200).optional().or(z.literal("")),
  email: z.string().email("Correo inválido").optional().or(z.literal("")),
  rfc: z.string().max(20).optional().or(z.literal("")),
  logo_url: z.string().max(500).optional().or(z.literal("")),
  whatsapp_phone: z.string().max(30).optional().or(z.literal("")),
  social_instagram: z.string().max(100).optional().or(z.literal("")),
  social_facebook: z.string().max(100).optional().or(z.literal("")),
  ticket_footer: z.string().max(200).optional().or(z.literal("")),
  ticket_policies: z.string().max(1000).optional().or(z.literal("")),
});

export async function updateBusinessSettings(formData: FormData) {
  const parsed = businessSchema.safeParse({
    business_name: String(formData.get("business_name") ?? "").trim(),
    tagline: String(formData.get("tagline") ?? "").trim() || undefined,
    address: String(formData.get("address") ?? "").trim() || undefined,
    email: String(formData.get("email") ?? "").trim() || undefined,
    rfc: String(formData.get("rfc") ?? "").trim() || undefined,
    logo_url: String(formData.get("logo_url") ?? "").trim() || undefined,
    whatsapp_phone: String(formData.get("whatsapp_phone") ?? "").trim() || undefined,
    social_instagram: String(formData.get("social_instagram") ?? "").trim() || undefined,
    social_facebook: String(formData.get("social_facebook") ?? "").trim() || undefined,
    ticket_footer: String(formData.get("ticket_footer") ?? "").trim() || undefined,
    ticket_policies: String(formData.get("ticket_policies") ?? "").trim() || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const { error } = await supabase
    .from("business_settings")
    .update({
      business_name: parsed.data.business_name,
      tagline: parsed.data.tagline ?? null,
      address: parsed.data.address ?? null,
      email: parsed.data.email ?? null,
      rfc: parsed.data.rfc ?? null,
      logo_url: parsed.data.logo_url ?? null,
      whatsapp_phone: parsed.data.whatsapp_phone ?? null,
      social_instagram: parsed.data.social_instagram ?? null,
      social_facebook: parsed.data.social_facebook ?? null,
      ticket_footer: parsed.data.ticket_footer ?? null,
      ticket_policies: parsed.data.ticket_policies ?? null,
      updated_by: user.id,
    })
    .eq("id", 1);

  if (error) return { error: error.message };

  revalidatePath("/configuracion");
  return { success: true };
}

const layawaySettingsSchema = z.object({
  default_duration_days: z.coerce.number().int().min(1).max(365),
  min_deposit_percent: z.coerce.number().min(0).max(100),
});

export async function updateLayawaySettings(formData: FormData) {
  const parsed = layawaySettingsSchema.safeParse({
    default_duration_days: formData.get("default_duration_days"),
    min_deposit_percent: formData.get("min_deposit_percent"),
  });

  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const { error } = await supabase
    .from("layaway_settings")
    .update({
      default_duration_days: parsed.data.default_duration_days,
      min_deposit_percent: parsed.data.min_deposit_percent,
      updated_by: user.id,
    })
    .eq("id", 1);

  if (error) return { error: error.message };

  revalidatePath("/configuracion");
  revalidatePath("/apartados");
  return { success: true };
}
