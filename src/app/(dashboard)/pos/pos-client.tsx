"use client";

import { useState, useMemo, useEffect, useTransition, useRef } from "react";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Loader2,
  X,
  Check,
  Banknote,
  CreditCard,
  ArrowRight,
  Package,
  AlertCircle,
  Receipt,
  Camera,
} from "lucide-react";
import { toast } from "sonner";
import { createSale } from "./actions";
import { QRScanner } from "@/components/scanner/qr-scanner";
import { formatMXN } from "@/lib/money";
import { formatVariantDescription } from "@/lib/sku";
import type { Category, PosProduct, CartItem } from "./types";

type Props = {
  products: PosProduct[];
  categories: Category[];
};

type PaymentMethod = "cash" | "card" | "transfer" | "other";

export function PosClient({ products, categories }: Props) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [pendingVariantProduct, setPendingVariantProduct] = useState<PosProduct | null>(null);
  const [lastSale, setLastSale] = useState<{
    folio: string;
    total: number;
    items: CartItem[];
    payment: { method: PaymentMethod; amount: number; cash_received?: number; change_given?: number };
  } | null>(null);
  const idempotencyRef = useRef<string>("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCategory && p.category_id !== activeCategory) return false;
      if (!q) return true;

      // Buscar en nombre, marca, categoría
      if (
        p.name.toLowerCase().includes(q) ||
        (p.brand_name ?? "").toLowerCase().includes(q) ||
        (p.category_name ?? "").toLowerCase().includes(q)
      ) {
        return true;
      }

      // Buscar en variantes (SKU, atributos)
      return p.variants.some((v) => {
        if (v.sku.toLowerCase().includes(q)) return true;
        return Object.entries(v.attributes).some(
          ([k, val]) =>
            k.toLowerCase().includes(q) ||
            String(val).toLowerCase().includes(q)
        );
      });
    });
  }, [products, search, activeCategory]);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.unit_price * item.quantity,
    0
  );
  const total = Math.max(0, subtotal - discount);
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  function handleScan(code: string) {
    // Buscar variante por SKU o barcode
    const q = code.toLowerCase().trim();
    for (const p of products) {
      for (const v of p.variants) {
        if (
          v.sku.toLowerCase() === q ||
          (v as { barcode?: string }).barcode?.toLowerCase() === q
        ) {
          if (v.available_stock > 0) {
            addToCart(p, v);
            return;
          } else {
            toast.error(`Sin stock: ${p.name}`);
            return;
          }
        }
      }
    }
    toast.error(`Producto no encontrado: ${code}`);
  }

  function addToCart(product: PosProduct, variant: PosProduct["variants"][number]) {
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
          product_id: product.id,
          product_name: product.name,
          variant_description: desc,
          sku: variant.sku,
          unit_price: Number(variant.price),
          unit_cost: 0,
          quantity: 1,
          available_stock: variant.available_stock,
        },
      ]);
    }
    toast.success(`Agregado: ${product.name}`, { duration: 1200 });
  }

  function updateQuantity(variantId: string, delta: number) {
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

  function removeFromCart(variantId: string) {
    setCart(cart.filter((c) => c.variant_id !== variantId));
  }

  function clearCart() {
    if (cart.length === 0) return;
    if (!confirm("¿Vaciar el carrito?")) return;
    setCart([]);
    setDiscount(0);
    setNotes("");
  }

  function openPayment() {
    if (cart.length === 0) return;
    idempotencyRef.current = crypto.randomUUID();
    setPaymentModalOpen(true);
  }

  function onSaleSuccess(sale: { folio: string; total: number }, payment: { method: PaymentMethod; amount: number; cash_received?: number; change_given?: number }) {
    setLastSale({
      folio: sale.folio,
      total: sale.total,
      items: cart,
      payment,
    });
    setCart([]);
    setDiscount(0);
    setNotes("");
    setPaymentModalOpen(false);
  }

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100dvh-3.5rem)] lg:h-dvh">
      {/* Panel izquierdo: productos */}
      <div className="flex-1 flex flex-col min-h-0 lg:border-r border-[#1F1F1F]">
        {/* Búsqueda */}
        <div className="p-4 border-b border-[#1F1F1F] bg-[#0A0A0A]">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre, SKU, talla, color, marca..."
                className="w-full h-12 pl-10 pr-4 rounded-lg border border-[#262626] bg-[#141414] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="h-12 px-4 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors flex items-center gap-2 shrink-0"
              aria-label="Escanear código"
            >
              <Camera className="w-4 h-4" />
              <span className="hidden sm:inline">Escanear</span>
            </button>
          </div>

          {/* Categorías */}
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
            <button
              type="button"
              onClick={() => setActiveCategory("")}
              className={`shrink-0 px-4 h-9 rounded-lg text-sm font-medium transition-colors ${
                activeCategory === ""
                  ? "bg-[#C8A96A] text-black"
                  : "bg-[#1F1F1F] text-[#8A8A8A] hover:text-white"
              }`}
            >
              TODOS
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveCategory(c.id)}
                className={`shrink-0 px-4 h-9 rounded-lg text-sm font-medium transition-colors uppercase ${
                  activeCategory === c.id
                    ? "bg-[#C8A96A] text-black"
                    : "bg-[#1F1F1F] text-[#8A8A8A] hover:text-white"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Grid de productos */}
        <div className="flex-1 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[#1F1F1F] flex items-center justify-center">
                <Package className="w-8 h-8 text-[#555]" />
              </div>
              <p className="text-sm text-[#8A8A8A]">
                {search || activeCategory
                  ? "No hay productos que coincidan"
                  : "No hay productos disponibles"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filtered.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onAdd={(v) => addToCart(p, v)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Panel derecho: carrito */}
      <div className="lg:w-[400px] xl:w-[440px] flex flex-col bg-[#0F0F0F] border-t lg:border-t-0 lg:border-l border-[#1F1F1F]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1F1F1F]">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-[#C8A96A]" />
            <h2 className="text-sm font-semibold text-white">
              Carrito {itemCount > 0 && `(${itemCount})`}
            </h2>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs text-[#666] hover:text-red-400 transition-colors"
            >
              Vaciar
            </button>
          )}
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {cart.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-[#1F1F1F] flex items-center justify-center">
                <ShoppingCart className="w-6 h-6 text-[#555]" />
              </div>
              <p className="text-sm text-[#666]">
                Toca un producto para agregarlo
              </p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.variant_id}
                className="p-3 rounded-lg bg-[#141414] border border-[#262626]"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white truncate">
                      {item.product_name}
                    </p>
                    <p className="text-xs text-[#666] truncate">
                      {item.variant_description || item.sku}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.variant_id)}
                    className="text-[#666] hover:text-red-400 transition-colors shrink-0"
                    aria-label="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.variant_id, -1)}
                      className="w-7 h-7 rounded-md bg-[#1F1F1F] text-white hover:bg-[#262626] flex items-center justify-center transition-colors"
                      aria-label="Menos"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-8 text-center text-sm text-white tabular-nums font-medium">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.variant_id, 1)}
                      className="w-7 h-7 rounded-md bg-[#1F1F1F] text-white hover:bg-[#262626] flex items-center justify-center transition-colors"
                      aria-label="Más"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-sm font-medium text-[#C8A96A] tabular-nums">
                    {formatMXN(item.unit_price * item.quantity)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer: totales + botón */}
        {cart.length > 0 && (
          <div className="p-4 border-t border-[#1F1F1F] space-y-3 bg-[#0F0F0F]">
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#8A8A8A] shrink-0">
                Descuento
              </label>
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
                className="flex-1 h-9 px-3 rounded-lg border border-[#262626] bg-[#141414] text-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
              />
              <span className="text-xs text-[#666]">MXN</span>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#8A8A8A]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatMXN(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-red-400">
                  <span>Descuento</span>
                  <span className="tabular-nums">-{formatMXN(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-white text-lg font-bold pt-2 border-t border-[#1F1F1F]">
                <span>Total</span>
                <span className="tabular-nums text-[#C8A96A]">
                  {formatMXN(total)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={openPayment}
              className="w-full h-12 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-semibold text-sm transition-colors flex items-center justify-center gap-2"
            >
              Cobrar {formatMXN(total)}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Modal de pago */}
      <QRScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleScan}
      />

      {pendingVariantProduct && (
        <VariantPickerModal
          product={pendingVariantProduct}
          variants={pendingVariantProduct.variants.filter((v) => v.available_stock > 0)}
          onPick={(v) => {
            addToCart(pendingVariantProduct, v);
            setPendingVariantProduct(null);
          }}
          onClose={() => setPendingVariantProduct(null)}
        />
      )}

      {paymentModalOpen && (
        <PaymentModal
          total={total}
          subtotal={subtotal}
          discount={discount}
          notes={notes}
          onNotesChange={setNotes}
          items={cart}
          idempotencyKey={idempotencyRef.current}
          onClose={() => setPaymentModalOpen(false)}
          onSuccess={onSaleSuccess}
        />
      )}

      {/* Modal de éxito con ticket */}
      {lastSale && (
        <SuccessModal sale={lastSale} onClose={() => setLastSale(null)} />
      )}
    </div>
  );
}

/* ============ PRODUCT CARD ============ */

function ProductCard({
  product,
  onAdd,
}: {
  product: PosProduct;
  onAdd: (variant: PosProduct["variants"][number]) => void;
}) {
  const [variantPickerOpen, setVariantPickerOpen] = useState(false);
  const variants = product.variants.filter((v) => v.available_stock > 0);

  if (variants.length === 0) {
    return (
      <div className="p-3 rounded-xl bg-[#141414] border border-[#262626] opacity-50">
        <div className="aspect-square rounded-lg bg-[#1F1F1F] flex items-center justify-center mb-2">
          <Package className="w-8 h-8 text-[#444]" />
        </div>
        <p className="text-sm font-medium text-white truncate">{product.name}</p>
        <p className="text-xs text-red-400 mt-1">Sin stock</p>
      </div>
    );
  }

  function handleClick() {
    if (variants.length === 1) {
      onAdd(variants[0]);
    } else {
      setVariantPickerOpen(true);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="text-left p-3 rounded-xl bg-[#141414] border border-[#262626] hover:border-[#C8A96A]/50 hover:bg-[#1A1A1A] transition-all group"
      >
        <div className="aspect-square rounded-lg bg-[#1F1F1F] flex items-center justify-center mb-2 relative overflow-hidden">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <Package className="w-10 h-10 text-[#444] group-hover:text-[#C8A96A]/50 transition-colors" />
          )}
          {variants.length > 1 && (
            <span className="absolute top-2 right-2 px-2 py-1 rounded-md bg-black/80 text-[10px] text-white font-medium">
              {variants.length}
            </span>
          )}
        </div>
        <p className="text-sm font-medium text-white truncate">{product.name}</p>
        {product.brand_name && (
          <p className="text-[10px] text-[#666] truncate">{product.brand_name}</p>
        )}
        <p className="text-sm font-bold text-[#C8A96A] tabular-nums mt-1">
          {formatMXN(product.min_price)}
        </p>
      </button>

      {variantPickerOpen && (
        <VariantPickerModal
          product={product}
          variants={variants}
          onPick={(v) => {
            onAdd(v);
            setVariantPickerOpen(false);
          }}
          onClose={() => setVariantPickerOpen(false)}
        />
      )}
    </>
  );
}

/* ============ VARIANT PICKER ============ */

function VariantPickerModal({
  product,
  variants,
  onPick,
  onClose,
}: {
  product: PosProduct;
  variants: PosProduct["variants"];
  onPick: (v: PosProduct["variants"][number]) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#141414] rounded-2xl border border-[#262626] shadow-2xl max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-white truncate">
              {product.name}
            </h3>
            <p className="text-xs text-[#8A8A8A]">Selecciona una variante</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#666] hover:text-white hover:bg-[#1F1F1F] transition-colors shrink-0"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-3 space-y-2">
          {variants.map((v) => {
            const desc = formatVariantDescription(v.attributes);
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => onPick(v)}
                className="w-full text-left p-3 rounded-lg bg-[#0A0A0A] border border-[#262626] hover:border-[#C8A96A]/50 hover:bg-[#1A1A1A] transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white truncate">
                      {desc || v.sku}
                    </p>
                    <p className="text-xs text-[#666] font-mono">{v.sku}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[#C8A96A] tabular-nums">
                      {formatMXN(Number(v.price))}
                    </p>
                    <p className="text-[10px] text-[#666]">
                      {v.available_stock} disponible(s)
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============ PAYMENT MODAL ============ */

function PaymentModal({
  total,
  subtotal,
  discount,
  notes,
  onNotesChange,
  items,
  idempotencyKey,
  onClose,
  onSuccess,
}: {
  total: number;
  subtotal: number;
  discount: number;
  notes: string;
  onNotesChange: (v: string) => void;
  items: CartItem[];
  idempotencyKey: string;
  onClose: () => void;
  onSuccess: (
    sale: { folio: string; total: number },
    payment: { method: PaymentMethod; amount: number; cash_received?: number; change_given?: number }
  ) => void;
}) {
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [reference, setReference] = useState("");
  const [isPending, startTransition] = useTransition();

  const change = method === "cash" ? Math.max(0, cashReceived - total) : 0;
  const insufficient = method === "cash" && cashReceived > 0 && cashReceived < total;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, isPending]);

  function handleConfirm() {
    if (method === "cash") {
      if (cashReceived <= 0) {
        toast.error("Ingresa el efectivo recibido");
        return;
      }
      if (cashReceived < total) {
        toast.error("El efectivo recibido es menor al total");
        return;
      }
    }

    startTransition(async () => {
      const payment: {
        method: PaymentMethod;
        amount: number;
        cash_received?: number;
        change_given?: number;
        reference?: string;
      } = {
        method,
        amount: total,
      };
      if (method === "cash") {
        payment.cash_received = cashReceived;
        payment.change_given = change;
      } else if (reference.trim()) {
        payment.reference = reference.trim();
      }

      const res = await createSale({
        items: items.map((i) => ({
          variant_id: i.variant_id,
          product_name: i.product_name,
          variant_description: i.variant_description,
          sku: i.sku,
          quantity: i.quantity,
          unit_price: i.unit_price,
          unit_cost: i.unit_cost,
        })),
        payments: [payment],
        customer_id: null,
        discount,
        notes,
        idempotency_key: idempotencyKey,
      });

      if (res?.error) {
        toast.error(res.error);
        return;
      }

      if (res?.sale) {
        toast.success(`Venta ${res.sale.folio} registrada`);
        onSuccess(
          { folio: res.sale.folio, total: res.sale.total },
          payment
        );
      }
    });
  }

  const quickBills = useMemo(() => {
    const bills = [50, 100, 200, 500, 1000];
    return bills.map((b) => Math.ceil(total / b) * b).filter((v, i, arr) => arr.indexOf(v) === i && v >= total);
  }, [total]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={() => !isPending && onClose()}
    >
      <div
        className="w-full sm:max-w-md bg-[#141414] rounded-t-2xl sm:rounded-2xl border border-[#262626] shadow-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
          <h3 className="text-lg font-semibold text-white">Cobrar</h3>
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

        <div className="overflow-y-auto p-5 space-y-4">
          {/* Resumen */}
          <div className="p-4 rounded-lg bg-[#0A0A0A] border border-[#262626] space-y-1.5 text-sm">
            <div className="flex justify-between text-[#8A8A8A]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatMXN(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-red-400">
                <span>Descuento</span>
                <span className="tabular-nums">-{formatMXN(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-white text-xl font-bold pt-2 border-t border-[#1F1F1F]">
              <span>Total</span>
              <span className="tabular-nums text-[#C8A96A]">
                {formatMXN(total)}
              </span>
            </div>
          </div>

          {/* Método de pago */}
          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-2 uppercase tracking-wider">
              Método de pago
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "cash", label: "Efectivo", icon: Banknote },
                  { id: "card", label: "Tarjeta", icon: CreditCard },
                  { id: "transfer", label: "Transferencia", icon: ArrowRight },
                  { id: "other", label: "Otro", icon: Receipt },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMethod(id)}
                  className={`h-12 rounded-lg border text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                    method === id
                      ? "bg-[#C8A96A] text-black border-[#C8A96A]"
                      : "bg-[#0A0A0A] text-[#8A8A8A] border-[#262626] hover:text-white hover:bg-[#1F1F1F]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Efectivo recibido */}
          {method === "cash" && (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#8A8A8A] uppercase tracking-wider">
                Efectivo recibido
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={cashReceived || ""}
                onChange={(e) => setCashReceived(Number(e.target.value) || 0)}
                placeholder="0.00"
                autoFocus
                className="w-full h-12 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white text-lg font-medium tabular-nums placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
              />
              <div className="flex flex-wrap gap-1.5">
                {quickBills.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setCashReceived(b)}
                    className="px-3 h-9 rounded-md bg-[#1F1F1F] text-xs text-[#8A8A8A] hover:text-white hover:bg-[#262626] tabular-nums transition-colors"
                  >
                    {formatMXN(b)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCashReceived(total)}
                  className="px-3 h-9 rounded-md bg-[#C8A96A]/10 text-xs text-[#C8A96A] hover:bg-[#C8A96A]/20 tabular-nums transition-colors font-medium"
                >
                  Exacto
                </button>
              </div>
              {insufficient && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  Falta {formatMXN(total - cashReceived)}
                </div>
              )}
              {cashReceived >= total && cashReceived > 0 && (
                <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/30">
                  <p className="text-xs text-green-400 uppercase tracking-wider font-medium mb-0.5">
                    Cambio
                  </p>
                  <p className="text-2xl font-bold text-green-400 tabular-nums">
                    {formatMXN(change)}
                  </p>
                </div>
              )}
            </div>
          )}

          {(method === "card" || method === "transfer" || method === "other") && (
            <div>
              <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                Referencia <span className="text-[#444] normal-case">(opcional)</span>
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Últimos 4 dígitos, folio..."
                className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
              />
            </div>
          )}

          {/* Notas */}
          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Notas <span className="text-[#444] normal-case">(opcional)</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              placeholder="Observaciones de la venta"
              className="w-full px-4 py-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] resize-none text-sm"
            />
          </div>
        </div>

        {/* Botones */}
        <div className="p-4 border-t border-[#262626] flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="flex-1 h-12 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-sm font-medium transition-colors disabled:opacity-40"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isPending || insufficient || (method === "cash" && cashReceived <= 0)}
            className="flex-1 h-12 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-40 disabled:cursor-not-allowed text-black font-semibold text-sm transition-colors flex items-center justify-center gap-2"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Procesando...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                Confirmar venta
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============ SUCCESS MODAL ============ */

