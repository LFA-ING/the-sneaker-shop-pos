"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  PackageCheck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Banknote,
  ArrowRight,
  Phone,
  MessageCircle,
} from "lucide-react";
import { LayawayCreateModal } from "./layaway-create-modal";
import { LayawayPaymentModal } from "./layaway-payment-modal";
import { formatMXN } from "@/lib/money";
import { buildWhatsAppUrl, buildTelUrl, formatPhoneDisplay } from "@/lib/phone";

type Layaway = {
  id: string;
  folio: string;
  customer_name: string;
  customer_phone: string | null;
  total: number;
  deposit: number;
  paid: number;
  balance: number;
  due_date: string | null;
  status: "active" | "paid" | "delivered" | "cancelled";
  created_at: string;
  item_count: number;
  is_overdue: boolean;
};

type Product = {
  id: string;
  name: string;
  variants: {
    id: string;
    sku: string;
    attributes: Record<string, unknown>;
    price: number;
    available_stock: number;
  }[];
};

type Customer = {
  id: string;
  full_name: string;
  phone: string | null;
};

type Props = {
  layaways: Layaway[];
  products: Product[];
  customers: Customer[];
  defaultDurationDays: number;
};

type Tab = "active" | "overdue" | "paid" | "delivered" | "cancelled";

