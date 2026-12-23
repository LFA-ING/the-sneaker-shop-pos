import { createClient } from "@/lib/supabase/server";
import { CajaClient } from "./caja-client";

export const dynamic = "force-dynamic";

export default async function CajaPage() {
  const supabase = await createClient();

  // Sesión abierta
  const { data: openSession } = await supabase
    .from("cash_sessions")
    .select("*")
    .eq("status", "open")
    .order("opened_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let openSessionData = null;

  if (openSession) {
    const sessionId = openSession.id;

    const [
      { data: sales },
      { data: layawayPayments },
      { data: creditPayments },
    ] = await Promise.all([
      supabase
        .from("sales")
        .select("id, total")
        .eq("cash_session_id", sessionId)
        .eq("status", "completed"),
      supabase
        .from("layaway_payments")
        .select("amount, method")
        .eq("method", "cash")
        .in(
          "layaway_id",
          (
            await supabase
              .from("layaways")
              .select("id")
              .eq("cash_session_id", sessionId)
          ).data?.map((l) => l.id) ?? []
        ),
      supabase
        .from("credit_payments")
        .select("amount, method")
        .eq("method", "cash")
        .in(
          "credit_id",
          (
            await supabase
              .from("credits")
              .select("id")
              .eq("cash_session_id", sessionId)
          ).data?.map((c) => c.id) ?? []
        ),
    ]);

    // Pagos de ventas por método
    const saleIds = (sales ?? []).map((s) => s.id);
    const { data: payments } =
      saleIds.length > 0
        ? await supabase
            .from("payments")
            .select("method, amount")
            .in("sale_id", saleIds)
        : { data: [] };

    let salesCash = 0;
    let salesCard = 0;
    let salesTransfer = 0;
    let salesOther = 0;

    (payments ?? []).forEach((p) => {
      const amount = Number(p.amount);
      switch (p.method) {
        case "cash":
          salesCash += amount;
          break;
        case "card":
          salesCard += amount;
          break;
        case "transfer":
          salesTransfer += amount;
          break;
        default:
          salesOther += amount;
      }
    });

    const totalSales = (sales ?? []).reduce((s, x) => s + Number(x.total), 0);
    const layawayPaymentsCash = (layawayPayments ?? []).reduce(
      (s, x) => s + Number(x.amount),
      0
    );
    const creditPaymentsCash = (creditPayments ?? []).reduce(
      (s, x) => s + Number(x.amount),
      0
    );

    const expectedCash =
      Number(openSession.initial_cash) +
      salesCash +
      layawayPaymentsCash +
      creditPaymentsCash;

    openSessionData = {
      id: openSession.id,
      opened_at: openSession.opened_at,
      initial_cash: Number(openSession.initial_cash),
      expected_cash: expectedCash,
      sales_cash: salesCash,
      sales_card: salesCard,
      sales_transfer: salesTransfer,
      sales_other: salesOther,
      layaway_payments_cash: layawayPaymentsCash,
      credit_payments_cash: creditPaymentsCash,
      total_sales: totalSales,
      sales_count: (sales ?? []).length,
      layaway_payments_count: (layawayPayments ?? []).length,
      credit_payments_count: (creditPayments ?? []).length,
    };
  }

  // Historial de sesiones cerradas
  const { data: closedSessions } = await supabase
    .from("cash_sessions")
    .select("*")
    .eq("status", "closed")
    .order("closed_at", { ascending: false })
    .limit(20);

  return (
    <CajaClient
      openSession={openSessionData}
      closedSessions={(closedSessions ?? []).map((s) => ({
        id: s.id,
        opened_at: s.opened_at,
        closed_at: s.closed_at!,
        initial_cash: Number(s.initial_cash),
        expected_cash: Number(s.expected_cash ?? 0),
        actual_cash: Number(s.actual_cash ?? 0),
        difference: Number(s.difference ?? 0),
        notes: s.notes,
      }))}
    />
  );
}
