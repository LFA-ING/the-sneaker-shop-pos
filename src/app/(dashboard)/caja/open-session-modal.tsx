"use client";

import { useState, useEffect, useTransition } from "react";
import { Loader2, X, Wallet } from "lucide-react";
import { toast } from "sonner";
import { openCashSession } from "./actions";
import { formatMXN } from "@/lib/money";

export function OpenSessionModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [initialCash, setInitialCash] = useState(0);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (open) {
      setInitialCash(0);
      setNotes("");
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, isPending]);

  if (!open) return null;

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await openCashSession(formData);
      if (res?.error) {
        setError(res.error);
        return;
      }
      toast.success("Caja abierta");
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
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#C8A96A]/10 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-[#C8A96A]" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Abrir caja</h2>
              <p className="text-xs text-[#8A8A8A]">Inicia una nueva jornada</p>
            </div>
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

        <form action={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Fondo inicial en efectivo *
            </label>
            <input
              name="initial_cash"
              type="number"
              min="0"
              step="0.01"
              value={initialCash || ""}
              onChange={(e) => setInitialCash(Number(e.target.value) || 0)}
              placeholder="0.00"
              required
              autoFocus
              className="w-full h-12 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white text-lg tabular-nums placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
            />
            <p className="text-[10px] text-[#666] mt-1.5">
              Efectivo con el que empiezas el día (cambio, fondo de caja).
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Observaciones <span className="text-[#444] normal-case">(opcional)</span>
            </label>
            <textarea
              name="notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notas de apertura"
              className="w-full px-4 py-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] resize-none text-sm"
            />
          </div>

          <div className="p-3 rounded-lg bg-[#C8A96A]/5 border border-[#C8A96A]/20 text-xs text-[#C8A96A]">
            Al abrir la caja, las ventas en efectivo, abonos y pagos se
            registrarán en esta jornada.
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => !isPending && onClose()}
              disabled={isPending}
              className="flex-1 h-11 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-sm font-medium transition-colors disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 h-11 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-60 text-black font-medium text-sm transition-colors flex items-center justify-center gap-2"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Abriendo...
                </>
              ) : (
                <>Abrir caja</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
