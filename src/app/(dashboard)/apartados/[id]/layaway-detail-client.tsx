"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  Phone,
  MessageCircle,
  ArrowLeftRight,
  XCircle,
  Clock,
  CheckCircle2,
  PackageCheck,
  X,
  Loader2,
  History,
} from "lucide-react";
import { toast } from "sonner";
import { cancelLayaway } from "../actions";
import { LayawayPaymentModal } from "../layaway-payment-modal";
import { LayawayExchangeModal } from "../layaway-exchange-modal";
import { formatMXN } from "@/lib/money";
import { buildWhatsAppUrl, buildTelUrl, formatPhoneDisplay } from "@/lib/phone";
import { ShareAccountButton, type AccountData } from "@/components/share/share-account-button";
import type { PosProduct } from "../../pos/types";

type Layaway = {
  id: string;
  folio: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string | null;
  subtotal: number;
  discount: number;
  total: number;
  deposit: number;
  paid: number;
  balance: number;
  due_date: string | null;
  status: "active" | "paid" | "delivered" | "cancelled";
  notes: string | null;
  created_at: string;
  cancelled_at: string | null;
  cancellation_reason: string | null;
};

type LayawayItem = {
  id: string;
  variant_id: string | null;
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

type Exchange = {
  id: string;
  old_product_name: string;
  new_product_name: string;
  old_sku: string;
  new_sku: string;
  quantity: number;
  old_unit_price: number;
  new_unit_price: number;
  previous_balance: number;
  new_balance: number;
  reason: string;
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

type Props = {
  layaway: Layaway;
  items: LayawayItem[];
  payments: Payment[];
  products: PosProduct[];
  exchanges: Exchange[];
  businessSettings: BusinessSettings;
};

export function LayawayDetailClient({
  layaway,
  items,
  payments,
  products,
  exchanges,
  businessSettings,
}: Props) {
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isPending, startTransition] = useTransition();

  const isActive = layaway.status === "active";
  const isPaidOrActive = layaway.status === "active" || layaway.status === "paid";
  const waUrl = buildWhatsAppUrl(
    layaway.customer_phone,
    `Hola ${layaway.customer_name.split(" ")[0]}, te contactamos de THE SNEAKER SHOP. Tienes un saldo pendiente de ${formatMXN(layaway.balance)} correspondiente a tu apartado ${layaway.folio}.`
  );
  const telUrl = buildTelUrl(layaway.customer_phone);

  function handleCancel() {
    if (cancelReason.trim().length < 8) {
      toast.error("Motivo requerido (mínimo 8 caracteres)");
      return;
    }
    startTransition(async () => {
      const res = await cancelLayaway(layaway.id, cancelReason);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Apartado cancelado");
      setCancelOpen(false);
      setCancelReason("");
    });
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto">
        <Link
          href="/apartados"
          className="inline-flex items-center gap-2 text-sm text-[#8A8A8A] hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a apartados
        </Link>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap mb-1">
              <code className="text-lg text-[#C8A96A] font-mono font-bold">
                {layaway.folio}
              </code>
              <StatusBadge status={layaway.status} dueDate={layaway.due_date} />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">
              {layaway.customer_name}
            </h1>
            {layaway.customer_phone && (
              <p className="text-sm text-[#8A8A8A] tabular-nums">
                {formatPhoneDisplay(layaway.customer_phone)}
              </p>
            )}
          </div>
          <div className="text-left sm:text-right">
            <p className="text-3xl font-bold text-[#C8A96A] tabular-nums">
              {formatMXN(layaway.balance)}
            </p>
            <p className="text-xs text-[#666] uppercase tracking-wider">
              Saldo pendiente
            </p>
          </div>
        </div>

        {/* Acciones rápidas */}
        <div className="flex flex-wrap gap-2 mb-6">
          {isActive && layaway.balance > 0 && (
            <button
              type="button"
              onClick={() => setPaymentOpen(true)}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors"
            >
              <Banknote className="w-4 h-4" />
              Registrar abono
            </button>
          )}
          <ShareAccountButton
            account={
              {
                type: "layaway",
                folio: layaway.folio,
                customer_name: layaway.customer_name,
                customer_phone: layaway.customer_phone,
                created_at: layaway.created_at,
                due_date: layaway.due_date,
                status: layaway.status,
                subtotal: layaway.subtotal,
                discount: layaway.discount,
                total: layaway.total,
                deposit: layaway.deposit,
                paid: layaway.paid,
                balance: layaway.balance,
                items: items.map((it) => ({
                  product_name: it.product_name,
                  variant_description: it.variant_description,
                  sku: it.sku,
                  quantity: it.quantity,
                  unit_price: it.unit_price,
                  line_total: it.line_total,
                })),
                payments: payments.map((p) => ({
                  amount: p.amount,
                  method: p.method,
                  created_at: p.created_at,
                  reference: p.reference,
                })),
              } satisfies AccountData
            }
            settings={businessSettings}
          />
          {isPaidOrActive && (
            <button
              type="button"
              onClick={() => setExchangeOpen(true)}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-[#262626] text-white hover:bg-[#1F1F1F] text-sm font-medium transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4" />
              Cambiar producto
            </button>
          )}
          {isActive && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-[#262626] text-red-400 hover:bg-red-500/10 hover:border-red-500/30 text-sm font-medium transition-colors"
            >
              <XCircle className="w-4 h-4" />
              Cancelar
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

        {/* Resumen financiero */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <Stat label="Total" value={formatMXN(layaway.total)} />
          <Stat
            label="Anticipo"
            value={formatMXN(layaway.deposit)}
            accent="green"
          />
          <Stat label="Abonado" value={formatMXN(layaway.paid - layaway.deposit)} />
          <Stat
            label="Saldo"
            value={formatMXN(layaway.balance)}
            accent="gold"
          />
        </div>

        {/* Info adicional */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 text-sm">
          <div className="p-3 rounded-lg bg-[#141414] border border-[#262626]">
            <p className="text-[10px] text-[#666] uppercase tracking-wider mb-1">
              Fecha límite
            </p>
            <p className="text-white">
              {layaway.due_date
                ? new Date(layaway.due_date + "T12:00:00").toLocaleDateString(
                    "es-MX",
                    { day: "2-digit", month: "long", year: "numeric" }
                  )
                : "—"}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#141414] border border-[#262626]">
            <p className="text-[10px] text-[#666] uppercase tracking-wider mb-1">
              Creado
            </p>
            <p className="text-white">
              {new Date(layaway.created_at).toLocaleString("es-MX", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        </div>

        {/* Items */}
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
                  <p className="text-xs text-[#666] font-mono mt-0.5">
                    {it.sku}
                  </p>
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

        {/* Historial de pagos */}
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

        {/* Historial de cambios */}
        {exchanges.length > 0 && (
          <section className="mb-6">
            <h2 className="text-sm font-medium text-[#8A8A8A] uppercase tracking-wider mb-3 flex items-center gap-2">
              <History className="w-4 h-4" />
              Cambios de producto ({exchanges.length})
            </h2>
            <div className="bg-[#141414] rounded-xl border border-[#262626] divide-y divide-[#1F1F1F]">
              {exchanges.map((ex) => (
                <div key={ex.id} className="p-4">
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <p className="text-xs text-[#666]">
                      {new Date(ex.created_at).toLocaleString("es-MX", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    <p className="text-xs text-[#C8A96A] tabular-nums">
                      Saldo: {formatMXN(ex.previous_balance)} →{" "}
                      {formatMXN(ex.new_balance)}
                    </p>
                  </div>
                  <p className="text-sm text-white">
                    <span className="line-through text-[#666]">
                      {ex.old_product_name} ({ex.old_sku})
                    </span>
                    {" → "}
                    <span className="text-[#C8A96A]">
                      {ex.new_product_name} ({ex.new_sku})
                    </span>
                  </p>
                  <p className="text-xs text-[#8A8A8A] mt-1">
                    Cantidad: {ex.quantity} · {ex.reason}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {layaway.notes && (
          <section className="mb-6">
            <h2 className="text-sm font-medium text-[#8A8A8A] uppercase tracking-wider mb-3">
              Notas
            </h2>
            <div className="p-4 rounded-xl bg-[#141414] border border-[#262626] text-sm text-white whitespace-pre-wrap">
              {layaway.notes}
            </div>
          </section>
        )}

        {layaway.status === "cancelled" && layaway.cancellation_reason && (
          <section className="mb-6">
            <h2 className="text-sm font-medium text-[#8A8A8A] uppercase tracking-wider mb-3">
              Motivo de cancelación
            </h2>
            <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/20 text-sm text-red-400">
              {layaway.cancellation_reason}
            </div>
          </section>
        )}
      </div>

      {paymentOpen && (
        <LayawayPaymentModal
          open={paymentOpen}
          onClose={() => setPaymentOpen(false)}
          layawayId={layaway.id}
          folio={layaway.folio}
          balance={layaway.balance}
        />
      )}

      {exchangeOpen && (
        <LayawayExchangeModal
          open={exchangeOpen}
          onClose={() => setExchangeOpen(false)}
          layawayId={layaway.id}
          items={items.map((i) => ({
            id: i.id,
            variant_id: i.variant_id,
            product_name: i.product_name,
            variant_description: i.variant_description,
            sku: i.sku,
            quantity: i.quantity,
            unit_price: i.unit_price,
          }))}
          products={products}
          paid={layaway.paid}
        />
      )}

      {cancelOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !isPending && setCancelOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#141414] rounded-2xl border border-[#262626] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#262626]">
              <h2 className="text-lg font-semibold text-white">
                Cancelar apartado
              </h2>
              <button
                type="button"
                onClick={() => !isPending && setCancelOpen(false)}
                disabled={isPending}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-[#666] hover:text-white hover:bg-[#1F1F1F] transition-colors disabled:opacity-40"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/20 text-xs text-red-400">
                Al cancelar, los productos se liberan del inventario. Los pagos
                ya registrados no se borran y deben resolverse según las
                políticas del negocio.
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                  Motivo de cancelación *
                </label>
                <textarea
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  autoFocus
                  className="w-full px-4 py-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] resize-none text-sm"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => !isPending && setCancelOpen(false)}
                  disabled={isPending}
                  className="flex-1 h-11 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-sm font-medium transition-colors disabled:opacity-40"
                >
                  Volver
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isPending || cancelReason.trim().length < 8}
                  className="flex-1 h-11 rounded-lg bg-red-500 hover:bg-red-600 disabled:opacity-40 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Cancelando...
                    </>
                  ) : (
                    <>Confirmar cancelación</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({
  status,
  dueDate,
}: {
  status: Layaway["status"];
  dueDate: string | null;
}) {
  if (status === "active" && dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate + "T12:00:00");
    if (due < today) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider bg-red-500/10 text-red-400">
          <Clock className="w-3 h-3" />
          Vencido
        </span>
      );
    }
  }

  const config: Record<
    Layaway["status"],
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
    delivered: {
      label: "Entregado",
      icon: PackageCheck,
      className: "bg-blue-500/10 text-blue-400",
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
