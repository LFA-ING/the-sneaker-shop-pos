"use client";

import { useState, useEffect, useTransition } from "react";
import { Loader2, X, Check, Banknote, CreditCard, ArrowRight, Receipt } from "lucide-react";
import { toast } from "sonner";
import { addLayawayPayment } from "./actions";
import { formatMXN } from "@/lib/money";

type Props = {
  open: boolean;
  onClose: () => void;
  layawayId: string;
  folio: string;
  balance: number;
};

type Method = "cash" | "card" | "transfer" | "other";

export function LayawayPaymentModal({
  open,
  onClose,
  layawayId,
  folio,
  balance,
}: Props) {
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<Method>("cash");
  const [reference, setReference] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (open) {
      setAmount(balance);
      setMethod("cash");
      setReference("");
    }
  }, [open, balance]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, isPending]);

  if (!open) return null;

  function handleSubmit() {
    if (amount <= 0) {
      toast.error("Monto mayor a cero");
      return;
    }
    if (amount > balance) {
      toast.error(`El abono no puede exceder el saldo (${formatMXN(balance)})`);
      return;
    }

    startTransition(async () => {
      const res = await addLayawayPayment(layawayId, amount, method, reference || undefined);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Abono registrado");
      onClose();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={() => !isPending && onClose()}
    >
      <div
        className="w-full sm:max-w-md bg-[#141414] rounded-t-2xl sm:rounded-2xl border border-[#262626] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
          <div>
            <h3 className="text-lg font-semibold text-white">Registrar abono</h3>
            <p className="text-xs text-[#8A8A8A] font-mono">Folio {folio}</p>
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

        <div className="p-5 space-y-4">
          <div className="p-4 rounded-lg bg-[#0A0A0A] border border-[#262626]">
            <p className="text-xs text-[#8A8A8A] uppercase tracking-wider mb-1">
              Saldo pendiente
            </p>
            <p className="text-2xl font-bold text-[#C8A96A] tabular-nums">
              {formatMXN(balance)}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Monto del abono *
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={amount || ""}
              onChange={(e) => setAmount(Number(e.target.value) || 0)}
              autoFocus
              className="w-full h-12 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white text-lg tabular-nums placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
            />
            <div className="flex gap-1.5 mt-2">
              <button
                type="button"
                onClick={() => setAmount(balance)}
                className="px-3 h-9 rounded-md bg-[#C8A96A]/10 text-xs text-[#C8A96A] hover:bg-[#C8A96A]/20 tabular-nums transition-colors font-medium"
              >
                Saldo total ({formatMXN(balance)})
              </button>
              <button
                type="button"
                onClick={() => setAmount(Math.round(balance / 2))}
                className="px-3 h-9 rounded-md bg-[#1F1F1F] text-xs text-[#8A8A8A] hover:text-white hover:bg-[#262626] tabular-nums transition-colors"
              >
                Mitad
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Método de pago
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "cash", label: "Efectivo", icon: Banknote },
                  { id: "card", label: "Tarjeta", icon: CreditCard },
                  { id: "transfer", label: "Transfer.", icon: ArrowRight },
                  { id: "other", label: "Otro", icon: Receipt },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMethod(id)}
                  className={`h-11 rounded-lg border text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                    method === id
                      ? "bg-[#C8A96A] text-black border-[#C8A96A]"
                      : "bg-[#0A0A0A] text-[#8A8A8A] border-[#262626] hover:text-white hover:bg-[#1F1F1F]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {method !== "cash" && (
            <div>
              <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                Referencia <span className="text-[#444] normal-case">(opcional)</span>
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Últimos 4 dígitos, folio..."
                className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
              />
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#262626] flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="flex-1 h-11 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-sm font-medium transition-colors disabled:opacity-40"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending || amount <= 0}
            className="flex-1 h-11 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-40 text-black font-medium text-sm transition-colors flex items-center justify-center gap-2"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Registrando...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                Registrar abono
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
