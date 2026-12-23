"use client";

import { useState, useMemo, useTransition, useEffect } from "react";
import {
  Search,
  Pencil,
  X,
  Loader2,
  Check,
  Package,
  Trash2,
  Plus,
  Minus,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { formatMXN } from "@/lib/money";
import { formatVariantDescription } from "@/lib/sku";
import { editSale } from "./actions";

export type SaleItem = {
  id: string;
  variant_id: string | null;
  product_name: string;
  variant_description: string | null;
  sku: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

export type SalePayment = {
  id: string;
  method: string;
  amount: number;
  reference: string | null;
};

export type Sale = {
  id: string;
  folio: string;
  subtotal: number;
  discount: number;
  total: number;
  status: string;
  created_at: string;
  cancelled_at: string | null;
  notes: string | null;
  customer_id: string | null;
  items: SaleItem[];
  payments: SalePayment[];
};

type Product = {
  id: string;
  name: string;
  variants: Array<{
    id: string;
    sku: string;
    attributes: Record<string, unknown>;
    price: number;
    available_stock: number;
  }>;
};

type Customer = { id: string; full_name: string };

type Props = {
  sales: Sale[];
  products: Product[];
  customers: Customer[];
};

export function SalesClient({ sales, products, customers }: Props) {
  const [search, setSearch] = useState("");
  const [editingSale, setEditingSale] = useState<Sale | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sales;
    return sales.filter(
      (s) =>
        s.folio.toLowerCase().includes(q) ||
        s.status.toLowerCase().includes(q) ||
        s.items.some((i) => i.product_name.toLowerCase().includes(q))
    );
  }, [sales, search]);

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-[#C8A96A]/10 flex items-center justify-center">
              <Package className="w-5 h-5 text-[#C8A96A]" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Ventas</h1>
              <p className="text-sm text-[#8A8A8A] mt-0.5">
                {sales.length} venta(s) registrada(s)
              </p>
            </div>
          </div>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por folio, estado o producto..."
            className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#262626] bg-[#141414] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="bg-[#141414] rounded-xl border border-[#262626] p-12 text-center">
            <Package className="w-10 h-10 mx-auto text-[#444] mb-3" />
            <p className="text-sm text-[#8A8A8A]">Sin ventas</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-xl bg-[#141414] border border-[#262626]"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <code className="text-sm text-[#C8A96A] font-mono font-medium">
                        {s.folio}
                      </code>
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="text-xs text-[#8A8A8A] mt-1">
                      {new Date(s.created_at).toLocaleString("es-MX", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-[#C8A96A] tabular-nums">
                      {formatMXN(s.total)}
                    </p>
                    <p className="text-[10px] text-[#666] uppercase tracking-wider">
                      Total
                    </p>
                  </div>
                </div>

                <div className="text-xs text-[#8A8A8A] mb-3">
                  {s.items.length} producto(s):
                  {s.items.slice(0, 2).map((it, idx) => (
                    <span key={idx}>
                      {" "}
                      {it.product_name} ×{it.quantity}
                      {idx < Math.min(2, s.items.length) - 1 ? "," : ""}
                    </span>
                  ))}
                  {s.items.length > 2 && ` y ${s.items.length - 2} más`}
                </div>

                {s.status === "completed" && (
                  <button
                    type="button"
                    onClick={() => setEditingSale(s)}
                    className="h-9 px-3 rounded-lg bg-[#C8A96A]/10 hover:bg-[#C8A96A]/20 text-[#C8A96A] text-xs font-medium transition-colors inline-flex items-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Editar venta
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {editingSale && (
        <EditSaleModal
          sale={editingSale}
          products={products}
          customers={customers}
          onClose={() => setEditingSale(null)}
        />
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; className: string }> = {
    completed: {
      label: "Completada",
      className: "bg-green-500/10 text-green-400",
    },
    cancelled: {
      label: "Cancelada",
      className: "bg-red-500/10 text-red-400",
    },
    refunded: {
      label: "Reembolsada",
      className: "bg-yellow-500/10 text-yellow-400",
    },
  };
  const c = config[status] ?? config.completed;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider ${c.className}`}
    >
      {c.label}
    </span>
  );
}

function EditSaleModal({
  sale,
  products,
  customers,
  onClose,
}: {
  sale: Sale;
  products: Product[];
  customers: Customer[];
  onClose: () => void;
}) {
  const [cart, setCart] = useState(
    sale.items.map((i) => ({
      variant_id: i.variant_id ?? "",
      product_name: i.product_name,
      variant_description: i.variant_description ?? "",
      sku: i.sku,
      quantity: i.quantity,
      unit_price: i.unit_price,
      available_stock: 999,
    }))
  );
  const [paymentMethod, setPaymentMethod] = useState(
    sale.payments[0]?.method ?? "cash"
  );
  const [discount, setDiscount] = useState(sale.discount);
  const [reason, setReason] = useState("");
  const [search, setSearch] = useState("");
  const [showPicker, setShowPicker] = useState(false);
  const [isPending, startTransition] = useTransition();

  const subtotal = cart.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const total = Math.max(0, subtotal - discount);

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

  function addVariant(product: Product, variant: Product["variants"][number]) {
    const existing = cart.find((c) => c.variant_id === variant.id);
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
          variant_description: formatVariantDescription(variant.attributes),
          sku: variant.sku,
          quantity: 1,
          unit_price: variant.price,
          available_stock: variant.available_stock,
        },
      ]);
    }
    setShowPicker(false);
  }

  function updateQty(variantId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) =>
          c.variant_id === variantId
            ? { ...c, quantity: Math.max(1, c.quantity + delta) }
            : c
        )
    );
  }

  function removeItem(variantId: string) {
    setCart(cart.filter((c) => c.variant_id !== variantId));
  }

  function handleSubmit() {
    if (reason.trim().length < 8) {
      toast.error("Motivo requerido (mínimo 8 caracteres)");
      return;
    }
    if (cart.length === 0) {
      toast.error("La venta debe tener al menos un producto");
      return;
    }

    startTransition(async () => {
      const res = await editSale({
        sale_id: sale.id,
        items: cart.map((c) => ({
          variant_id: c.variant_id,
          product_name: c.product_name,
          variant_description: c.variant_description,
          sku: c.sku,
          quantity: c.quantity,
          unit_price: c.unit_price,
        })),
        payments: [
          {
            method: paymentMethod as "cash" | "card" | "transfer" | "other",
            amount: total,
          },
        ],
        customer_id: sale.customer_id,
        discount,
        notes: sale.notes ?? "",
        reason: reason.trim(),
      });

      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Venta actualizada. Se creó una nueva venta con folio nuevo.");
      onClose();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={() => !isPending && onClose()}
    >
      <div
        className="w-full max-w-2xl bg-[#141414] rounded-2xl border border-[#262626] shadow-2xl my-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#262626]">
          <div>
            <h2 className="text-lg font-semibold text-white">Editar venta</h2>
            <p className="text-xs text-[#8A8A8A] font-mono">
              Folio original: {sale.folio}
            </p>
          </div>
          <button
            type="button"
            onClick={() => !isPending && onClose()}
            disabled={isPending}
            className="w-8 h-8 rounded-lg text-[#666] hover:text-white hover:bg-[#1F1F1F] flex items-center justify-center disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30 flex gap-2 text-xs text-yellow-400">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              La venta original será cancelada y se creará una nueva con folio
              nuevo. El inventario se ajustará automáticamente.
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-[#8A8A8A] uppercase tracking-wider">
                Productos
              </label>
              <button
                type="button"
                onClick={() => setShowPicker(true)}
                className="text-xs text-[#C8A96A] hover:text-[#E5D3A8] flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar producto
              </button>
            </div>

            <div className="space-y-2">
              {cart.map((item) => (
                <div
                  key={item.variant_id}
                  className="p-3 rounded-lg bg-[#0A0A0A] border border-[#262626] flex items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {item.product_name}
                    </p>
                    <p className="text-xs text-[#666] truncate">
                      {item.variant_description || item.sku}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateQty(item.variant_id, -1)}
                      className="w-7 h-7 rounded-md bg-[#1F1F1F] hover:bg-[#262626] text-white flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-8 text-center text-sm text-white tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.variant_id, 1)}
                      className="w-7 h-7 rounded-md bg-[#1F1F1F] hover:bg-[#262626] text-white flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="w-24 text-right text-sm text-[#C8A96A] tabular-nums font-medium">
                    {formatMXN(item.unit_price * item.quantity)}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeItem(item.variant_id)}
                    className="w-7 h-7 rounded-md text-[#666] hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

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
                className="w-32 h-9 px-3 rounded-lg border border-[#262626] bg-[#141414] text-white text-sm tabular-nums"
              />
            </div>
            <div className="flex justify-between text-white text-lg font-bold pt-2 border-t border-[#262626]">
              <span>Total</span>
              <span className="tabular-nums text-[#C8A96A]">
                {formatMXN(total)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-2 uppercase tracking-wider">
              Método de pago
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(["cash", "card", "transfer", "other"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`h-10 rounded-lg border text-sm font-medium transition-colors ${
                    paymentMethod === m
                      ? "bg-[#C8A96A] text-black border-[#C8A96A]"
                      : "bg-[#0A0A0A] text-[#8A8A8A] border-[#262626] hover:text-white"
                  }`}
                >
                  {m === "cash"
                    ? "Efectivo"
                    : m === "card"
                    ? "Tarjeta"
                    : m === "transfer"
                    ? "Transfer."
                    : "Otro"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Motivo de la edición *
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej. Corrección de talla, cambio de producto..."
              className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
            />
            <p className="text-[10px] text-[#666] mt-1">
              Mínimo 8 caracteres. Queda registrado en auditoría.
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-[#262626] flex gap-3">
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
            disabled={isPending || reason.trim().length < 8 || cart.length === 0}
            className="flex-1 h-11 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-40 text-black font-medium text-sm transition-colors flex items-center justify-center gap-2"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                Guardar cambios
              </>
            )}
          </button>
        </div>

        {showPicker && (
          <div
            className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowPicker(false)}
          >
            <div
              className="w-full max-w-lg bg-[#141414] rounded-2xl border border-[#262626] max-h-[80vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
                <h3 className="text-base font-semibold text-white">
                  Agregar producto
                </h3>
                <button
                  type="button"
                  onClick={() => setShowPicker(false)}
                  className="w-8 h-8 rounded-lg text-[#666] hover:text-white hover:bg-[#1F1F1F] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4">
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar producto o SKU..."
                    autoFocus
                    className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 pt-0 space-y-2">
                {filteredProducts.map((p) => {
                  const available = p.variants.filter(
                    (v) => v.available_stock > 0
                  );
                  if (available.length === 0) return null;
                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-lg bg-[#0A0A0A] border border-[#262626]"
                    >
                      <p className="text-sm font-medium text-white mb-2">
                        {p.name}
                      </p>
                      <div className="space-y-1">
                        {available.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => addVariant(p, v)}
                            className="w-full text-left p-2 rounded-md bg-[#141414] border border-[#262626] hover:border-[#C8A96A]/50 transition-colors flex justify-between items-center gap-2"
                          >
                            <span className="text-xs text-white truncate">
                              {formatVariantDescription(v.attributes) || v.sku}
                            </span>
                            <span className="text-xs text-[#C8A96A] tabular-nums shrink-0">
                              {formatMXN(v.price)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
