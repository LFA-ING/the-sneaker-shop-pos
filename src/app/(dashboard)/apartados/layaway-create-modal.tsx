"use client";

import { useState, useEffect, useMemo, useTransition } from "react";
import {
  Loader2,
  X,
  Search,
  Plus,
  Minus,
  Trash2,
  Package,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";
import { createLayaway } from "./actions";
import { formatMXN } from "@/lib/money";
import { formatVariantDescription } from "@/lib/sku";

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

type CartItem = {
  variant_id: string;
  product_name: string;
  variant_description: string;
  sku: string;
  quantity: number;
  unit_price: number;
  available_stock: number;
};

type Props = {
  open: boolean;
  onClose: () => void;
  products: Product[];
  customers: Customer[];
  defaultDurationDays: number;
};

export function LayawayCreateModal({
  open,
  onClose,
  products,
  customers,
  defaultDurationDays,
}: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deposit, setDeposit] = useState(0);
  const [depositMethod, setDepositMethod] = useState<"cash" | "card" | "transfer" | "other">("cash");
  const [dueDate, setDueDate] = useState("");
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (open) {
      setStep(1);
      setCart([]);
      setSearch("");
      setCustomerId("");
      setCustomerName("");
      setCustomerPhone("");
      setDeposit(0);
      setDepositMethod("cash");
      setDiscount(0);
      setNotes("");
      setError(null);

      const due = new Date();
      due.setDate(due.getDate() + defaultDurationDays);
      setDueDate(due.toISOString().slice(0, 10));
    }
  }, [open, defaultDurationDays]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, isPending]);

  const filtered = useMemo(() => {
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

  const subtotal = cart.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const total = Math.max(0, subtotal - discount);

  if (!open) return null;

  function addVariant(product: Product, variant: Product["variants"][number]) {
    const existing = cart.find((c) => c.variant_id === variant.id);
    const currentQty = existing?.quantity ?? 0;
    if (currentQty + 1 > variant.available_stock) {
      toast.error(`Solo hay ${variant.available_stock} disponible(s)`);
      return;
    }
    const desc = formatVariantDescription(variant.attributes);
    if (existing) {
      setCart(
        cart.map((c) =>
          c.variant_id === variant.id
            ? { ...c, quantity: c.quantity + 1 }
            : c
        )
      );
    } else {
      setCart([
        ...cart,
        {
          variant_id: variant.id,
          product_name: product.name,
          variant_description: desc,
          sku: variant.sku,
          quantity: 1,
          unit_price: variant.price,
          available_stock: variant.available_stock,
        },
      ]);
    }
  }

  function updateQty(variantId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.variant_id !== variantId) return c;
          const newQty = c.quantity + delta;
          if (newQty <= 0) return c;
          if (newQty > c.available_stock) {
            toast.error(`Solo hay ${c.available_stock} disponible(s)`);
            return c;
          }
          return { ...c, quantity: newQty };
        })
        .filter((c) => c.quantity > 0)
    );
  }

  function removeItem(variantId: string) {
    setCart(cart.filter((c) => c.variant_id !== variantId));
  }

  function selectCustomer(id: string) {
    setCustomerId(id);
    const c = customers.find((x) => x.id === id);
    if (c) {
      setCustomerName(c.full_name);
      setCustomerPhone(c.phone ?? "");
    }
  }

  function handleSubmit() {
    setError(null);
    if (cart.length === 0) {
      setError("Agrega al menos un producto");
      return;
    }
    if (!customerName.trim()) {
      setError("Nombre del cliente requerido");
      return;
    }
    if (deposit <= 0) {
      setError("El anticipo debe ser mayor a cero");
      return;
    }
    if (deposit > total) {
      setError("El anticipo no puede ser mayor al total");
      return;
    }

    startTransition(async () => {
      const res = await createLayaway({
        items: cart.map((c) => ({
          variant_id: c.variant_id,
          product_name: c.product_name,
          variant_description: c.variant_description,
          sku: c.sku,
          quantity: c.quantity,
          unit_price: c.unit_price,
        })),
        customer_id: customerId || null,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        deposit,
        deposit_method: depositMethod,
        due_date: dueDate,
        notes: notes.trim(),
        discount,
      });

      if (res?.error) {
        setError(res.error);
        return;
      }

      if (res?.success) {
        toast.success(`Apartado ${res.layaway.folio} creado`);
        onClose();
      }
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={() => !isPending && onClose()}
    >
      <div
        className="w-full sm:max-w-3xl bg-[#141414] rounded-t-2xl sm:rounded-2xl border border-[#262626] shadow-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626] shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-white">Nuevo apartado</h2>
            <p className="text-xs text-[#8A8A8A]">
              Paso {step} de 2 · {step === 1 ? "Selecciona productos" : "Cliente y anticipo"}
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

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto">
          {step === 1 && (
            <div className="p-5 space-y-4">
              {/* Búsqueda */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar producto o SKU..."
                  className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                />
              </div>

              {/* Productos disponibles */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {filtered.map((p) => {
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
                      <div className="space-y-1.5">
                        {available.map((v) => {
                          const desc = formatVariantDescription(v.attributes);
                          const inCart = cart.find((c) => c.variant_id === v.id);
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => addVariant(p, v)}
                              className="w-full text-left p-2 rounded-md bg-[#141414] border border-[#262626] hover:border-[#C8A96A]/50 transition-colors"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs text-white truncate">
                                    {desc || v.sku}
                                  </p>
                                  <p className="text-[10px] text-[#666] tabular-nums">
                                    {formatMXN(v.price)} · {v.available_stock} disp.
                                  </p>
                                </div>
                                {inCart && (
                                  <span className="px-1.5 h-5 rounded-full bg-[#C8A96A] text-black text-[10px] font-bold flex items-center justify-center min-w-[20px]">
                                    {inCart.quantity}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {filtered.length === 0 && (
                <div className="text-center py-8 text-sm text-[#666]">
                  Sin productos que coincidan
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="p-5 space-y-4">
              {/* Cliente */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                    Cliente registrado
                  </label>
                  <select
                    value={customerId}
                    onChange={(e) => selectCustomer(e.target.value)}
                    className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                  >
                    <option value="">— Cliente nuevo —</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.full_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                    Nombre *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nombre completo"
                    className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                  Teléfono (para WhatsApp)
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="55 1234 5678"
                  className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] tabular-nums"
                />
              </div>

              {/* Total + descuento */}
              <div className="p-4 rounded-lg bg-[#0A0A0A] border border-[#262626] space-y-2">
                <div className="flex justify-between text-sm text-[#8A8A8A]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatMXN(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-[#8A8A8A]">Descuento</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={discount || ""}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 0;
                      setDiscount(Math.min(v, subtotal));
                    }}
                    placeholder="0"
                    className="w-32 h-9 px-3 rounded-lg border border-[#262626] bg-[#141414] text-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                  />
                </div>
                <div className="flex justify-between text-white text-lg font-bold pt-2 border-t border-[#262626]">
                  <span>Total</span>
                  <span className="tabular-nums text-[#C8A96A]">
                    {formatMXN(total)}
                  </span>
                </div>
              </div>

              {/* Anticipo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                    Anticipo *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={deposit || ""}
                    onChange={(e) => setDeposit(Number(e.target.value) || 0)}
                    placeholder="0.00"
                    className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white text-lg tabular-nums placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                  />
                  <div className="flex gap-1.5 mt-2">
                    {[20, 30, 50].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setDeposit(Math.round((total * pct) / 100))}
                        className="px-2 h-8 rounded-md bg-[#1F1F1F] text-xs text-[#8A8A8A] hover:text-white hover:bg-[#262626] tabular-nums transition-colors"
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                    Método de anticipo
                  </label>
                  <select
                    value={depositMethod}
                    onChange={(e) =>
                      setDepositMethod(e.target.value as typeof depositMethod)
                    }
                    className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                  >
                    <option value="cash">Efectivo</option>
                    <option value="card">Tarjeta</option>
                    <option value="transfer">Transferencia</option>
                    <option value="other">Otro</option>
                  </select>
                </div>
              </div>

              {/* Fecha límite */}
              <div>
                <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                  Fecha límite *
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                  />
                </div>
              </div>

              {/* Notas */}
              <div>
                <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                  Notas <span className="text-[#444] normal-case">(opcional)</span>
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Observaciones del apartado"
                  className="w-full px-4 py-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] resize-none text-sm"
                />
              </div>

              {/* Resumen final */}
              <div className="p-4 rounded-lg bg-[#C8A96A]/5 border border-[#C8A96A]/20 space-y-1 text-sm">
                <div className="flex justify-between text-[#8A8A8A]">
                  <span>Total</span>
                  <span className="tabular-nums">{formatMXN(total)}</span>
                </div>
                <div className="flex justify-between text-green-400">
                  <span>Anticipo</span>
                  <span className="tabular-nums">-{formatMXN(deposit)}</span>
                </div>
                <div className="flex justify-between text-white font-bold pt-2 border-t border-[#C8A96A]/20">
                  <span>Saldo pendiente</span>
                  <span className="tabular-nums text-[#C8A96A]">
                    {formatMXN(Math.max(0, total - deposit))}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-5 mb-3 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-[#262626] flex gap-3 shrink-0">
          {step === 1 ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-11 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-sm font-medium transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={cart.length === 0}
                className="flex-1 h-11 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-40 text-black font-medium text-sm transition-colors"
              >
                Continuar ({cart.length}) →
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={isPending}
                className="flex-1 h-11 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-sm font-medium transition-colors disabled:opacity-40"
              >
                ← Atrás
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
                    Creando...
                  </>
                ) : (
                  <>Crear apartado</>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
