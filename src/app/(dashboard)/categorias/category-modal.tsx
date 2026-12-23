"use client";

import { useState, useEffect, useTransition } from "react";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { createCategory, updateCategory } from "./actions";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
};

type Props = {
  open: boolean;
  onClose: () => void;
  category?: Category | null;
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

export function CategoryModal({ open, onClose, category }: Props) {
  const isEdit = Boolean(category);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (open) {
      setName(category?.name ?? "");
      setSlug(category?.slug ?? "");
      setDescription(category?.description ?? "");
      setSlugTouched(Boolean(category));
      setError(null);
    }
  }, [open, category]);

  useEffect(() => {
    if (!slugTouched && name) {
      setSlug(slugify(name));
    }
  }, [name, slugTouched]);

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
    startTransition(async () => {
      const result = isEdit
        ? await updateCategory(category!.id, formData)
        : await createCategory(formData);

      if (result && "error" in result && result.error) {
        setError(result.error);
        return;
      }

      toast.success(isEdit ? "Categoría actualizada" : "Categoría creada");
      onClose();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#141414] rounded-2xl border border-[#262626] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#262626]">
          <h2 className="text-lg font-semibold text-white">
            {isEdit ? "Editar categoría" : "Nueva categoría"}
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

        <form action={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="cat-name"
              className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider"
            >
              Nombre
            </label>
            <input
              id="cat-name"
              name="name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Sneakers"
              className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="cat-slug"
              className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider"
            >
              Slug
            </label>
            <input
              id="cat-slug"
              name="slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugTouched(true);
              }}
              placeholder="sneakers"
              className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] transition-colors font-mono text-sm"
            />
            <p className="text-[10px] text-[#555] mt-1">
              Se usa en URLs. Solo minúsculas, números y guiones.
            </p>
          </div>

          <div>
            <label
              htmlFor="cat-desc"
              className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider"
            >
              Descripción <span className="text-[#444] normal-case">(opcional)</span>
            </label>
            <textarea
              id="cat-desc"
              name="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descripción breve de la categoría"
              className="w-full px-4 py-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] transition-colors resize-none"
            />
          </div>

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
                <>{isEdit ? "Guardar cambios" : "Crear categoría"}</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
