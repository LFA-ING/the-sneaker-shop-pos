"use client";

import { useState, useEffect, useTransition } from "react";
import { Loader2, X, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { closeCashSession } from "./actions";
import { formatMXN } from "@/lib/money";

type Session = {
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
};

export function CloseSessionModal({
  open,
  onClose,
  session,
}: {
  open: boolean;
  onClose: () => void;
  session: Session;
}) {
  const [actualCash, setActualCash] = useState(0);
  const [notes, setNotes] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (open) {
      setActualCash(session.expected_cash);
      setNotes("");
    }
  }, [open, session.expected_cash]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, isPending]);

  if (!open) return null;

  const difference = actualCash - session.expected_cash;
  const hasDifference = Math.abs(difference) > 0.01;

  function handleSubmit() {
    if (actualCash < 0) {
      toast.error("El efectivo contado debe ser ≥ 0");
      return;
    }
    startTransition(async () => {
      const res = await closeCashSession(session.id, actualCash, notes);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Caja cerrada correctamente");
      onClose();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={() => !isPending && onClose()}
    >
      <div
        className="w-full sm:max-w-lg bg-[#141414] rounded-t-2xl sm:rounded-2xl border border-[#262626] shadow-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626] shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-white">Cerrar caja</h2>
            <p className="text-xs text-[#8A8A8A]">
              Revisa los totales antes de confirmar
            </p>
          </div>
          <button
            type="button"
            onClick={() => !isPending && onClose()}
            disabled={isPending}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#666] hover:text-white hover:bg-[#1F1F1F] transition-colors disabled:opacity-40"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Resumen de la jornada */}
          <div className="p-4 rounded-lg bg-[#0A0A0A] border border-[#262626] space-y-2 text-sm">
            <p className="text-xs text-[#8A8A8A] uppercase tracking-wider font-medium mb-3">
              Resumen de la jornada
            </p>

            <Row label="Fondo inicial" value={formatMXN(session.initial_cash)} />

            <div className="pt-2 mt-2 border-t border-[#262626]">
              <p className="text-xs text-[#8A8A8A] mb-2">Ventas por método</p>
              <Row
                label="Efectivo"
                value={formatMXN(session.sales_cash)}
                small
              />
              <Row
                label="Tarjeta"
                value={formatMXN(session.sales_card)}
                small
              />
              <Row
                label="Transferencia"
                value={formatMXN(session.sales_transfer)}
                small
              />
              {session.sales_other > 0 && (
                <Row
                  label="Otro"
                  value={formatMXN(session.sales_other)}
                  small
                />
              )}
              <Row
                label="Total ventas"
                value={formatMXN(session.total_sales)}
                bold
              />
            </div>

            {session.layaway_payments_cash > 0 && (
              <div className="pt-2 mt-2 border-t border-[#262626]">
                <p className="text-xs text-[#8A8A8A] mb-2">
                  Abonos de apartados (efectivo)
                </p>
                <Row
                  label="Total"
                  value={formatMXN(session.layaway_payments_cash)}
                  bold
                />
              </div>
            )}

            {session.credit_payments_cash > 0 && (
              <div className="pt-2 mt-2 border-t border-[#262626]">
                <p className="text-xs text-[#8A8A8A] mb-2">
                  Abonos de créditos (efectivo)
                </p>
                <Row
                  label="Total"
                  value={formatMXN(session.credit_payments_cash)}
                  bold
                />
              </div>
            )}

            <div className="pt-3 mt-3 border-t-2 border-[#C8A96A]/30">
              <p className="text-xs text-[#C8A96A] uppercase tracking-wider font-medium mb-1">
                Efectivo esperado en caja
              </p>
              <p className="text-2xl font-bold text-[#C8A96A] tabular-nums">
                {formatMXN(session.expected_cash)}
              </p>
            </div>
          </div>

          {/* Efectivo contado */}
          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Efectivo contado *
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={actualCash || ""}
              onChange={(e) => setActualCash(Number(e.target.value) || 0)}
              placeholder="0.00"
              autoFocus
              className="w-full h-12 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white text-lg tabular-nums placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
            />
            <p className="text-[10px] text-[#666] mt-1.5">
              Cuenta el efectivo físico en caja e ingrésalo aquí.
            </p>
          </div>

          {/* Diferencia */}
          {hasDifference && (
            <div
              className={`p-4 rounded-lg border ${
                difference > 0
                  ? "bg-green-500/10 border-green-500/30"
                  : "bg-red-500/10 border-red-500/30"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                {difference > 0 ? (
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                )}
                <p
                  className={`text-xs font-medium uppercase tracking-wider ${
                    difference > 0 ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {difference > 0 ? "Sobrante" : "Faltante"}
                </p>
              </div>
              <p
                className={`text-2xl font-bold tabular-nums ${
                  difference > 0 ? "text-green-400" : "text-red-400"
                }`}
              >
                {difference > 0 ? "+" : ""}
                {formatMXN(Math.abs(difference))}
              </p>
            </div>
          )}

          {!hasDifference && actualCash > 0 && (
            <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/30 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
              <p className="text-xs text-green-400">Caja cuadrada sin diferencia</p>
            </div>
          )}

          {/* Notas */}
          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Observaciones <span className="text-[#444] normal-case">(opcional)</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notas del cierre"
              className="w-full px-4 py-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] resize-none text-sm"
            />
          </div>
        </div>

        <div className="p-4 border-t border-[#262626] flex gap-3 shrink-0">
          <button
            type="button"
            onClick={() => !isPending && onClose()}
            disabled={isPending}
            className="flex-1 h-11 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-sm font-medium transition-colors disabled:opacity-40"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending}
            className="flex-1 h-11 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-60 text-black font-medium text-sm transition-colors flex items-center justify-center gap-2"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Cerrando...
              </>
            ) : (
              <>Cerrar caja</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  small,
  bold,
}: {
  label: string;
  value: string;
  small?: boolean;
  bold?: boolean;
}) {
  return (
    <div
      className={`flex justify-between ${
        small ? "text-xs text-[#8A8A8A]" : bold ? "text-white font-medium" : ""
      }`}
    >
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
