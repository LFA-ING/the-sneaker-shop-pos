"use client";

import { useState } from "react";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { generateSkuAction } from "@/app/(dashboard)/productos/actions";

export type VariantDraft = {
  tempId: string;
  sku: string;
  price: number;
  cost: number;
  stock: number;
  min_stock: number;
  attributes: Record<string, string>;
};

type Props = {
  variants: VariantDraft[];
  onChange: (variants: VariantDraft[]) => void;
};

function newVariant(): VariantDraft {
  return {
    tempId: crypto.randomUUID(),
    sku: "",
    price: 0,
    cost: 0,
    stock: 0,
    min_stock: 0,
    attributes: {},
  };
}

export function VariantsEditor({ variants, onChange }: Props) {
  const [busySkuId, setBusySkuId] = useState<string | null>(null);

  function update(index: number, patch: Partial<VariantDraft>) {
    onChange(
      variants.map((v, i) => (i === index ? { ...v, ...patch } : v))
    );
  }

  function add() {
    onChange([...variants, newVariant()]);
  }

  function remove(index: number) {
    onChange(variants.filter((_, i) => i !== index));
  }

  function addAttribute(index: number, key: string, value: string) {
    const v = variants[index];
    update(index, { attributes: { ...v.attributes, [key]: value } });
  }

  function removeAttribute(index: number, key: string) {
    const v = variants[index];
    const next = { ...v.attributes };
    delete next[key];
    update(index, { attributes: next });
  }

  async function autoSku(index: number) {
    setBusySkuId(variants[index].tempId);
    const res = await generateSkuAction();
    setBusySkuId(null);
    if ("sku" in res && res.sku) {
      update(index, { sku: res.sku });
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium text-[#8A8A8A] uppercase tracking-wider">
          Variantes ({variants.length})
        </label>
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1.5 text-xs text-[#C8A96A] hover:text-[#E5D3A8] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Agregar variante
        </button>
      </div>

      {variants.length === 0 && (
        <div className="p-4 rounded-lg border border-dashed border-[#262626] text-center text-xs text-[#666]">
          Agrega al menos una variante (aunque el producto no tenga talla/color).
        </div>
      )}

      {variants.map((v, idx) => (
        <div
          key={v.tempId}
          className="p-4 rounded-lg bg-[#0A0A0A] border border-[#262626] space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#8A8A8A] font-medium">
              Variante #{idx + 1}
            </span>
            {variants.length > 1 && (
              <button
                type="button"
                onClick={() => remove(idx)}
                className="text-[#666] hover:text-red-400 transition-colors"
                aria-label="Eliminar variante"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* SKU */}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
            <div>
              <label className="block text-[10px] text-[#666] mb-1 uppercase tracking-wider">
                SKU *
              </label>
              <input
                type="text"
                value={v.sku}
                onChange={(e) => update(idx, { sku: e.target.value.toUpperCase() })}
                placeholder="1025"
                className="w-full h-10 px-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] font-mono text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => autoSku(idx)}
              disabled={busySkuId === v.tempId}
              className="self-end h-10 px-3 rounded-lg border border-[#262626] text-[#C8A96A] hover:bg-[#1F1F1F] text-xs font-medium transition-colors inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {busySkuId === v.tempId ? "..." : "Auto"}
            </button>
          </div>

          {/* Precio / Costo / Stock / Mín */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className="block text-[10px] text-[#666] mb-1 uppercase tracking-wider">
                Precio *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={v.price || ""}
                onChange={(e) => update(idx, { price: Number(e.target.value) || 0 })}
                placeholder="0"
                className="w-full h-10 px-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#666] mb-1 uppercase tracking-wider">
                Costo
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={v.cost || ""}
                onChange={(e) => update(idx, { cost: Number(e.target.value) || 0 })}
                placeholder="0"
                className="w-full h-10 px-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#666] mb-1 uppercase tracking-wider">
                Stock
              </label>
              <input
                type="number"
                min="0"
                value={v.stock || ""}
                onChange={(e) => update(idx, { stock: Number(e.target.value) || 0 })}
                placeholder="0"
                className="w-full h-10 px-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#666] mb-1 uppercase tracking-wider">
                Mín.
              </label>
              <input
                type="number"
                min="0"
                value={v.min_stock || ""}
                onChange={(e) => update(idx, { min_stock: Number(e.target.value) || 0 })}
                placeholder="0"
                className="w-full h-10 px-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-sm tabular-nums"
              />
            </div>
          </div>

          {/* Atributos */}
          <div>
            <label className="block text-[10px] text-[#666] mb-1 uppercase tracking-wider">
              Atributos (opcional)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {Object.entries(v.attributes).map(([k, val]) => (
                <span
                  key={k}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#C8A96A]/10 text-[#C8A96A] text-[11px] font-medium"
                >
                  {k}: {val}
                  <button
                    type="button"
                    onClick={() => removeAttribute(idx, k)}
                    className="hover:text-red-400"
                    aria-label="Quitar atributo"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <AttributeInput
              onAdd={(k, val) => addAttribute(idx, k, val)}
              existingKeys={Object.keys(v.attributes)}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function AttributeInput({
  onAdd,
  existingKeys,
}: {
  onAdd: (key: string, value: string) => void;
  existingKeys: string[];
}) {
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");

  function handleAdd() {
    const k = key.trim();
    const v = value.trim();
    if (!k || !v) return;
    if (existingKeys.includes(k)) return;
    onAdd(k, v);
    setKey("");
    setValue("");
  }

  return (
    <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
      <input
        type="text"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        placeholder="Talla"
        className="h-9 px-2.5 rounded-md border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-xs"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="26"
        className="h-9 px-2.5 rounded-md border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-xs"
      />
      <button
        type="button"
        onClick={handleAdd}
        disabled={!key.trim() || !value.trim()}
        className="h-9 px-3 rounded-md bg-[#1F1F1F] text-[#8A8A8A] hover:text-white hover:bg-[#262626] text-xs transition-colors disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}
