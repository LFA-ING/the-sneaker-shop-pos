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
  Users,
  Phone,
  MessageCircle,
  PackageCheck,
  CreditCard,
} from "lucide-react";
import { toast } from "sonner";
import { CustomerModal } from "./customer-modal";
import { toggleCustomerActive, deleteCustomer } from "./actions";
import { buildTelUrl, buildWhatsAppUrl, formatPhoneDisplay } from "@/lib/phone";
import { formatMXN } from "@/lib/money";

type Customer = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  layaways_active: number;
  layaway_balance: number;
  credits_active: number;
  credit_balance: number;
};

type Props = {
  customers: Customer[];
};

export function CustomersClient({ customers }: Props) {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        (c.phone ?? "").toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q)
    );
  }, [customers, search]);

  const activeCount = customers.filter((c) => c.is_active).length;

  function openNew() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(c: Customer) {
    setEditing(c);
    setModalOpen(true);
  }

  function handleToggle(c: Customer) {
    setBusyId(c.id);
    startTransition(async () => {
      const res = await toggleCustomerActive(c.id, c.is_active);
      setBusyId(null);
      if (res?.error) toast.error(res.error);
      else toast.success(c.is_active ? "Cliente desactivado" : "Cliente activado");
    });
  }

  function handleDelete(c: Customer) {
    if (!confirm(`¿Eliminar a "${c.full_name}"?`)) return;
    setBusyId(c.id);
    startTransition(async () => {
      const res = await deleteCustomer(c.id);
      setBusyId(null);
      if (res?.error) toast.error(res.error);
      else toast.success("Cliente eliminado");
    });
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Clientes</h1>
            <p className="text-sm text-[#8A8A8A] mt-1">
              {customers.length} en total · {activeCount} activos
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Nuevo cliente
          </button>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, teléfono o correo..."
            className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#262626] bg-[#141414] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            hasSearch={search.length > 0}
            onClear={() => setSearch("")}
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
                      Cliente
                    </th>
                    <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Teléfono
                    </th>
                    <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Apartados
                    </th>
                    <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-6 py-3">
                      Créditos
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
                    const waUrl = buildWhatsAppUrl(
                      c.phone,
                      `Hola ${c.full_name.split(" ")[0]}, te contactamos de THE SNEAKER SHOP.`
                    );
                    const telUrl = buildTelUrl(c.phone);
                    return (
                      <tr
                        key={c.id}
                        className="border-b border-[#1F1F1F] last:border-0 hover:bg-[#1A1A1A]/50 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <p className="text-sm font-medium text-white">
                            {c.full_name}
                          </p>
                          {c.email && (
                            <p className="text-xs text-[#666]">{c.email}</p>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-[#8A8A8A] tabular-nums">
                          {c.phone ? formatPhoneDisplay(c.phone) : "—"}
                        </td>
                        <td className="px-6 py-4">
                          {c.layaways_active > 0 ? (
                            <div>
                              <p className="text-sm text-white tabular-nums">
                                {c.layaways_active}
                              </p>
                              <p className="text-xs text-[#C8A96A] tabular-nums">
                                {formatMXN(c.layaway_balance)}
                              </p>
                            </div>
                          ) : (
                            <span className="text-sm text-[#444]">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {c.credits_active > 0 ? (
                            <div>
                              <p className="text-sm text-white tabular-nums">
                                {c.credits_active}
                              </p>
                              <p className="text-xs text-[#C8A96A] tabular-nums">
                                {formatMXN(c.credit_balance)}
                              </p>
                            </div>
                          ) : (
                            <span className="text-sm text-[#444]">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge active={c.is_active} />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-1">
                            {telUrl && (
                              <a
                                href={telUrl}
                                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#666] hover:text-green-400 hover:bg-green-500/10 transition-colors"
                                aria-label="Llamar"
                                title="Llamar"
                              >
                                <Phone className="w-4 h-4" />
                              </a>
                            )}
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#666] hover:text-[#25D366] hover:bg-[#25D366]/10 transition-colors"
                                aria-label="WhatsApp"
                                title="WhatsApp"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                            )}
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

            {/* Mobile */}
            <div className="md:hidden divide-y divide-[#1F1F1F]">
              {filtered.map((c) => {
                const busy = busyId === c.id;
                const waUrl = buildWhatsAppUrl(
                  c.phone,
                  `Hola ${c.full_name.split(" ")[0]}, te contactamos de THE SNEAKER SHOP.`
                );
                const telUrl = buildTelUrl(c.phone);
                const hasPending =
                  c.layaways_active + c.credits_active > 0;
                return (
                  <div key={c.id} className="p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white truncate">
                          {c.full_name}
                        </p>
                        {c.phone && (
                          <p className="text-xs text-[#8A8A8A] tabular-nums mt-0.5">
                            {formatPhoneDisplay(c.phone)}
                          </p>
                        )}
                      </div>
                      <StatusBadge active={c.is_active} />
                    </div>

                    {hasPending && (
                      <div className="flex items-center gap-3 mb-3 text-xs">
                        {c.layaways_active > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#C8A96A]/10 text-[#C8A96A]">
                            <PackageCheck className="w-3 h-3" />
                            {formatMXN(c.layaway_balance)}
                          </span>
                        )}
                        {c.credits_active > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#C8A96A]/10 text-[#C8A96A]">
                            <CreditCard className="w-3 h-3" />
                            {formatMXN(c.credit_balance)}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-1.5">
                      {telUrl && (
                        <a
                          href={telUrl}
                          className="w-10 h-10 rounded-lg border border-[#262626] flex items-center justify-center text-[#8A8A8A] hover:text-green-400 hover:border-green-500/30 hover:bg-green-500/10 transition-colors"
                          aria-label="Llamar"
                        >
                          <Phone className="w-4 h-4" />
                        </a>
                      )}
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-10 h-10 rounded-lg border border-[#262626] flex items-center justify-center text-[#8A8A8A] hover:text-[#25D366] hover:border-[#25D366]/30 hover:bg-[#25D366]/10 transition-colors"
                          aria-label="WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        disabled={busy}
                        className="flex-1 h-10 rounded-lg border border-[#262626] text-xs text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggle(c)}
                        disabled={busy}
                        className="w-10 h-10 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] transition-colors flex items-center justify-center"
                        aria-label={c.is_active ? "Desactivar" : "Activar"}
                      >
                        {busy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : c.is_active ? (
                          <PowerOff className="w-3.5 h-3.5" />
                        ) : (
                          <Power className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        disabled={busy}
                        className="w-10 h-10 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/10 transition-colors flex items-center justify-center"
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

      <CustomerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        customer={editing}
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
        <Users className="w-8 h-8 text-[#C8A96A]" />
      </div>
      <h3 className="text-lg font-semibold text-white mb-1">
        {hasSearch ? "Sin resultados" : "Aún no hay clientes"}
      </h3>
      <p className="text-sm text-[#8A8A8A] mb-6 max-w-sm mx-auto">
        {hasSearch
          ? "Prueba con otro término."
          : "Registra a tu primer cliente para apartados y créditos."}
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
          Crear primer cliente
        </button>
      )}
    </div>
  );
}
