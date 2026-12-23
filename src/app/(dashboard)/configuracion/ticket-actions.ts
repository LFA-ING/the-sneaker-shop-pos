"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const ticketSchema = z.object({
  ticket_show_logo: z.coerce.boolean(),
  ticket_font_scale: z.coerce.number().min(0.75).max(1.5),
  ticket_image_scale: z.coerce.number().min(0.75).max(2.0),
  logo_width: z.coerce.number().int().min(20).max(400),
  logo_height: z.coerce.number().int().min(20).max(400),
  logo_position: z.enum(["left", "center", "right"]),
  ticket_iva_enabled: z.coerce.boolean(),
  ticket_iva_rate: z.coerce.number().min(0).max(100),
  logo_url: z.string().max(500).optional().or(z.literal("")),
});

export async function updateTicketSettings(formData: FormData) {
  const parsed = ticketSchema.safeParse({
    ticket_show_logo: formData.get("ticket_show_logo") === "on",
    ticket_font_scale: formData.get("ticket_font_scale"),
    ticket_image_scale: formData.get("ticket_image_scale"),
    logo_width: formData.get("logo_width"),
    logo_height: formData.get("logo_height"),
    logo_position: formData.get("logo_position"),
    ticket_iva_enabled: formData.get("ticket_iva_enabled") === "on",
    ticket_iva_rate: formData.get("ticket_iva_rate"),
    logo_url: String(formData.get("logo_url") ?? "").trim() || undefined,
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
      ticket_show_logo: parsed.data.ticket_show_logo,
      ticket_font_scale: parsed.data.ticket_font_scale,
      ticket_image_scale: parsed.data.ticket_image_scale,
      logo_width: parsed.data.logo_width,
      logo_height: parsed.data.logo_height,
      logo_position: parsed.data.logo_position,
      ticket_iva_enabled: parsed.data.ticket_iva_enabled,
      ticket_iva_rate: parsed.data.ticket_iva_rate,
      logo_url: parsed.data.logo_url ?? null,
      updated_by: user.id,
    })
    .eq("id", 1);

  if (error) return { error: error.message };

  revalidatePath("/configuracion");
  return { success: true };
}
