"use client";

import { useState, useEffect, useTransition } from "react";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";
import {
  VariantsEditor,
  type VariantDraft,
} from "@/components/products/variants-editor";
import { createProduct, updateProduct } from "./actions";

type Category = { id: string; name: string };
type Brand = { id: string; name: string };

type Props = {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  brands: Brand[];
  product?: {
    id: string;
    name: string;
    description: string | null;
    category_id: string | null;
    brand_id: string | null;
  } | null;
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

export function ProductModal({
  open,
  onClose,
  categories,
  brands,
  product,
}: Props) {
  const isEdit = Boolean(product);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [variants, setVariants] = useState<VariantDraft[]>([newVariant()]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (open) {
      setName(product?.name ?? "");
      setDescription(product?.description ?? "");
      setCategoryId(product?.category_id ?? "");
      setBrandId(product?.brand_id ?? "");
      setVariants([newVariant()]);
      setError(null);
    }
  }, [open, product]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function handleSubmit(formData: FormData) {
    setError(null);
    if (variants.length === 0) {
      setError("Debes agregar al menos una variante");
      return;
    }
    if (variants.some((v) => !v.sku.trim())) {
      setError("Todas las variantes deben tener SKU");
      return;
    }
    formData.set("variants", JSON.stringify(variants));

    startTransition(async () => {
      const result = isEdit
        ? await updateProduct(product!.id, formData)
        : await createProduct(formData);

      if (result && "error" in result && result.error) {
        setError(result.error);
        return;
      }

      toast.success(isEdit ? "Producto actualizado" : "Producto creado");
      onClose();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start sm:items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#141414] rounded-2xl border border-[#262626] shadow-2xl my-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#262626] sticky top-0 bg-[#141414] rounded-t-2xl z-10">
          <h2 className="text-lg font-semibold text-white">
            {isEdit ? "Editar producto" : "Nuevo producto"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#666] hover:text-white hover:bg-[#1F1F1F] transition-colors"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form action={handleSubmit} className="p-6 space-y-5">
          {/* Nombre */}
          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Nombre *
            </label>
            <input
              name="name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Nike Air Force 1"
              className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] transition-colors"
            />
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Descripción <span className="text-[#444] normal-case">(opcional)</span>
            </label>
            <textarea
              name="description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descripción breve"
              className="w-full px-4 py-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] transition-colors resize-none"
            />
          </div>

          {/* Categoría / Marca */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                Categoría
              </label>
              <select
                name="category_id"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] transition-colors"
              >
                <option value="">Sin categoría</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                Marca
              </label>
              <select
                name="brand_id"
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] transition-colors"
              >
                <option value="">Sin marca</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Variantes (solo en creación; edición se hace en detalle) */}
          {!isEdit && (
            <VariantsEditor variants={variants} onChange={setVariants} />
          )}

          {isEdit && (
            <div className="p-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-xs text-[#8A8A8A]">
              Las variantes se administran desde el detalle del producto.
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-sm font-medium transition-colors"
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
                  Guardando...
                </>
              ) : (
                <>{isEdit ? "Guardar cambios" : "Crear producto"}</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
