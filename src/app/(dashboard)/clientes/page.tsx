import { createClient } from "@/lib/supabase/server";
import { CustomersClient } from "./customers-client";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const supabase = await createClient();

  const [customersRes, layawaysRes, creditsRes] = await Promise.all([
    supabase
      .from("customers")
      .select("id, full_name, phone, email, address, notes, is_active, created_at")
      .order("full_name"),
    supabase
      .from("layaways")
      .select("customer_id, balance, status")
      .in("status", ["active", "paid"])
      .not("customer_id", "is", null),
    supabase
      .from("credits")
      .select("customer_id, balance, status")
      .eq("status", "active")
      .not("customer_id", "is", null),
  ]);

  const customers = customersRes.data ?? [];

  const layawayStats = new Map<string, { count: number; balance: number }>();
  layawaysRes.data?.forEach((l) => {
    if (!l.customer_id) return;
    const s = layawayStats.get(l.customer_id) ?? { count: 0, balance: 0 };
    s.count += 1;
    s.balance += Number(l.balance);
    layawayStats.set(l.customer_id, s);
  });

  const creditStats = new Map<string, { count: number; balance: number }>();
  creditsRes.data?.forEach((c) => {
    if (!c.customer_id) return;
    const s = creditStats.get(c.customer_id) ?? { count: 0, balance: 0 };
    s.count += 1;
    s.balance += Number(c.balance);
    creditStats.set(c.customer_id, s);
  });

  const enriched = customers.map((c) => {
    const ls = layawayStats.get(c.id);
    const cs = creditStats.get(c.id);
    return {
      ...c,
      layaways_active: ls?.count ?? 0,
      layaway_balance: ls?.balance ?? 0,
      credits_active: cs?.count ?? 0,
      credit_balance: cs?.balance ?? 0,
    };
  });

  return <CustomersClient customers={enriched} />;
}
