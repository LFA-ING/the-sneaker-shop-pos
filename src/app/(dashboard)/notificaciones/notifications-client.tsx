"use client";

import { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import {
  Bell,
  MessageCircle,
  Phone,
  ArrowRight,
  PackageCheck,
  CreditCard,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Search,
  Banknote,
} from "lucide-react";
import { toast } from "sonner";
import { formatMXN } from "@/lib/money";
import { buildWhatsAppUrl, buildTelUrl, formatPhoneDisplay } from "@/lib/phone";
import { LayawayPaymentModal } from "../apartados/layaway-payment-modal";
import { CreditPaymentModal } from "../creditos/credit-payment-modal";

type Cobro = {
  tipo: "layaway" | "credit";
  referencia_id: string;
  folio: string;
  customer_name: string;
  customer_phone: string | null;
  saldo: number;
  fecha_limite: string;
  estado_cobro: "vencido" | "hoy" | "proximo";
};

type Props = {
  cobros: Cobro[];
};

export function NotificationsClient({ cobros }: Props) {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "vencido" | "hoy">("all");
  const [paymentTarget, setPaymentTarget] = useState<Cobro | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cobros.filter((c) => {
      if (tab === "vencido" && c.estado_cobro !== "vencido") return false;
      if (tab === "hoy" && c.estado_cobro !== "hoy") return false;
      if (q) {
        return (
          c.folio.toLowerCase().includes(q) ||
          c.customer_name.toLowerCase().includes(q) ||
          (c.customer_phone ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cobros, tab, search]);

  const counts = {
    all: cobros.length,
    vencido: cobros.filter((c) => c.estado_cobro === "vencido").length,
    hoy: cobros.filter((c) => c.estado_cobro === "hoy").length,
    totalAmount: cobros.reduce((s, c) => s + c.saldo, 0),
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-[#C8A96A]/10 flex items-center justify-center">
              <Bell className="w-5 h-5 text-[#C8A96A]" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Cobros del día
              </h1>
              <p className="text-sm text-[#8A8A8A] mt-0.5">
                {counts.all} cobro(s) pendiente(s) · {formatMXN(counts.totalAmount)}
              </p>
            </div>
          </div>
        </div>

        {/* Resumen */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
          <div className="p-4 rounded-xl bg-[#141414] border border-[#262626]">
            <p className="text-[10px] text-[#666] uppercase tracking-wider mb-1">
              Vencidos
            </p>
            <p className="text-2xl font-bold text-red-400 tabular-nums">
              {counts.vencido}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#141414] border border-[#262626]">
            <p className="text-[10px] text-[#666] uppercase tracking-wider mb-1">
              Vencen hoy
            </p>
            <p className="text-2xl font-bold text-[#C8A96A] tabular-nums">
              {counts.hoy}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#C8A96A]/10 border border-[#C8A96A]/20">
            <p className="text-[10px] text-[#C8A96A] uppercase tracking-wider mb-1">
              Total por cobrar
            </p>
            <p className="text-2xl font-bold text-[#C8A96A] tabular-nums">
              {formatMXN(counts.totalAmount)}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
          {(
            [
              { id: "all", label: "Todos", count: counts.all },
              { id: "vencido", label: "Vencidos", count: counts.vencido },
              { id: "hoy", label: "Hoy", count: counts.hoy },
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

        {/* Búsqueda */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente, folio o teléfono..."
            className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#262626] bg-[#141414] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
          />
        </div>

        {/* Lista */}
        {filtered.length === 0 ? (
          <div className="bg-[#141414] rounded-xl border border-[#262626] p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-green-500/10 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-green-400" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-1">
              Sin cobros pendientes
            </h3>
            <p className="text-sm text-[#8A8A8A] max-w-sm mx-auto">
              Todos los apartados y créditos están al día.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((c) => {
              const waUrl = buildWhatsAppUrl(
                c.customer_phone,
                `Hola ${c.customer_name.split(" ")[0]}, te contactamos de THE SNEAKER SHOP para recordarte que tienes un saldo pendiente de ${formatMXN(c.saldo)} correspondiente a tu ${c.tipo === "layaway" ? "apartado" : "crédito"} ${c.folio}. Si tienes alguna duda, estamos a tus órdenes.`
              );
              const telUrl = buildTelUrl(c.customer_phone);
              const detailUrl =
                c.tipo === "layaway"
                  ? `/apartados/${c.referencia_id}`
                  : `/creditos/${c.referencia_id}`;

              return (
                <div
                  key={`${c.tipo}-${c.referencia_id}`}
                  className={`p-4 rounded-xl bg-[#141414] border transition-all duration-200 hover:scale-[1.01] hover:shadow-lg hover:shadow-[#C8A96A]/10 ${
                    c.estado_cobro === "vencido"
                      ? "border-red-500/30 hover:border-red-500/50"
                      : "border-[#C8A96A]/30 hover:border-[#C8A96A]/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <code className="text-sm text-[#C8A96A] font-mono font-medium">
                          {c.folio}
                        </code>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium uppercase tracking-wider ${
                            c.tipo === "layaway"
                              ? "bg-blue-500/10 text-blue-400"
                              : "bg-purple-500/10 text-purple-400"
                          }`}
                        >
                          {c.tipo === "layaway" ? (
                            <PackageCheck className="w-3 h-3" />
                          ) : (
                            <CreditCard className="w-3 h-3" />
                          )}
                          {c.tipo === "layaway" ? "Apartado" : "Crédito"}
                        </span>
                        {c.estado_cobro === "vencido" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium uppercase tracking-wider bg-red-500/10 text-red-400 animate-pulse">
                            <AlertTriangle className="w-3 h-3" />
                            Vencido
                          </span>
                        )}
                        {c.estado_cobro === "hoy" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium uppercase tracking-wider bg-[#C8A96A]/10 text-[#C8A96A]">
                            <Clock className="w-3 h-3" />
                            Vence hoy
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-white truncate">
                        {c.customer_name}
                      </p>
                      {c.customer_phone && (
                        <p className="text-xs text-[#8A8A8A] tabular-nums">
                          {formatPhoneDisplay(c.customer_phone)}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-bold text-[#C8A96A] tabular-nums">
                        {formatMXN(c.saldo)}
                      </p>
                      <p className="text-[10px] text-[#666] uppercase tracking-wider">
                        Saldo
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setPaymentTarget(c)}
                      className="flex-1 sm:flex-none h-9 px-4 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Banknote className="w-3.5 h-3.5" />
                      Registrar abono
                    </button>
                    <Link
                      href={detailUrl}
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

      {paymentTarget && paymentTarget.tipo === "layaway" && (
        <LayawayPaymentModal
          open={true}
          onClose={() => setPaymentTarget(null)}
          layawayId={paymentTarget.referencia_id}
          folio={paymentTarget.folio}
          balance={paymentTarget.saldo}
        />
      )}

      {paymentTarget && paymentTarget.tipo === "credit" && (
        <CreditPaymentModal
          open={true}
          onClose={() => setPaymentTarget(null)}
          creditId={paymentTarget.referencia_id}
          folio={paymentTarget.folio}
          balance={paymentTarget.saldo}
        />
      )}
    </div>
  );
}
