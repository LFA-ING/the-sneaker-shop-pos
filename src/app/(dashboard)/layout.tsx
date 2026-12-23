import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  // Contador de cobros del día (layaways + créditos pendientes que vencen hoy o antes)
  const { count } = await supabase
    .from("cobros_hoy")
    .select("*", { count: "exact", head: true });

  const { data: business } = await supabase
    .from("business_settings")
    .select("logo_url, business_name")
    .eq("id", 1)
    .single();

  return (
    <DashboardShell
      userEmail={user.email ?? ""}
      userName={profile?.full_name ?? "Usuario"}
      userRole={profile?.role ?? "cashier"}
      cobrosCount={count ?? 0}
      logoUrl={business?.logo_url ?? null}
      businessName={business?.business_name ?? "THE SNEAKER SHOP"}
    >
      {children}
    </DashboardShell>
  );
}
