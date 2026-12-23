import { createClient } from "@/lib/supabase/server";
import { NotificationsClient } from "./notifications-client";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const supabase = await createClient();

  const { data: cobros } = await supabase
    .from("cobros_hoy")
    .select("*")
    .order("fecha_limite", { ascending: true });

  return (
    <NotificationsClient
      cobros={(cobros ?? []).map((c) => ({
        tipo: c.tipo as "layaway" | "credit",
        referencia_id: c.referencia_id,
        folio: c.folio,
        customer_name: c.customer_name,
        customer_phone: c.customer_phone,
        saldo: Number(c.saldo),
        fecha_limite: c.fecha_limite,
        estado_cobro: c.estado_cobro as "vencido" | "hoy" | "proximo",
      }))}
    />
  );
}
