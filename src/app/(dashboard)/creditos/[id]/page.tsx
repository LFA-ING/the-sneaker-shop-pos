import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { CreditDetailClient } from "./credit-detail-client";

export const dynamic = "force-dynamic";

export default async function CreditDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: credit } = await supabase
    .from("credits")
    .select("*")
    .eq("id", id)
    .single();

  if (!credit) notFound();

  const [itemsRes, paymentsRes] = await Promise.all([
    supabase
      .from("credit_items")
      .select("*")
      .eq("credit_id", id)
      .order("created_at"),
    supabase
      .from("credit_payments")
      .select("*")
      .eq("credit_id", id)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <CreditDetailClient
      credit={{
        ...credit,
        total: Number(credit.total),
        deposit: Number(credit.deposit),
        paid: Number(credit.paid),
        balance: Number(credit.balance),
        subtotal: Number(credit.subtotal),
        discount: Number(credit.discount),
      }}
      items={(itemsRes.data ?? []).map((i) => ({
        ...i,
        unit_price: Number(i.unit_price),
        line_total: Number(i.line_total),
      }))}
      payments={(paymentsRes.data ?? []).map((p) => ({
        ...p,
        amount: Number(p.amount),
      }))}
    />
  );
}
