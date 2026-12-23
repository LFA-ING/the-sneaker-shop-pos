"use client";

import { useState, useTransition } from "react";
import {
  Plus,
  Trash2,
  Loader2,
  Pencil,
  Sparkles,
  X,
  Check,
  QrCode,
} from "lucide-react";
import { toast } from "sonner";
import {
  addVariant,
  updateVariant,
  deleteVariant,
  generateSkuAction,
} from "../actions";
import { formatVariantDescription } from "@/lib/sku";
import { ProductQRCode } from "@/components/products/product-qr";

type Variant = {
  id: string;
  sku: string;
  attributes: Record<string, unknown>;
  price: number;
  cost: number;
  stock: number;
  min_stock: number;
  is_active: boolean;
};

type Props = {
  productId: string;
  variants: Variant[];
};

export function VariantManager({ productId, variants }: Props) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [qrVariant, setQrVariant] = useState<Variant | null>(null);
  const [, startTransition] = useTransition();

  function handleAdd(formData: FormData) {
    startTransition(async () => {
      const res = await addVariant(productId, formData);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Variante agregada");
        setAdding(false);
      }
    });
  }

  function handleUpdate(id: string, formData: FormData) {
    startTransition(async () => {
      const res = await updateVariant(id, formData);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Variante actualizada");
        setEditingId(null);
      }
    });
  }

  function handleDelete(id: string) {
    if (!confirm("¿Eliminar esta variante? No se puede deshacer.")) return;
    setBusyId(id);
    startTransition(async () => {
      const res = await deleteVariant(id);
      setBusyId(null);
      if (res?.error) toast.error(res.error);
      else toast.success("Variante eliminada");
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">
          Variantes ({variants.length})
        </h2>
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Agregar variante
          </button>
        )}
      </div>

      {qrVariant && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQrVariant(null)}
        >
          <div
            className="bg-[#141414] rounded-2xl border border-[#262626] p-6 max-w-sm w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-white">Código QR</h3>
                <p className="text-xs text-[#8A8A8A] font-mono">
                  SKU: {qrVariant.sku}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrVariant(null)}
                className="w-8 h-8 rounded-lg text-[#666] hover:text-white hover:bg-[#1F1F1F] transition-colors flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex justify-center mb-4">
              <ProductQRCode sku={qrVariant.sku} size={240} />
            </div>
            <p className="text-xs text-[#8A8A8A] text-center">
              Imprime este código y pégalo en el producto para escanearlo rápido en el POS.
            </p>
          </div>
        </div>
      )}

      {adding && (
        <div className="mb-4 p-4 rounded-xl bg-[#141414] border border-[#C8A96A]/30">
          <VariantForm
            onSubmit={handleAdd}
            onCancel={() => setAdding(false)}
            submitLabel="Agregar"
          />
        </div>
      )}

      <div className="space-y-2">
        {variants.length === 0 && !adding && (
          <div className="p-8 rounded-xl border border-dashed border-[#262626] text-center text-sm text-[#666]">
            Sin variantes. Agrega una para empezar a vender este producto.
          </div>
        )}

        {variants.map((v) => {
          const busy = busyId === v.id;
          const editing = editingId === v.id;
          const desc = formatVariantDescription(v.attributes);

          return (
            <div
              key={v.id}
              className="p-4 rounded-xl bg-[#141414] border border-[#262626]"
            >
              {editing ? (
                <VariantForm
                  defaultValues={v}
                  onSubmit={(fd) => handleUpdate(v.id, fd)}
                  onCancel={() => setEditingId(null)}
                  submitLabel="Guardar"
                />
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <code className="text-sm text-[#C8A96A] font-mono font-medium">
                        {v.sku}
                      </code>
                      {desc && (
                        <span className="text-xs text-[#8A8A8A]">{desc}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-xs">
                      <span className="text-white tabular-nums">
                        ${Number(v.price).toLocaleString("es-MX")}
                      </span>
                      <span className="text-[#666]">Costo: ${Number(v.cost).toLocaleString("es-MX")}</span>
                      <span
                        className={
                          v.stock === 0
                            ? "text-red-400"
                            : v.stock < v.min_stock
                            ? "text-yellow-400"
                            : "text-[#8A8A8A]"
                        }
                      >
                        Stock: {v.stock}
                      </span>
                      {v.min_stock > 0 && (
                        <span className="text-[#666]">Mín: {v.min_stock}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setQrVariant(v)}
                      className="w-9 h-9 rounded-lg text-[#666] hover:text-[#C8A96A] hover:bg-[#1F1F1F] transition-colors flex items-center justify-center"
                      aria-label="Ver QR"
                    >
                      <QrCode className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(v.id)}
                      disabled={busy}
                      className="w-9 h-9 rounded-lg text-[#666] hover:text-[#C8A96A] hover:bg-[#1F1F1F] transition-colors flex items-center justify-center disabled:opacity-40"
                      aria-label="Editar"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(v.id)}
                      disabled={busy}
                      className="w-9 h-9 rounded-lg text-[#666] hover:text-red-400 hover:bg-red-500/10 transition-colors flex items-center justify-center disabled:opacity-40"
                      aria-label="Eliminar"
                    >
                      {busy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function VariantForm({
  defaultValues,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  defaultValues?: Variant;
  onSubmit: (fd: FormData) => void;
  onCancel: () => void;
  submitLabel: string;
}) {
  const [sku, setSku] = useState(defaultValues?.sku ?? "");
  const [price, setPrice] = useState(defaultValues?.price ?? 0);
  const [cost, setCost] = useState(defaultValues?.cost ?? 0);
  const [stock, setStock] = useState(defaultValues?.stock ?? 0);
  const [minStock, setMinStock] = useState(defaultValues?.min_stock ?? 0);
  const [attributes, setAttributes] = useState<Record<string, string>>(
    Object.fromEntries(
      Object.entries(defaultValues?.attributes ?? {}).map(([k, v]) => [
        k,
        String(v ?? ""),
      ])
    )
  );
  const [busySku, setBusySku] = useState(false);
  const [isPending, startTransition] = useTransition();

  async function autoSku() {
    setBusySku(true);
    const res = await generateSkuAction();
    setBusySku(false);
    if ("sku" in res && res.sku) setSku(res.sku);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("sku", sku.toUpperCase());
    fd.set("price", String(price));
    fd.set("cost", String(cost));
    fd.set("stock", String(stock));
    fd.set("min_stock", String(minStock));
    fd.set("attributes", JSON.stringify(attributes));
    startTransition(() => onSubmit(fd));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
        <input
          type="text"
          value={sku}
          onChange={(e) => setSku(e.target.value.toUpperCase())}
          placeholder="SKU *"
          required
          className="h-10 px-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] font-mono text-sm"
        />
        <button
          type="button"
          onClick={autoSku}
          disabled={busySku}
          className="h-10 px-3 rounded-lg border border-[#262626] text-[#C8A96A] hover:bg-[#1F1F1F] text-xs font-medium transition-colors inline-flex items-center gap-1.5 disabled:opacity-40"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {busySku ? "..." : "Auto"}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <input
          type="number"
          step="0.01"
          min="0"
          value={price || ""}
          onChange={(e) => setPrice(Number(e.target.value) || 0)}
          placeholder="Precio"
          className="h-10 px-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-sm tabular-nums"
        />
        <input
          type="number"
          step="0.01"
          min="0"
          value={cost || ""}
          onChange={(e) => setCost(Number(e.target.value) || 0)}
          placeholder="Costo"
          className="h-10 px-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-sm tabular-nums"
        />
        <input
          type="number"
          min="0"
          value={stock || ""}
          onChange={(e) => setStock(Number(e.target.value) || 0)}
          placeholder="Stock"
          className="h-10 px-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-sm tabular-nums"
        />
        <input
          type="number"
          min="0"
          value={minStock || ""}
          onChange={(e) => setMinStock(Number(e.target.value) || 0)}
          placeholder="Mín."
          className="h-10 px-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-sm tabular-nums"
        />
      </div>

      <AttributeEditor attributes={attributes} onChange={setAttributes} />

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 h-10 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-sm transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="flex-1 h-10 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Check className="w-4 h-4" />
          )}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

function AttributeEditor({
  attributes,
  onChange,
}: {
  attributes: Record<string, string>;
  onChange: (attrs: Record<string, string>) => void;
}) {
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");

  function add() {
    const k = key.trim();
    const v = value.trim();
    if (!k || !v) return;
    onChange({ ...attributes, [k]: v });
    setKey("");
    setValue("");
  }

  function remove(k: string) {
    const next = { ...attributes };
    delete next[k];
    onChange(next);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(attributes).map(([k, v]) => (
          <span
            key={k}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#C8A96A]/10 text-[#C8A96A] text-xs font-medium"
          >
            {k}: {v}
            <button
              type="button"
              onClick={() => remove(k)}
              className="hover:text-red-400"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
        <input
          type="text"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="Atributo (Talla)"
          className="h-9 px-2.5 rounded-md border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-xs"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Valor (26)"
          className="h-9 px-2.5 rounded-md border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-xs"
        />
        <button
          type="button"
          onClick={add}
          disabled={!key.trim() || !value.trim()}
          className="h-9 px-3 rounded-md bg-[#1F1F1F] text-[#8A8A8A] hover:text-white hover:bg-[#262626] text-xs transition-colors disabled:opacity-40"
        >
          +
        </button>
      </div>
    </div>
  );
}