function SuccessModal({
  sale,
  onClose,
}: {
  sale: {
    folio: string;
    total: number;
    items: CartItem[];
    payment: { method: PaymentMethod; amount: number; cash_received?: number; change_given?: number };
  };
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-[#141414] rounded-2xl border border-[#262626] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/10 flex items-center justify-center">
            <Check className="w-8 h-8 text-green-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-1">
            Venta exitosa
          </h3>
          <p className="text-xs text-[#8A8A8A] font-mono mb-4">
            Folio: {sale.folio}
          </p>
          <div className="p-4 rounded-lg bg-[#0A0A0A] border border-[#262626] mb-4">
            <p className="text-xs text-[#8A8A8A] uppercase tracking-wider mb-1">
              Total
            </p>
            <p className="text-3xl font-bold text-[#C8A96A] tabular-nums">
              {formatMXN(sale.total)}
            </p>
            {sale.payment.method === "cash" && sale.payment.change_given && sale.payment.change_given > 0 && (
              <div className="mt-3 pt-3 border-t border-[#262626]">
                <p className="text-xs text-[#8A8A8A] mb-0.5">Cambio</p>
                <p className="text-lg font-semibold text-green-400 tabular-nums">
                  {formatMXN(sale.payment.change_given)}
                </p>
              </div>
            )}
          </div>
        </div>
        <div className="p-4 border-t border-[#262626]">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors"
          >
            Nueva venta
          </button>
        </div>
      </div>
    </div>
  );
}