export function LayawaysClient({
  layaways,
  products,
  customers,
  defaultDurationDays,
}: Props) {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<Tab>("active");
  const [createOpen, setCreateOpen] = useState(false);
  const [paymentLayaway, setPaymentLayaway] = useState<Layaway | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return layaways.filter((l) => {
      if (tab === "active" && !(l.status === "active" || l.status === "paid")) return false;
      if (tab === "overdue" && !(l.status === "active" && l.is_overdue)) return false;
      if (tab === "paid" && l.status !== "paid") return false;
      if (tab === "delivered" && l.status !== "delivered") return false;
      if (tab === "cancelled" && l.status !== "cancelled") return false;

      if (q) {
        return (
          l.folio.toLowerCase().includes(q) ||
          l.customer_name.toLowerCase().includes(q) ||
          (l.customer_phone ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [layaways, tab, search]);

  const counts = {
    active: layaways.filter((l) => l.status === "active" || l.status === "paid").length,
    overdue: layaways.filter((l) => l.status === "active" && l.is_overdue).length,
    paid: layaways.filter((l) => l.status === "paid").length,
    delivered: layaways.filter((l) => l.status === "delivered").length,
    cancelled: layaways.filter((l) => l.status === "cancelled").length,
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Apartados
            </h1>
            <p className="text-sm text-[#8A8A8A] mt-1">
              {counts.active} activos · {counts.overdue} vencidos
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Nuevo apartado
          </button>
        </div>

        <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
          {(
            [
              { id: "active", label: "Activos", count: counts.active },
              { id: "overdue", label: "Vencidos", count: counts.overdue },
              { id: "paid", label: "Liquidados", count: counts.paid },
              { id: "delivered", label: "Entregados", count: counts.delivered },
              { id: "cancelled", label: "Cancelados", count: counts.cancelled },
            ] as const
          ).map(({ id, label, count }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`shrink-0 px-4 h-10 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                tab === id
                  ? "bg-[#C8A96A] text-black"
                  : "bg-[#1F1F1F] text-[#8A8A8A] hover:text-white"
              }`}
            >
              {label}
              {count > 0 && (
                <span
                  className={`text-[10px] px-1.5 h-5 rounded-full flex items-center justify-center min-w-[20px] ${
                    tab === id
                      ? "bg-black/20 text-black"
                      : "bg-[#C8A96A]/20 text-[#C8A96A]"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por folio, cliente o teléfono..."
            className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#262626] bg-[#141414] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState onCreate={() => setCreateOpen(true)} />
        ) : (
          <div className="space-y-2">
            {filtered.map((l) => {
              const waUrl = buildWhatsAppUrl(
                l.customer_phone,
                `Hola ${l.customer_name.split(" ")[0]}, te contactamos de THE SNEAKER SHOP. Tienes un saldo pendiente de ${formatMXN(l.balance)} correspondiente a tu apartado ${l.folio}.`
              );
              const telUrl = buildTelUrl(l.customer_phone);
              return (
                <div
                  key={l.id}
                  className="p-4 rounded-xl bg-[#141414] border border-[#262626] hover:border-[#C8A96A]/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <code className="text-sm text-[#C8A96A] font-mono font-medium">
                          {l.folio}
                        </code>
                        <StatusBadge status={l.status} isOverdue={l.is_overdue} />
                      </div>
                      <p className="text-sm font-medium text-white mt-1 truncate">
                        {l.customer_name}
                      </p>
                      {l.customer_phone && (
                        <p className="text-xs text-[#8A8A8A] tabular-nums">
                          {formatPhoneDisplay(l.customer_phone)}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-bold text-[#C8A96A] tabular-nums">
                        {formatMXN(l.balance)}
                      </p>
                      <p className="text-[10px] text-[#666] uppercase tracking-wider">
                        Saldo
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mb-3 text-xs">
                    <div>
                      <p className="text-[#666] text-[10px] uppercase tracking-wider">
                        Total
                      </p>
                      <p className="text-white tabular-nums">
                        {formatMXN(l.total)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#666] text-[10px] uppercase tracking-wider">
                        Pagado
                      </p>
                      <p className="text-white tabular-nums">
                        {formatMXN(l.paid)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#666] text-[10px] uppercase tracking-wider">
                        Vence
                      </p>
                      <p
                        className={`tabular-nums ${
                          l.is_overdue ? "text-red-400" : "text-white"
                        }`}
                      >
                        {l.due_date
                          ? new Date(l.due_date + "T12:00:00").toLocaleDateString(
                              "es-MX",
                              { day: "2-digit", month: "short" }
                            )
                          : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {l.status === "active" && l.balance > 0 && (
                      <button
                        type="button"
                        onClick={() => setPaymentLayaway(l)}
                        className="flex-1 sm:flex-none h-9 px-4 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        Registrar abono
                      </button>
                    )}
                    <Link
                      href={`/apartados/${l.id}`}
                      className="flex-1 sm:flex-none h-9 px-4 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
                    >
                      Ver detalle
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    {telUrl && (
                      <a
                        href={telUrl}
                        className="w-9 h-9 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-green-400 hover:border-green-500/30 hover:bg-green-500/10 transition-colors flex items-center justify-center"
                        aria-label="Llamar"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-9 h-9 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-[#25D366] hover:border-[#25D366]/30 hover:bg-[#25D366]/10 transition-colors flex items-center justify-center"
                        aria-label="WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <LayawayCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        products={products}
        customers={customers}
        defaultDurationDays={defaultDurationDays}
      />

      {paymentLayaway && (
        <LayawayPaymentModal
          open={!!paymentLayaway}
          onClose={() => setPaymentLayaway(null)}
          layawayId={paymentLayaway.id}
          folio={paymentLayaway.folio}
          balance={paymentLayaway.balance}
        />
      )}
    </div>
  );
}

function StatusBadge({
  status,
  isOverdue,
}: {
  status: Layaway["status"];
  isOverdue: boolean;
}) {
  if (status === "active" && isOverdue) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider bg-red-500/10 text-red-400">
        <AlertTriangle className="w-3 h-3" />
        Vencido
      </span>
    );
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

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="bg-[#141414] rounded-xl border border-[#262626] p-12 text-center">
      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[#C8A96A]/10 flex items-center justify-center">
        <PackageCheck className="w-8 h-8 text-[#C8A96A]" />
      </div>
      <h3 className="text-lg font-semibold text-white mb-1">
        Sin apartados
      </h3>
      <p className="text-sm text-[#8A8A8A] mb-6 max-w-sm mx-auto">
        Crea el primer apartado para reservar productos con anticipo.
      </p>
      <button
        type="button"
        onClick={onCreate}
        className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors"
      >
        <Plus className="w-4 h-4" />
        Crear apartado
      </button>
    </div>
  );
}
