"use client";

import { useState } from "react";
import {
  Wallet,
  ArrowDownRight,
  ArrowUpRight,
  ArrowRight,
  Clock,
  CreditCard,
  Banknote,
  PackageCheck,
  History,
} from "lucide-react";
import { OpenSessionModal } from "./open-session-modal";
import { CloseSessionModal } from "./close-session-modal";
import { formatMXN } from "@/lib/money";

type OpenSession = {
  id: string;
  opened_at: string;
  initial_cash: number;
  expected_cash: number;
  sales_cash: number;
  sales_card: number;
  sales_transfer: number;
  sales_other: number;
  layaway_payments_cash: number;
  credit_payments_cash: number;
  total_sales: number;
  sales_count: number;
  layaway_payments_count: number;
  credit_payments_count: number;
};

type ClosedSession = {
  id: string;
  opened_at: string;
  closed_at: string;
  initial_cash: number;
  expected_cash: number;
  actual_cash: number;
  difference: number;
  notes: string | null;
};

type Props = {
  openSession: OpenSession | null;
  closedSessions: ClosedSession[];
};

export function CajaClient({ openSession, closedSessions }: Props) {
  const [openModal, setOpenModal] = useState(false);
  const [closeModal, setCloseModal] = useState(false);

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Caja</h1>
          <p className="text-sm text-[#8A8A8A] mt-1">
            Control de jornadas y cortes de efectivo
          </p>
        </div>

        {openSession ? (
          <>
            <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-[#141414] to-[#0F0F0F] border border-[#C8A96A]/30 mb-6">
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#C8A96A]/20 flex items-center justify-center">
                    <Wallet className="w-6 h-6 text-[#C8A96A]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                      <p className="text-xs text-green-400 uppercase tracking-wider font-medium">
                        Sesión abierta
                      </p>
                    </div>
                    <p className="text-sm text-white mt-1">
                      Desde{" "}
                      {new Date(openSession.opened_at).toLocaleString("es-MX", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCloseModal(true)}
                  className="h-11 px-5 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors shrink-0"
                >
                  Cerrar caja
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <MetricCard
                  label="Fondo inicial"
                  value={formatMXN(openSession.initial_cash)}
                />
                <MetricCard
                  label="Ventas del día"
                  value={formatMXN(openSession.total_sales)}
                  accent="gold"
                  hint={`${openSession.sales_count} venta(s)`}
                />
                <MetricCard
                  label="Abonos recibidos"
                  value={formatMXN(
                    openSession.layaway_payments_cash +
                      openSession.credit_payments_cash
                  )}
                  hint={`${openSession.layaway_payments_count + openSession.credit_payments_count} abono(s)`}
                />
                <MetricCard
                  label="Efectivo esperado"
                  value={formatMXN(openSession.expected_cash)}
                  accent="gold"
                />
              </div>

              <div className="mt-5 pt-5 border-t border-[#1F1F1F]">
                <p className="text-xs text-[#8A8A8A] uppercase tracking-wider font-medium mb-3">
                  Desglose por método de pago
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <MethodRow
                    icon={Banknote}
                    label="Efectivo"
                    value={
                      openSession.sales_cash +
                      openSession.layaway_payments_cash +
                      openSession.credit_payments_cash
                    }
                  />
                  <MethodRow
                    icon={CreditCard}
                    label="Tarjeta"
                    value={openSession.sales_card}
                  />
                  <MethodRow
                    icon={ArrowRight}
                    label="Transferencia"
                    value={openSession.sales_transfer}
                  />
                  <MethodRow
                    icon={PackageCheck}
                    label="Otro"
                    value={openSession.sales_other}
                  />
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="p-8 sm:p-12 rounded-2xl bg-[#141414] border border-[#262626] text-center mb-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[#C8A96A]/10 flex items-center justify-center">
              <Wallet className="w-8 h-8 text-[#C8A96A]" />
            </div>
            <h2 className="text-lg font-semibold text-white mb-2">
              No hay sesión de caja abierta
            </h2>
            <p className="text-sm text-[#8A8A8A] mb-6 max-w-md mx-auto">
              Abre una jornada para empezar a registrar ventas en efectivo,
              abonos y cortes de caja.
            </p>
            <button
              type="button"
              onClick={() => setOpenModal(true)}
              className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors"
            >
              <Wallet className="w-4 h-4" />
              Abrir caja
            </button>
          </div>
        )}

        <div>
          <h2 className="text-sm font-medium text-[#8A8A8A] uppercase tracking-wider mb-3 flex items-center gap-2">
            <History className="w-4 h-4" />
            Historial de sesiones cerradas
          </h2>
          {closedSessions.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-[#262626] text-center text-sm text-[#666]">
              Sin sesiones cerradas
            </div>
          ) : (
            <div className="space-y-2">
              {closedSessions.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-xl bg-[#141414] border border-[#262626]"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#1F1F1F] flex items-center justify-center">
                        <Clock className="w-4 h-4 text-[#666]" />
                      </div>
                      <div>
                        <p className="text-sm text-white font-medium">
                          {new Date(s.opened_at).toLocaleDateString("es-MX", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                        <p className="text-xs text-[#666]">
                          {new Date(s.opened_at).toLocaleTimeString("es-MX", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          →{" "}
                          {new Date(s.closed_at).toLocaleTimeString("es-MX", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                    <DifferenceBadge difference={s.difference} />
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <p className="text-[#666] text-[10px] uppercase tracking-wider">
                        Esperado
                      </p>
                      <p className="text-white tabular-nums">
                        {formatMXN(s.expected_cash)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#666] text-[10px] uppercase tracking-wider">
                        Contado
                      </p>
                      <p className="text-white tabular-nums">
                        {formatMXN(s.actual_cash)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#666] text-[10px] uppercase tracking-wider">
                        Diferencia
                      </p>
                      <p
                        className={`tabular-nums ${
                          Math.abs(s.difference) < 0.01
                            ? "text-green-400"
                            : s.difference > 0
                            ? "text-green-400"
                            : "text-red-400"
                        }`}
                      >
                        {s.difference > 0 ? "+" : ""}
                        {formatMXN(s.difference)}
                      </p>
                    </div>
                  </div>

                  {s.notes && (
                    <p className="mt-3 pt-3 border-t border-[#1F1F1F] text-xs text-[#8A8A8A] italic">
                      {s.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <OpenSessionModal open={openModal} onClose={() => setOpenModal(false)} />

      {openSession && (
        <CloseSessionModal
          open={closeModal}
          onClose={() => setCloseModal(false)}
          session={{
            id: openSession.id,
            opened_at: openSession.opened_at,
            initial_cash: openSession.initial_cash,
            expected_cash: openSession.expected_cash,
            sales_cash: openSession.sales_cash,
            sales_card: openSession.sales_card,
            sales_transfer: openSession.sales_transfer,
            sales_other: openSession.sales_other,
            layaway_payments_cash: openSession.layaway_payments_cash,
            credit_payments_cash: openSession.credit_payments_cash,
            total_sales: openSession.total_sales,
          }}
        />
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: "gold";
}) {
  return (
    <div
      className={`p-4 rounded-lg ${
        accent === "gold"
          ? "bg-[#C8A96A]/10 border border-[#C8A96A]/20"
          : "bg-[#0A0A0A] border border-[#262626]"
      }`}
    >
      <p className="text-[10px] text-[#8A8A8A] uppercase tracking-wider mb-1">
        {label}
      </p>
      <p
        className={`text-lg sm:text-xl font-bold tabular-nums ${
          accent === "gold" ? "text-[#C8A96A]" : "text-white"
        }`}
      >
        {value}
      </p>
      {hint && <p className="text-[10px] text-[#666] mt-1">{hint}</p>}
    </div>
  );
}

function MethodRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Banknote;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0A0A0A] border border-[#262626]">
      <div className="w-8 h-8 rounded-lg bg-[#1F1F1F] flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-[#8A8A8A]" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] text-[#666] uppercase tracking-wider">
          {label}
        </p>
        <p className="text-sm text-white font-medium tabular-nums truncate">
          {formatMXN(value)}
        </p>
      </div>
    </div>
  );
}

function DifferenceBadge({ difference }: { difference: number }) {
  if (Math.abs(difference) < 0.01) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider bg-green-500/10 text-green-400 shrink-0">
        Cuadrada
      </span>
    );
  }
  if (difference > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider bg-green-500/10 text-green-400 shrink-0">
        <ArrowUpRight className="w-3 h-3" />
        +{formatMXN(difference)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider bg-red-500/10 text-red-400 shrink-0">
      <ArrowDownRight className="w-3 h-3" />
      {formatMXN(difference)}
    </span>
  );
}
