"use client";

import { useState, useEffect, useMemo, useTransition } from "react";
import { Loader2, X, Search, AlertTriangle, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { exchangeLayawayItem } from "./actions";
import { formatMXN } from "@/lib/money";
import { formatVariantDescription } from "@/lib/sku";

type LayawayItem = {
  id: string;
  variant_id: string | null;
  product_name: string;
  variant_description: string | null;
  sku: string;
  quantity: number;
  unit_price: number;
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

type Props = {
  open: boolean;
  onClose: () => void;
  layawayId: string;
  items: LayawayItem[];
  products: Product[];
  paid: number;
};

export function LayawayExchangeModal({
  open,
  onClose,
  layawayId,
  items,
  products,
  paid,
}: Props) {
  const [selectedItem, setSelectedItem] = useState<LayawayItem | null>(null);
  const [newVariantId, setNewVariantId] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState("");
  const [search, setSearch] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (open) {
      setSelectedItem(null);
      setNewVariantId("");
      setQuantity(1);
      setReason("");
      setSearch("");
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

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!q) return true;
      if (p.name.toLowerCase().includes(q)) return true;
      return p.variants.some(
        (v) =>
          v.sku.toLowerCase().includes(q) ||
          Object.values(v.attributes).some((val) =>
            String(val).toLowerCase().includes(q)
          )
      );
    });
  }, [products, search]);

  const newVariant = useMemo(() => {
    for (const p of products) {
      const v = p.variants.find((v) => v.id === newVariantId);
      if (v) return { product: p, variant: v };
    }
    return null;
  }, [products, newVariantId]);

  const newTotal = useMemo(() => {
    if (!selectedItem || !newVariant) return null;
    return (
      selectedItem.unit_price * selectedItem.quantity +
      newVariant.variant.price * quantity
    );
  }, [selectedItem, newVariant, quantity]);

  if (!open) return null;

  function handleSubmit() {
    if (!selectedItem) {
      toast.error("Selecciona el producto a cambiar");
      return;
    }
    if (!newVariantId) {
      toast.error("Selecciona el producto nuevo");
      return;
    }
    if (quantity <= 0 || quantity > selectedItem.quantity) {
      toast.error("Cantidad inválida");
      return;
    }
    if (reason.trim().length < 8) {
      toast.error("Motivo requerido (mínimo 8 caracteres)");
      return;
    }

    startTransition(async () => {
      const res = await exchangeLayawayItem({
        request_id: crypto.randomUUID(),
        layaway_id: layawayId,
        old_item_id: selectedItem.id,
        new_variant_id: newVariantId,
        quantity,
        reason: reason.trim(),
      });

      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Producto cambiado");
      onClose();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={() => !isPending && onClose()}
    >
      <div
        className="w-full sm:max-w-2xl bg-[#141414] rounded-t-2xl sm:rounded-2xl border border-[#262626] shadow-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626] shrink-0">
          <h2 className="text-lg font-semibold text-white">Cambiar producto</h2>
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
          {/* Paso 1: elegir item actual */}
          {!selectedItem && (
            <>
              <div>
                <p className="text-sm text-[#8A8A8A] mb-3">
                  Selecciona el producto que el cliente quiere cambiar:
                </p>
                <div className="space-y-2">
                  {items.map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => {
                        setSelectedItem(it);
                        setQuantity(1);
                      }}
                      className="w-full text-left p-3 rounded-lg bg-[#0A0A0A] border border-[#262626] hover:border-[#C8A96A]/50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-white truncate">
                            {it.product_name}
                          </p>
                          <p className="text-xs text-[#666] truncate">
                            {it.variant_description || it.sku}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm text-[#C8A96A] tabular-nums">
                            {formatMXN(it.unit_price)}
                          </p>
                          <p className="text-[10px] text-[#666]">
                            x{it.quantity}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Paso 2: elegir nuevo producto */}
          {selectedItem && !newVariantId && (
            <>
              <div className="p-3 rounded-lg bg-[#0A0A0A] border border-[#262626]">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-[#8A8A8A] uppercase tracking-wider">
                    Producto actual
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="text-xs text-[#C8A96A] hover:underline"
                  >
                    Cambiar
                  </button>
                </div>
                <p className="text-sm text-white">{selectedItem.product_name}</p>
                <p className="text-xs text-[#666]">
                  {selectedItem.variant_description || selectedItem.sku}
                </p>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar producto nuevo..."
                  autoFocus
                  className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredProducts.map((p) => {
                  const available = p.variants.filter((v) => v.available_stock > 0);
                  if (available.length === 0) return null;
                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-lg bg-[#0A0A0A] border border-[#262626]"
                    >
                      <p className="text-sm font-medium text-white truncate mb-2">
                        {p.name}
                      </p>
                      <div className="space-y-1">
                        {available.map((v) => {
                          const desc = formatVariantDescription(v.attributes);
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => setNewVariantId(v.id)}
                              className="w-full text-left p-2 rounded-md bg-[#141414] border border-[#262626] hover:border-[#C8A96A]/50 transition-colors"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs text-white truncate">
                                    {desc || v.sku}
                                  </p>
                                  <p className="text-[10px] text-[#666] tabular-nums">
                                    {v.available_stock} disp.
                                  </p>
                                </div>
                                <p className="text-xs text-[#C8A96A] tabular-nums shrink-0">
                                  {formatMXN(v.price)}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Paso 3: confirmar */}
          {selectedItem && newVariant && (
            <>
              <div className="flex items-center gap-2 text-sm">
                <div className="flex-1 p-3 rounded-lg bg-[#0A0A0A] border border-[#262626]">
                  <p className="text-[10px] text-[#8A8A8A] uppercase mb-1">Antes</p>
                  <p className="text-white text-xs">{selectedItem.product_name}</p>
                  <p className="text-[#C8A96A] text-sm tabular-nums mt-1">
                    {formatMXN(selectedItem.unit_price)}
                  </p>
                </div>
                <ArrowRight className="w-5 h-5 text-[#666] shrink-0" />
                <div className="flex-1 p-3 rounded-lg bg-[#C8A96A]/5 border border-[#C8A96A]/20">
                  <p className="text-[10px] text-[#C8A96A] uppercase mb-1">Después</p>
                  <p className="text-white text-xs">{newVariant.product.name}</p>
                  <p className="text-[#C8A96A] text-sm tabular-nums mt-1">
                    {formatMXN(newVariant.variant.price)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                    Cantidad a cambiar
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={selectedItem.quantity}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value) || 1)}
                    className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                  />
                  <p className="text-[10px] text-[#666] mt-1">
                    Máximo {selectedItem.quantity}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                    Motivo *
                  </label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                  />
                </div>
              </div>

              {newTotal !== null && (
                <div className="p-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-sm space-y-1">
                  <div className="flex justify-between text-[#8A8A8A]">
                    <span>Precio anterior restante</span>
                    <span className="tabular-nums">
                      {formatMXN(selectedItem.unit_price * (selectedItem.quantity - quantity))}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#8A8A8A]">
                    <span>Precio nuevo</span>
                    <span className="tabular-nums">
                      {formatMXN(newVariant.variant.price * quantity)}
                    </span>
                  </div>
                  <div className="flex justify-between text-white font-bold pt-2 border-t border-[#262626]">
                    <span>Nuevo total del apartado</span>
                    <span className="tabular-nums text-[#C8A96A]">
                      {formatMXN(newTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#8A8A8A] text-xs pt-1">
                    <span>Ya pagado (no cambia)</span>
                    <span className="tabular-nums">{formatMXN(paid)}</span>
                  </div>
                  <div className="flex justify-between text-[#C8A96A] text-xs font-medium">
                    <span>Nuevo saldo</span>
                    <span className="tabular-nums">
                      {formatMXN(Math.max(0, newTotal - paid))}
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="p-4 border-t border-[#262626] flex gap-3 shrink-0">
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
            disabled={isPending || !selectedItem || !newVariantId || quantity <= 0 || reason.trim().length < 8}
            className="flex-1 h-11 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-40 text-black font-medium text-sm transition-colors flex items-center justify-center gap-2"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Cambiando...
              </>
            ) : (
              <>Confirmar cambio</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
