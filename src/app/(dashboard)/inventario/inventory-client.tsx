"use client";

import { useState, useMemo, useTransition } from "react";
import {
  Search,
  Package,
  AlertTriangle,
  Plus,
  Minus,
  History,
  Loader2,
  X,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { formatMXN } from "@/lib/money";
import { formatVariantDescription } from "@/lib/sku";
import { createInventoryAdjustment } from "./actions";

type Variant = {
  id: string;
  product_id: string;
  product_name: string;
  category_name: string | null;
  sku: string;
  attributes: Record<string, unknown>;
  price: number;
  cost: number;
  stock: number;
  reserved_stock: number;
  available_stock: number;
  min_stock: number;
};

type Movement = {
  id: string;
  variant_id: string;
  sku: string;
  product_name: string;
  movement_type: string;
  quantity: number;
  previous_stock: number;
  new_stock: number;
  reason: string | null;
  created_at: string;
  user_name: string | null;
};

type Props = {
  variants: Variant[];
  movements: Movement[];
};

type Tab = "stock" | "low" | "movements";

export function InventoryClient({ variants, movements }: Props) {
  const [tab, setTab] = useState<Tab>("stock");
  const [search, setSearch] = useState("");
  const [adjustVariant, setAdjustVariant] = useState<Variant | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return variants.filter((v) => {
      if (tab === "low" && v.stock >= Math.max(v.min_stock, 5)) return false;
      if (q) {
        return (
          v.sku.toLowerCase().includes(q) ||
          v.product_name.toLowerCase().includes(q) ||
          (v.category_name ?? "").toLowerCase().includes(q) ||
          Object.values(v.attributes).some((val) =>
            String(val).toLowerCase().includes(q)
          )
        );
      }
      return true;
    });
  }, [variants, tab, search]);

  const stats = useMemo(() => {
    let totalStock = 0;
    let totalReserved = 0;
    let totalCost = 0;
    let totalPrice = 0;
    let lowStock = 0;
    variants.forEach((v) => {
      totalStock += v.available_stock;
      totalReserved += v.reserved_stock;
      totalCost += v.cost * v.available_stock;
      totalPrice += v.price * v.available_stock;
      if (v.stock < Math.max(v.min_stock, 5)) lowStock += 1;
    });
    return { totalStock, totalReserved, totalCost, totalPrice, lowStock };
  }, [variants]);

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-[#C8A96A]/10 flex items-center justify-center">
              <Package className="w-5 h-5 text-[#C8A96A]" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Inventario
              </h1>
              <p className="text-sm text-[#8A8A8A] mt-0.5">
                Control de existencias y movimientos
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          <Stat label="Stock disponible" value={String(stats.totalStock)} accent="gold" />
          <Stat label="Reservado" value={String(stats.totalReserved)} />
          <Stat label="Valor al costo" value={formatMXN(stats.totalCost)} />
          <Stat
            label="Stock bajo"
            value={String(stats.lowStock)}
            accent={stats.lowStock > 0 ? "red" : "neutral"}
          />
        </div>

        <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
          {(
            [
              { id: "stock", label: "Stock", icon: Package },
              { id: "low", label: `Stock bajo (${stats.lowStock})`, icon: AlertTriangle },
              { id: "movements", label: "Movimientos", icon: History },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`shrink-0 h-10 px-4 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                tab === id
                  ? "bg-[#C8A96A] text-black"
                  : "bg-[#1F1F1F] text-[#8A8A8A] hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {tab !== "movements" && (
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por SKU, producto, categoría o atributo..."
              className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#262626] bg-[#141414] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
            />
          </div>
        )}

        {tab === "movements" ? (
          <MovementsTable movements={movements} />
        ) : (
          <StockTable variants={filtered} onAdjust={setAdjustVariant} />
        )}
      </div>

      {adjustVariant && (
        <AdjustModal
          variant={adjustVariant}
          onClose={() => setAdjustVariant(null)}
        />
      )}
    </div>
  );
}

function StockTable({
  variants,
  onAdjust,
}: {
  variants: Variant[];
  onAdjust: (v: Variant) => void;
}) {
  if (variants.length === 0) {
    return (
      <div className="bg-[#141414] rounded-xl border border-[#262626] p-12 text-center">
        <Package className="w-10 h-10 mx-auto text-[#444] mb-3" />
        <p className="text-sm text-[#8A8A8A]">Sin variantes que coincidan</p>
      </div>
    );
  }

  return (
    <div className="bg-[#141414] rounded-xl border border-[#262626] overflow-hidden">
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#262626]">
              <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                Producto
              </th>
              <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                SKU
              </th>
              <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                Stock
              </th>
              <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                Reservado
              </th>
              <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                Disponible
              </th>
              <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                Acción
              </th>
            </tr>
          </thead>
          <tbody>
            {variants.map((v) => {
              const desc = formatVariantDescription(v.attributes);
              const low = v.stock < Math.max(v.min_stock, 5);
              return (
                <tr
                  key={v.id}
                  className="border-b border-[#1F1F1F] last:border-0 hover:bg-[#1A1A1A]/50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-white">
                      {v.product_name}
                    </p>
                    <p className="text-xs text-[#666]">{desc || "—"}</p>
                  </td>
                  <td className="px-6 py-4">
                    <code className="text-sm text-[#C8A96A] font-mono">
                      {v.sku}
                    </code>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span
                      className={`text-sm font-medium tabular-nums ${
                        v.stock === 0
                          ? "text-red-400"
                          : low
                          ? "text-yellow-400"
                          : "text-white"
                      }`}
                    >
                      {v.stock}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right text-sm text-[#8A8A8A] tabular-nums">
                    {v.reserved_stock}
                  </td>
                  <td className="px-6 py-4 text-right text-sm text-white tabular-nums font-medium">
                    {v.available_stock}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => onAdjust(v)}
                      className="h-9 px-3 rounded-lg bg-[#C8A96A]/10 hover:bg-[#C8A96A]/20 text-[#C8A96A] text-xs font-medium transition-colors"
                    >
                      Ajustar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="md:hidden divide-y divide-[#1F1F1F]">
        {variants.map((v) => {
          const desc = formatVariantDescription(v.attributes);
          const low = v.stock < Math.max(v.min_stock, 5);
          return (
            <div key={v.id} className="p-4">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {v.product_name}
                  </p>
                  <p className="text-xs text-[#666]">{desc || v.sku}</p>
                </div>
                <code className="text-xs text-[#C8A96A] font-mono shrink-0">
                  {v.sku}
                </code>
              </div>
              <div className="flex items-center gap-3 mb-3 text-xs">
                <span
                  className={`tabular-nums ${
                    v.stock === 0
                      ? "text-red-400"
                      : low
                      ? "text-yellow-400"
                      : "text-white"
                  }`}
                >
                  Stock: {v.stock}
                </span>
                <span className="text-[#666] tabular-nums">
                  Reservado: {v.reserved_stock}
                </span>
                <span className="text-[#8A8A8A] tabular-nums">
                  Disp: {v.available_stock}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onAdjust(v)}
                className="w-full h-9 rounded-lg bg-[#C8A96A]/10 hover:bg-[#C8A96A]/20 text-[#C8A96A] text-xs font-medium transition-colors"
              >
                Ajustar
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MovementsTable({ movements }: { movements: Movement[] }) {
  if (movements.length === 0) {
    return (
      <div className="bg-[#141414] rounded-xl border border-[#262626] p-12 text-center">
        <History className="w-10 h-10 mx-auto text-[#444] mb-3" />
        <p className="text-sm text-[#8A8A8A]">Sin movimientos registrados</p>
      </div>
    );
  }

  const typeLabels: Record<string, string> = {
    initial: "Inicial",
    purchase: "Compra",
    sale: "Venta",
    return: "Devolución",
    adjustment: "Ajuste",
    loss: "Pérdida",
    correction: "Corrección",
    reserve: "Reserva",
    release: "Liberación",
  };

  return (
    <div className="bg-[#141414] rounded-xl border border-[#262626] overflow-hidden">
      <div className="overflow-x-auto max-h-[600px]">
        <table className="w-full">
          <thead className="sticky top-0 bg-[#141414]">
            <tr className="border-b border-[#262626]">
              <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                Fecha
              </th>
              <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                Producto
              </th>
              <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                Tipo
              </th>
              <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                Cant.
              </th>
              <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                Stock final
              </th>
              <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                Motivo
              </th>
            </tr>
          </thead>
          <tbody>
            {movements.map((m) => (
              <tr
                key={m.id}
                className="border-b border-[#1F1F1F] last:border-0"
              >
                <td className="px-5 py-3 text-xs text-[#8A8A8A] whitespace-nowrap">
                  {new Date(m.created_at).toLocaleString("es-MX", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="px-5 py-3">
                  <p className="text-sm text-white">{m.product_name}</p>
                  <code className="text-[10px] text-[#666] font-mono">
                    {m.sku}
                  </code>
                </td>
                <td className="px-5 py-3">
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider bg-[#1F1F1F] text-[#8A8A8A]">
                    {typeLabels[m.movement_type] ?? m.movement_type}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  <span
                    className={`text-sm font-medium tabular-nums ${
                      m.quantity > 0 ? "text-green-400" : "text-red-400"
                    }`}
                  >
                    {m.quantity > 0 ? "+" : ""}
                    {m.quantity}
                  </span>
                </td>
                <td className="px-5 py-3 text-right text-sm text-white tabular-nums">
                  {m.new_stock}
                </td>
                <td className="px-5 py-3 text-xs text-[#8A8A8A]">
                  {m.reason ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdjustModal({
  variant,
  onClose,
}: {
  variant: Variant;
  onClose: () => void;
}) {
  const [quantity, setQuantity] = useState(0);
  const [movementType, setMovementType] = useState("purchase");
  const [reason, setReason] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    formData.set("variant_id", variant.id);
    formData.set("quantity", String(quantity));
    formData.set("movement_type", movementType);
    formData.set("reason", reason);

    startTransition(async () => {
      const res = await createInventoryAdjustment(formData);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Stock actualizado");
      onClose();
    });
  }

  const previewStock = variant.stock + quantity;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#141414] rounded-2xl border border-[#262626] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
          <div>
            <h2 className="text-lg font-semibold text-white">Ajustar stock</h2>
            <p className="text-xs text-[#8A8A8A]">
              {variant.product_name} · {variant.sku}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-[#666] hover:text-white hover:bg-[#1F1F1F] transition-colors flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form action={handleSubmit} className="p-5 space-y-4">
          <div className="p-3 rounded-lg bg-[#0A0A0A] border border-[#262626]">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-[10px] text-[#666] uppercase">Actual</p>
                <p className="text-lg font-bold text-white tabular-nums">
                  {variant.stock}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[#666] uppercase">Reservado</p>
                <p className="text-lg font-bold text-[#C8A96A] tabular-nums">
                  {variant.reserved_stock}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[#666] uppercase">Nuevo</p>
                <p
                  className={`text-lg font-bold tabular-nums ${
                    previewStock < 0
                      ? "text-red-400"
                      : previewStock < variant.reserved_stock
                      ? "text-yellow-400"
                      : "text-green-400"
                  }`}
                >
                  {previewStock}
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Tipo de movimiento
            </label>
            <select
              value={movementType}
              onChange={(e) => setMovementType(e.target.value)}
              className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
            >
              <option value="purchase">Compra (entrada)</option>
              <option value="return">Devolución (entrada)</option>
              <option value="adjustment">Ajuste</option>
              <option value="loss">Pérdida (salida)</option>
              <option value="correction">Corrección</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Cantidad (positivo = entrada, negativo = salida)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity(quantity - 1)}
                className="w-11 h-11 rounded-lg bg-[#1F1F1F] text-white hover:bg-[#262626] flex items-center justify-center transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value) || 0)}
                className="flex-1 h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white text-center text-lg font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
              />
              <button
                type="button"
                onClick={() => setQuantity(quantity + 1)}
                className="w-11 h-11 rounded-lg bg-[#1F1F1F] text-white hover:bg-[#262626] flex items-center justify-center transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Motivo *
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej. Compra a proveedor, producto dañado..."
              className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="flex-1 h-11 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-sm font-medium transition-colors disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending || quantity === 0 || reason.trim().length < 3}
              className="flex-1 h-11 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-40 text-black font-medium text-sm transition-colors flex items-center justify-center gap-2"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Aplicando...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Aplicar ajuste
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: "gold" | "red" | "neutral";
}) {
  const cls =
    accent === "gold"
      ? "bg-[#C8A96A]/10 border-[#C8A96A]/20 text-[#C8A96A]"
      : accent === "red"
      ? "bg-red-500/10 border-red-500/20 text-red-400"
      : "bg-[#141414] border-[#262626] text-white";
  return (
    <div className={`p-4 rounded-xl border ${cls}`}>
      <p className="text-[10px] opacity-60 uppercase tracking-wider mb-1">
        {label}
      </p>
      <p className="text-xl sm:text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
