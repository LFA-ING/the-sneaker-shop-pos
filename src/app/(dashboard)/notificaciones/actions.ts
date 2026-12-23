"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function dismissReminder(reminderId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const { error } = await supabase
    .from("reminders")
    .update({
      is_dismissed: true,
      dismissed_at: new Date().toISOString(),
      dismissed_by: user.id,
    })
    .eq("id", reminderId);

  if (error) return { error: error.message };
  revalidatePath("/notificaciones");
  revalidatePath("/");
  return { success: true };
}
