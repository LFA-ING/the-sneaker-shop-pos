"use client";

import { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Power,
  PowerOff,
  Loader2,
  Package,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { ProductModal } from "./product-modal";
import { toggleProductActive, deleteProduct } from "./actions";

type Category = { id: string; name: string };
type Brand = { id: string; name: string };

type Product = {
  id: string;
  name: string;
  description: string | null;
  category_id: string | null;
  brand_id: string | null;
  is_active: boolean;
  created_at: string;
  category_name: string | null;
  brand_name: string | null;
  variant_count: number;
  total_stock: number;
  min_price: number | null;
  image_url: string | null;
};

type Props = {
  products: Product[];
  categories: Category[];
  brands: Brand[];
};

export function ProductsClient({ products, categories, brands }: Props) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter && p.category_id !== categoryFilter) return false;
      if (statusFilter === "active" && !p.is_active) return false;
      if (statusFilter === "inactive" && p.is_active) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          (p.description ?? "").toLowerCase().includes(q) ||
          (p.brand_name ?? "").toLowerCase().includes(q) ||
          (p.category_name ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, search, categoryFilter, statusFilter]);

  const activeCount = products.filter((p) => p.is_active).length;

  function openNew() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(p: Product) {
    setEditing(p);
    setModalOpen(true);
  }

  function handleToggle(p: Product) {
    setBusyId(p.id);
    startTransition(async () => {
      const result = await toggleProductActive(p.id, p.is_active);
      setBusyId(null);
      if (result?.error) toast.error(result.error);
      else toast.success(p.is_active ? "Producto desactivado" : "Producto activado");
    });
  }

  function handleDelete(p: Product) {
    if (!confirm(`¿Eliminar "${p.name}"? Esta acción no se puede deshacer.`)) {
      return;
    }
    setBusyId(p.id);
    startTransition(async () => {
      const result = await deleteProduct(p.id);
      setBusyId(null);
      if (result?.error) toast.error(result.error);
      else toast.success("Producto eliminado");
    });
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Productos
            </h1>
            <p className="text-sm text-[#8A8A8A] mt-1">
              {products.length} en total · {activeCount} activos
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Nuevo producto
          </button>
        </div>

        {/* Filtros */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2 mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto, marca, SKU..."
              className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#262626] bg-[#141414] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] transition-colors"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-11 px-4 rounded-lg border border-[#262626] bg-[#141414] text-white focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
          >
            <option value="">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "active" | "inactive")
            }
            className="h-11 px-4 rounded-lg border border-[#262626] bg-[#141414] text-white focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
          >
            <option value="all">Todos</option>
            <option value="active">Activos</option>
            <option value="inactive">Inactivos</option>
          </select>
        </div>

        {/* Lista */}
        {filtered.length === 0 ? (
          <EmptyState
            hasFilters={Boolean(search || categoryFilter || statusFilter !== "all")}
            onClear={() => {
              setSearch("");
              setCategoryFilter("");
              setStatusFilter("all");
            }}
            onCreate={openNew}
          />
        ) : (
          <div className="bg-[#141414] rounded-xl border border-[#262626] overflow-hidden">
            {/* Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#262626]">
                    <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Producto
                    </th>
                    <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Categoría
                    </th>
                    <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Variantes
                    </th>
                    <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Stock
                    </th>
                    <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Precio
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
                  {filtered.map((p) => {
                    const busy = busyId === p.id;
                    return (
                      <tr
                        key={p.id}
                        className="border-b border-[#1F1F1F] last:border-0 hover:bg-[#1A1A1A]/50 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <Link
                            href={`/productos/${p.id}`}
                            className="flex items-center gap-3 group"
                          >
                            <div className="w-10 h-10 rounded-lg bg-[#1F1F1F] flex items-center justify-center shrink-0 overflow-hidden">
                              {p.image_url ? (
                                <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                              ) : (
                                <Package className="w-5 h-5 text-[#666]" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-white group-hover:text-[#C8A96A] transition-colors truncate">
                                {p.name}
                              </p>
                              {p.brand_name && (
                                <p className="text-xs text-[#666]">
                                  {p.brand_name}
                                </p>
                              )}
                            </div>
                          </Link>
                        </td>
                        <td className="px-6 py-4 text-sm text-[#8A8A8A]">
                          {p.category_name ?? "—"}
                        </td>
                        <td className="px-6 py-4 text-sm text-[#8A8A8A] tabular-nums">
                          {p.variant_count}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`text-sm tabular-nums font-medium ${
                              p.total_stock === 0
                                ? "text-red-400"
                                : p.total_stock < 5
                                ? "text-yellow-400"
                                : "text-white"
                            }`}
                          >
                            {p.total_stock}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-white tabular-nums">
                          {p.min_price != null
                            ? `$${p.min_price.toLocaleString("es-MX", {
                                minimumFractionDigits: 0,
                              })}`
                            : "—"}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge active={p.is_active} />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              href={`/productos/${p.id}`}
                              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#666] hover:text-[#C8A96A] hover:bg-[#1F1F1F] transition-colors"
                              aria-label="Ver detalle"
                              title="Ver detalle"
                            >
                              <ArrowRight className="w-4 h-4" />
                            </Link>
                            <IconButton
                              onClick={() => openEdit(p)}
                              disabled={busy}
                              label="Editar"
                            >
                              <Pencil className="w-4 h-4" />
                            </IconButton>
                            <IconButton
                              onClick={() => handleToggle(p)}
                              disabled={busy}
                              label={p.is_active ? "Desactivar" : "Activar"}
                            >
                              {busy ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : p.is_active ? (
                                <PowerOff className="w-4 h-4" />
                              ) : (
                                <Power className="w-4 h-4" />
                              )}
                            </IconButton>
                            <IconButton
                              onClick={() => handleDelete(p)}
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

            {/* Mobile */}
            <div className="md:hidden divide-y divide-[#1F1F1F]">
              {filtered.map((p) => {
                const busy = busyId === p.id;
                return (
                  <Link
                    key={p.id}
                    href={`/productos/${p.id}`}
                    className="block p-4 hover:bg-[#1A1A1A]/50 transition-colors"
                  >
                    <div className="flex items-start gap-3 mb-2">
                      <div className="w-12 h-12 rounded-lg bg-[#1F1F1F] flex items-center justify-center shrink-0 overflow-hidden">
                        {p.image_url ? (
                          <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <Package className="w-6 h-6 text-[#666]" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-white truncate">
                            {p.name}
                          </p>
                          <StatusBadge active={p.is_active} />
                        </div>
                        {p.brand_name && (
                          <p className="text-xs text-[#666] mt-0.5">
                            {p.brand_name}
                          </p>
                        )}
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-[#8A8A8A]">
                          <span>{p.variant_count} variante(s)</span>
                          <span
                            className={
                              p.total_stock === 0
                                ? "text-red-400"
                                : p.total_stock < 5
                                ? "text-yellow-400"
                                : ""
                            }
                          >
                            Stock: {p.total_stock}
                          </span>
                          {p.min_price != null && (
                            <span className="text-[#C8A96A] tabular-nums">
                              ${p.min_price.toLocaleString("es-MX")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <ProductModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        categories={categories}
        brands={brands}
        product={editing}
      />
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider shrink-0 ${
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
      {active ? "Activo" : "Inactivo"}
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
  hasFilters,
  onClear,
  onCreate,
}: {
  hasFilters: boolean;
  onClear: () => void;
  onCreate: () => void;
}) {
  return (
    <div className="bg-[#141414] rounded-xl border border-[#262626] p-12 text-center">
      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[#C8A96A]/10 flex items-center justify-center">
        <Package className="w-8 h-8 text-[#C8A96A]" />
      </div>
      <h3 className="text-lg font-semibold text-white mb-1">
        {hasFilters ? "Sin resultados" : "Aún no hay productos"}
      </h3>
      <p className="text-sm text-[#8A8A8A] mb-6 max-w-sm mx-auto">
        {hasFilters
          ? "Prueba con otros filtros o término de búsqueda."
          : "Crea tu primer producto para comenzar a vender."}
      </p>
      {hasFilters ? (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-sm transition-colors"
        >
          Limpiar filtros
        </button>
      ) : (
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Crear primer producto
        </button>
      )}
    </div>
  );
}
