"use client";

import { useState, useMemo, useTransition } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Power,
  PowerOff,
  Loader2,
  Tags,
} from "lucide-react";
import { toast } from "sonner";
import { CategoryModal } from "./category-modal";
import { toggleCategoryActive, deleteCategory } from "./actions";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  product_count: number;
};

type Props = {
  categories: Category[];
};

export function CategoriesClient({ categories }: Props) {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.description ?? "").toLowerCase().includes(q)
    );
  }, [categories, search]);

  const activeCount = categories.filter((c) => c.is_active).length;

  function openNew() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(c: Category) {
    setEditing(c);
    setModalOpen(true);
  }

  function handleToggle(c: Category) {
    setBusyId(c.id);
    startTransition(async () => {
      const result = await toggleCategoryActive(c.id, c.is_active);
      setBusyId(null);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(c.is_active ? "Categoría desactivada" : "Categoría activada");
      }
    });
  }

  function handleDelete(c: Category) {
    if (!confirm(`¿Eliminar la categoría "${c.name}"? Esta acción no se puede deshacer.`)) {
      return;
    }
    setBusyId(c.id);
    startTransition(async () => {
      const result = await deleteCategory(c.id);
      setBusyId(null);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Categoría eliminada");
      }
    });
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Categorías
            </h1>
            <p className="text-sm text-[#8A8A8A] mt-1">
              {categories.length} en total · {activeCount} activas
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Nueva categoría
          </button>
        </div>

        {/* Búsqueda */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar categoría..."
            className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#262626] bg-[#141414] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] transition-colors"
          />
        </div>

        {/* Lista */}
        {filtered.length === 0 ? (
          <EmptyState
            hasSearch={search.length > 0}
            onClear={() => setSearch("")}
            onCreate={openNew}
          />
        ) : (
          <div className="bg-[#141414] rounded-xl border border-[#262626] overflow-hidden">
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#262626]">
                    <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Nombre
                    </th>
                    <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Slug
                    </th>
                    <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Productos
                    </th>
                    <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Estado
                    </th>
                    <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => {
                    const busy = busyId === c.id;
                    return (
                      <tr
                        key={c.id}
                        className="border-b border-[#1F1F1F] last:border-0 hover:bg-[#1A1A1A]/50 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <p className="text-sm font-medium text-white">
                            {c.name}
                          </p>
                          {c.description && (
                            <p className="text-xs text-[#666] mt-0.5 line-clamp-1">
                              {c.description}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <code className="text-xs text-[#C8A96A] font-mono">
                            {c.slug}
                          </code>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-[#8A8A8A] tabular-nums">
                            {c.product_count}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge active={c.is_active} />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <IconButton
                              onClick={() => openEdit(c)}
                              disabled={busy}
                              label="Editar"
                            >
                              <Pencil className="w-4 h-4" />
                            </IconButton>
                            <IconButton
                              onClick={() => handleToggle(c)}
                              disabled={busy}
                              label={c.is_active ? "Desactivar" : "Activar"}
                            >
                              {busy ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : c.is_active ? (
                                <PowerOff className="w-4 h-4" />
                              ) : (
                                <Power className="w-4 h-4" />
                              )}
                            </IconButton>
                            <IconButton
                              onClick={() => handleDelete(c)}
                              disabled={busy}
                              label="Eliminar"
                              variant="danger"
                            >
                              <Trash2 className="w-4 h-4" />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-[#1F1F1F]">
              {filtered.map((c) => {
                const busy = busyId === c.id;
                return (
                  <div key={c.id} className="p-4">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white truncate">
                          {c.name}
                        </p>
                        <code className="text-[11px] text-[#C8A96A] font-mono">
                          {c.slug}
                        </code>
                      </div>
                      <StatusBadge active={c.is_active} />
                    </div>
                    {c.description && (
                      <p className="text-xs text-[#666] mb-2 line-clamp-2">
                        {c.description}
                      </p>
                    )}
                    <p className="text-[11px] text-[#555] mb-3">
                      {c.product_count} producto(s)
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        disabled={busy}
                        className="flex-1 h-9 rounded-lg border border-[#262626] text-xs text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggle(c)}
                        disabled={busy}
                        className="flex-1 h-9 rounded-lg border border-[#262626] text-xs text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] transition-colors flex items-center justify-center gap-1.5"
                      >
                        {busy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : c.is_active ? (
                          <PowerOff className="w-3.5 h-3.5" />
                        ) : (
                          <Power className="w-3.5 h-3.5" />
                        )}
                        {c.is_active ? "Desactivar" : "Activar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        disabled={busy}
                        className="w-9 h-9 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/10 transition-colors flex items-center justify-center"
                        aria-label="Eliminar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <CategoryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        category={editing}
      />
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider ${
        active
          ? "bg-green-500/10 text-green-400"
          : "bg-[#1F1F1F] text-[#666]"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          active ? "bg-green-400" : "bg-[#555]"
        }`}
      />
      {active ? "Activa" : "Inactiva"}
    </span>
  );
}

function IconButton({
  children,
  onClick,
  disabled,
  label,
  variant = "default",
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  label: string;
  variant?: "default" | "danger";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors disabled:opacity-40 ${
        variant === "danger"
          ? "text-[#666] hover:text-red-400 hover:bg-red-500/10"
          : "text-[#666] hover:text-[#C8A96A] hover:bg-[#1F1F1F]"
      }`}
    >
      {children}
    </button>
  );
}

function EmptyState({
  hasSearch,
  onClear,
  onCreate,
}: {
  hasSearch: boolean;
  onClear: () => void;
  onCreate: () => void;
}) {
  return (
    <div className="bg-[#141414] rounded-xl border border-[#262626] p-12 text-center">
      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[#C8A96A]/10 flex items-center justify-center">
        <Tags className="w-8 h-8 text-[#C8A96A]" />
      </div>
      <h3 className="text-lg font-semibold text-white mb-1">
        {hasSearch ? "Sin resultados" : "Aún no hay categorías"}
      </h3>
      <p className="text-sm text-[#8A8A8A] mb-6 max-w-sm mx-auto">
        {hasSearch
          ? "Prueba con otro término de búsqueda."
          : "Crea tu primera categoría para organizar tu catálogo de productos."}
      </p>
      {hasSearch ? (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-sm transition-colors"
        >
          Limpiar búsqueda
        </button>
      ) : (
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Crear primera categoría
        </button>
      )}
    </div>
  );
}
