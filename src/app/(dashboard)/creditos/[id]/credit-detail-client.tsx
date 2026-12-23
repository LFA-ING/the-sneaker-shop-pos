"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  Phone,
  MessageCircle,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { CreditPaymentModal } from "../credit-payment-modal";
import { formatMXN } from "@/lib/money";
import { buildWhatsAppUrl, buildTelUrl, formatPhoneDisplay } from "@/lib/phone";
import { ShareAccountButton, type AccountData } from "@/components/share/share-account-button";

type Credit = {
  id: string;
  folio: string;
  customer_name: string;
  customer_phone: string | null;
  subtotal: number;
  discount: number;
  total: number;
  deposit: number;
  paid: number;
  balance: number;
  purchase_date: string;
  due_date: string;
  status: "active" | "paid" | "cancelled";
  notes: string | null;
  created_at: string;
  paid_at: string | null;
};

type Item = {
  id: string;
  product_name: string;
  variant_description: string | null;
  sku: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

type Payment = {
  id: string;
  amount: number;
  method: string;
  reference: string | null;
  created_at: string;
};

type BusinessSettings = {
  business_name: string;
  tagline: string | null;
  logo_url: string | null;
  ticket_show_logo: boolean;
  whatsapp_phone: string | null;
  address: string | null;
  email: string | null;
};

export function CreditDetailClient({
  credit,
  items,
  payments,
  businessSettings,
}: {
  credit: Credit;
  items: Item[];
  payments: Payment[];
  businessSettings: BusinessSettings;
}) {
  const [paymentOpen, setPaymentOpen] = useState(false);
  const waUrl = buildWhatsAppUrl(
    credit.customer_phone,
    `Hola ${credit.customer_name.split(" ")[0]}, te contactamos de THE SNEAKER SHOP. Tienes un saldo pendiente de ${formatMXN(credit.balance)} correspondiente a tu crédito ${credit.folio}.`
  );
  const telUrl = buildTelUrl(credit.customer_phone);

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto">
        <Link
          href="/creditos"
          className="inline-flex items-center gap-2 text-sm text-[#8A8A8A] hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a créditos
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap mb-1">
              <code className="text-lg text-[#C8A96A] font-mono font-bold">
                {credit.folio}
              </code>
              <StatusBadge status={credit.status} />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">
              {credit.customer_name}
            </h1>
            {credit.customer_phone && (
              <p className="text-sm text-[#8A8A8A] tabular-nums">
                {formatPhoneDisplay(credit.customer_phone)}
              </p>
            )}
          </div>
          <div className="text-left sm:text-right">
            <p className="text-3xl font-bold text-[#C8A96A] tabular-nums">
              {formatMXN(credit.balance)}
            </p>
            <p className="text-xs text-[#666] uppercase tracking-wider">
              Saldo pendiente
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {credit.status === "active" && credit.balance > 0 && (
            <button
              type="button"
              onClick={() => setPaymentOpen(true)}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors"
            >
              <Banknote className="w-4 h-4" />
              Registrar abono
            </button>
          )}
          {telUrl && (
            <a
              href={telUrl}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-green-400 hover:border-green-500/30 hover:bg-green-500/10 text-sm font-medium transition-colors"
            >
              <Phone className="w-4 h-4" />
              Llamar
            </a>
          )}
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-[#25D366] hover:border-[#25D366]/30 hover:bg-[#25D366]/10 text-sm font-medium transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </a>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <Stat label="Total" value={formatMXN(credit.total)} />
          <Stat label="Anticipo" value={formatMXN(credit.deposit)} accent="green" />
          <Stat label="Abonado" value={formatMXN(credit.paid - credit.deposit)} />
          <Stat label="Saldo" value={formatMXN(credit.balance)} accent="gold" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 text-sm">
          <div className="p-3 rounded-lg bg-[#141414] border border-[#262626]">
            <p className="text-[10px] text-[#666] uppercase tracking-wider mb-1">
              Fecha de compra
            </p>
            <p className="text-white">
              {new Date(credit.purchase_date + "T12:00:00").toLocaleDateString(
                "es-MX",
                { day: "2-digit", month: "long", year: "numeric" }
              )}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#141414] border border-[#262626]">
            <p className="text-[10px] text-[#666] uppercase tracking-wider mb-1">
              Fecha límite
            </p>
            <p className="text-white">
              {new Date(credit.due_date + "T12:00:00").toLocaleDateString(
                "es-MX",
                { day: "2-digit", month: "long", year: "numeric" }
              )}
            </p>
          </div>
        </div>

        <section className="mb-6">
          <h2 className="text-sm font-medium text-[#8A8A8A] uppercase tracking-wider mb-3">
            Productos ({items.length})
          </h2>
          <div className="bg-[#141414] rounded-xl border border-[#262626] divide-y divide-[#1F1F1F]">
            {items.map((it) => (
              <div key={it.id} className="p-4 flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white">
                    {it.product_name}
                  </p>
                  <p className="text-xs text-[#8A8A8A]">
                    {it.variant_description || it.sku}
                  </p>
                  <p className="text-xs text-[#666] font-mono mt-0.5">{it.sku}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm text-white tabular-nums">
                    {it.quantity} × {formatMXN(it.unit_price)}
                  </p>
                  <p className="text-sm font-bold text-[#C8A96A] tabular-nums">
                    {formatMXN(it.line_total)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-6">
          <h2 className="text-sm font-medium text-[#8A8A8A] uppercase tracking-wider mb-3">
            Pagos ({payments.length})
          </h2>
          {payments.length === 0 ? (
            <div className="p-4 rounded-xl border border-dashed border-[#262626] text-sm text-[#666]">
              Sin pagos registrados
            </div>
          ) : (
            <div className="bg-[#141414] rounded-xl border border-[#262626] divide-y divide-[#1F1F1F]">
              {payments.map((p) => (
                <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-white capitalize">
                      {p.method === "cash"
                        ? "Efectivo"
                        : p.method === "card"
                        ? "Tarjeta"
                        : p.method === "transfer"
                        ? "Transferencia"
                        : "Otro"}
                    </p>
                    <p className="text-xs text-[#666]">
                      {new Date(p.created_at).toLocaleString("es-MX", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {p.reference && ` · ${p.reference}`}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-green-400 tabular-nums shrink-0">
                    +{formatMXN(p.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {credit.notes && (
          <section>
            <h2 className="text-sm font-medium text-[#8A8A8A] uppercase tracking-wider mb-3">
              Notas
            </h2>
            <div className="p-4 rounded-xl bg-[#141414] border border-[#262626] text-sm text-white whitespace-pre-wrap">
              {credit.notes}
            </div>
          </section>
        )}
      </div>

      {paymentOpen && (
        <CreditPaymentModal
          open={paymentOpen}
          onClose={() => setPaymentOpen(false)}
          creditId={credit.id}
          folio={credit.folio}
          balance={credit.balance}
        />
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: Credit["status"] }) {
  const config: Record<
    Credit["status"],
    { label: string; icon: typeof Clock; className: string }
  > = {
    active: {
      label: "Activo",
      icon: Clock,
      className: "bg-[#C8A96A]/10 text-[#C8A96A]",
    },
    paid: {
      label: "Liquidado",
      icon: CheckCircle2,
      className: "bg-green-500/10 text-green-400",
    },
    cancelled: {
      label: "Cancelado",
      icon: XCircle,
      className: "bg-[#1F1F1F] text-[#666]",
    },
  };
  const { label, icon: Icon, className } = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider ${className}`}
    >
      <Icon className="w-3 h-3" />
      {label}
    </span>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: "gold" | "green";
}) {
  const colorClass =
    accent === "gold"
      ? "text-[#C8A96A]"
      : accent === "green"
      ? "text-green-400"
      : "text-white";
  return (
    <div className="p-3 sm:p-4 rounded-lg bg-[#141414] border border-[#262626]">
      <p className="text-[10px] text-[#666] uppercase tracking-wider mb-1">
        {label}
      </p>
      <p className={`text-lg sm:text-xl font-bold tabular-nums ${colorClass}`}>
        {value}
      </p>
    </div>
  );
}
