"use client";

import { useState, useTransition } from "react";
import {
  BarChart3,
  DollarSign,
  TrendingUp,
  Package,
  CreditCard,
  PackageCheck,
  Calendar,
  Loader2,
  Download,
  AlertTriangle,
  ShoppingBag,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, HeadingLevel, AlignmentType, WidthType } from "docx";
import { formatMXN } from "@/lib/money";
import {
  getSalesReport,
  getInventoryReport,
  getLayawaysReport,
  getCreditsReport,
} from "./actions";
import type { ReportPeriod } from "@/lib/report-dates";

type SalesReport = Awaited<ReturnType<typeof getSalesReport>>;
type InventoryReport = Awaited<ReturnType<typeof getInventoryReport>>;
type LayawaysReport = Awaited<ReturnType<typeof getLayawaysReport>>;
type CreditsReport = Awaited<ReturnType<typeof getCreditsReport>>;

type Props = {
  initialSales: SalesReport;
  initialInventory: InventoryReport;
  initialLayaways: LayawaysReport;
  initialCredits: CreditsReport;
};

type Tab = "sales" | "inventory" | "layaways" | "credits";

export function ReportsClient({
  initialSales,
  initialInventory,
  initialLayaways,
  initialCredits,
}: Props) {
  const [tab, setTab] = useState<Tab>("sales");
  const [period, setPeriod] = useState<ReportPeriod>("today");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [sales, setSales] = useState(initialSales);
  const [inventory, setInventory] = useState(initialInventory);
  const [layaways, setLayaways] = useState(initialLayaways);
  const [credits, setCredits] = useState(initialCredits);
  const [isPending, startTransition] = useTransition();

  function handlePeriodChange(newPeriod: ReportPeriod) {
    setPeriod(newPeriod);
    if (newPeriod !== "custom") {
      startTransition(async () => {
        const [s, l, c] = await Promise.all([
          getSalesReport(newPeriod),
          getLayawaysReport(newPeriod),
          getCreditsReport(newPeriod),
        ]);
        setSales(s);
        setLayaways(l);
        setCredits(c);
      });
    }
  }

  function applyCustom() {
    if (!customStart || !customEnd) {
      toast.error("Selecciona ambas fechas");
      return;
    }
    startTransition(async () => {
      const [s, l, c] = await Promise.all([
        getSalesReport("custom", customStart, customEnd),
        getLayawaysReport("custom", customStart, customEnd),
        getCreditsReport("custom", customStart, customEnd),
      ]);
      setSales(s);
      setLayaways(l);
      setCredits(c);
    });
  }

  function refreshInventory() {
    startTransition(async () => {
      const inv = await getInventoryReport();
      setInventory(inv);
    });
  }

  function exportCSV(filename: string, rows: string[][]) {
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Archivo exportado");
  }

  function exportSalesExcel() {
    const wb = XLSX.utils.book_new();

    const summarySheet = XLSX.utils.aoa_to_sheet([
      ["REPORTE DE VENTAS", ""],
      ["Periodo", period === "custom" ? `${customStart} a ${customEnd}` : period],
      ["Generado", new Date().toLocaleString("es-MX")],
      ["", ""],
      ["Métricas", ""],
      ["Ventas totales", sales.summary.salesCount],
      ["Ingresos", sales.summary.totalRevenue],
      ["Costo total", sales.summary.totalCost],
      ["Ganancia estimada", sales.summary.totalProfit],
      ["Descuentos", sales.summary.totalDiscount],
      ["Productos vendidos", sales.summary.totalItems],
      ["Ticket promedio", sales.summary.averageTicket],
      ["", ""],
      ["Métodos de pago", ""],
      ["Efectivo", sales.byMethod.cash ?? 0],
      ["Tarjeta", sales.byMethod.card ?? 0],
      ["Transferencia", sales.byMethod.transfer ?? 0],
      ["Otro", sales.byMethod.other ?? 0],
    ]);
    XLSX.utils.book_append_sheet(wb, summarySheet, "Resumen");

    const productsSheet = XLSX.utils.aoa_to_sheet([
      ["Producto", "SKU", "Cantidad vendida", "Ingresos", "Costo", "Ganancia"],
      ...sales.topProducts.map((p) => [
        p.name,
        p.sku,
        p.qty,
        p.revenue,
        p.cost,
        p.revenue - p.cost,
      ]),
    ]);
    XLSX.utils.book_append_sheet(wb, productsSheet, "Top Productos");

    const salesSheet = XLSX.utils.aoa_to_sheet([
      ["Folio", "Fecha", "Total"],
      ...sales.sales.map((s) => [
        s.folio,
        new Date(s.created_at).toLocaleString("es-MX"),
        s.total,
      ]),
    ]);
    XLSX.utils.book_append_sheet(wb, salesSheet, "Ventas");

    XLSX.writeFile(wb, `ventas-${period}-${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success("Excel exportado");
  }

  async function exportSalesWord() {
    const doc = new Document({
      sections: [
        {
          properties: {},
          children: [
            new Paragraph({
              text: "THE SNEAKER SHOP",
              heading: HeadingLevel.HEADING_1,
              alignment: AlignmentType.CENTER,
            }),
            new Paragraph({
              text: "Reporte de Ventas",
              heading: HeadingLevel.HEADING_2,
              alignment: AlignmentType.CENTER,
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: `Periodo: ${period === "custom" ? `${customStart} a ${customEnd}` : period}`,
                  bold: true,
                }),
              ],
            }),
            new Paragraph({
              text: `Generado: ${new Date().toLocaleString("es-MX")}`,
            }),
            new Paragraph({ text: "" }),
            new Paragraph({
              text: "Resumen",
              heading: HeadingLevel.HEADING_2,
            }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                ["Métrica", "Valor"],
                ["Ventas totales", String(sales.summary.salesCount)],
                ["Ingresos", formatMXN(sales.summary.totalRevenue)],
                ["Costo total", formatMXN(sales.summary.totalCost)],
                ["Ganancia estimada", formatMXN(sales.summary.totalProfit)],
                ["Ticket promedio", formatMXN(sales.summary.averageTicket)],
                ["Productos vendidos", String(sales.summary.totalItems)],
              ].map(
                ([label, value]) =>
                  new TableRow({
                    children: [
                      new TableCell({ children: [new Paragraph({ text: label })] }),
                      new TableCell({ children: [new Paragraph({ text: value })] }),
                    ],
                  })
              ),
            }),
            new Paragraph({ text: "" }),
            new Paragraph({
              text: "Métodos de pago",
              heading: HeadingLevel.HEADING_2,
            }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                ["Método", "Importe"],
                ["Efectivo", formatMXN(sales.byMethod.cash ?? 0)],
                ["Tarjeta", formatMXN(sales.byMethod.card ?? 0)],
                ["Transferencia", formatMXN(sales.byMethod.transfer ?? 0)],
                ["Otro", formatMXN(sales.byMethod.other ?? 0)],
              ].map(
                ([label, value]) =>
                  new TableRow({
                    children: [
                      new TableCell({ children: [new Paragraph({ text: label })] }),
                      new TableCell({ children: [new Paragraph({ text: value })] }),
                    ],
                  })
              ),
            }),
            new Paragraph({ text: "" }),
            new Paragraph({
              text: "Top Productos",
              heading: HeadingLevel.HEADING_2,
            }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                ["Producto", "SKU", "Cantidad", "Ingresos"],
                ...sales.topProducts.map((p) => [
                  p.name,
                  p.sku,
                  String(p.qty),
                  formatMXN(p.revenue),
                ]),
              ].map(
                (row) =>
                  new TableRow({
                    children: row.map(
                      (cell) =>
                        new TableCell({ children: [new Paragraph({ text: cell })] })
                    ),
                  })
              ),
            }),
          ],
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reporte-ventas-${period}-${new Date().toISOString().slice(0, 10)}.docx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Word exportado");
  }

  function exportSalesCSV() {
    const rows = [
      ["Folio", "Fecha", "Total"],
      ...sales.sales.map((s) => [
        s.folio,
        new Date(s.created_at).toLocaleString("es-MX"),
        s.total.toString(),
      ]),
    ];
    exportCSV(`ventas-${period}-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  }

  function exportInventoryCSV() {
    const rows = [
      ["SKU", "Producto", "Stock", "Stock mínimo"],
      ...inventory.lowStockItems.map((i) => [
        i.sku,
        i.product_name,
        i.stock.toString(),
        i.min_stock.toString(),
      ]),
    ];
    exportCSV(`inventario-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-[#C8A96A]/10 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-[#C8A96A]" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Reportes
              </h1>
              <p className="text-sm text-[#8A8A8A] mt-0.5">
                Ventas, inventario, apartados y créditos
              </p>
            </div>
          </div>
        </div>

        {/* Period selector */}
        {tab !== "inventory" && (
          <div className="mb-4 space-y-2">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {(
                [
                  { id: "today", label: "Hoy" },
                  { id: "yesterday", label: "Ayer" },
                  { id: "week", label: "Semana" },
                  { id: "month", label: "Mes" },
                  { id: "year", label: "Año" },
                  { id: "custom", label: "Personalizado" },
                ] as const
              ).map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handlePeriodChange(id)}
                  className={`shrink-0 px-4 h-10 rounded-lg text-sm font-medium transition-colors ${
                    period === id
                      ? "bg-[#C8A96A] text-black"
                      : "bg-[#1F1F1F] text-[#8A8A8A] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {period === "custom" && (
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="h-10 px-3 rounded-lg border border-[#262626] bg-[#141414] text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                />
                <span className="text-[#666] self-center hidden sm:block">→</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="h-10 px-3 rounded-lg border border-[#262626] bg-[#141414] text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                />
                <button
                  type="button"
                  onClick={applyCustom}
                  disabled={!customStart || !customEnd || isPending}
                  className="h-10 px-5 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-40 text-black font-medium text-sm transition-colors"
                >
                  Aplicar
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {(
            [
              { id: "sales", label: "Ventas", icon: DollarSign },
              { id: "inventory", label: "Inventario", icon: Package },
              { id: "layaways", label: "Apartados", icon: PackageCheck },
              { id: "credits", label: "Créditos", icon: CreditCard },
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

        {isPending && (
          <div className="flex items-center gap-2 mb-4 text-sm text-[#C8A96A]">
            <Loader2 className="w-4 h-4 animate-spin" />
            Actualizando...
          </div>
        )}

        {/* Content */}
        {tab === "sales" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard
                label="Ventas"
                value={String(sales.summary.salesCount)}
                icon={ShoppingBag}
              />
              <StatCard
                label="Ingresos"
                value={formatMXN(sales.summary.totalRevenue)}
                icon={DollarSign}
                accent="gold"
              />
              <StatCard
                label="Ganancia estimada"
                value={formatMXN(sales.summary.totalProfit)}
                icon={TrendingUp}
                accent="green"
              />
              <StatCard
                label="Ticket promedio"
                value={formatMXN(sales.summary.averageTicket)}
                icon={BarChart3}
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <MiniStat
                label="Productos vendidos"
                value={String(sales.summary.totalItems)}
              />
              <MiniStat
                label="Descuentos"
                value={formatMXN(sales.summary.totalDiscount)}
              />
              <MiniStat
                label="Costo total"
                value={formatMXN(sales.summary.totalCost)}
              />
              <MiniStat
                label="Efectivo"
                value={formatMXN(sales.byMethod.cash ?? 0)}
              />
            </div>

            {sales.topProducts.length > 0 && (
              <div className="bg-[#141414] rounded-xl border border-[#262626] overflow-hidden">
                <div className="px-5 py-4 border-b border-[#262626] flex items-center justify-between">
                  <h2 className="text-sm font-medium text-white">
                    Top 10 productos más vendidos
                  </h2>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={exportSalesExcel}
                      className="text-xs text-green-400 hover:text-green-300 flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Excel
                    </button>
                    <button
                      type="button"
                      onClick={exportSalesWord}
                      className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Word
                    </button>
                    <button
                      type="button"
                      onClick={exportSalesCSV}
                      className="text-xs text-[#C8A96A] hover:text-[#E5D3A8] flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      CSV
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-[#1F1F1F]">
                        <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                          Producto
                        </th>
                        <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                          SKU
                        </th>
                        <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                          Vendidos
                        </th>
                        <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                          Ingresos
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.topProducts.map((p) => (
                        <tr
                          key={p.sku}
                          className="border-b border-[#1F1F1F] last:border-0"
                        >
                          <td className="px-5 py-3 text-sm text-white">
                            {p.name}
                          </td>
                          <td className="px-5 py-3 text-xs text-[#C8A96A] font-mono">
                            {p.sku}
                          </td>
                          <td className="px-5 py-3 text-sm text-white tabular-nums text-right">
                            {p.qty}
                          </td>
                          <td className="px-5 py-3 text-sm text-[#C8A96A] tabular-nums text-right font-medium">
                            {formatMXN(p.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "inventory" && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={refreshInventory}
                disabled={isPending}
                className="h-9 px-4 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] text-xs transition-colors"
              >
                Actualizar
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard
                label="Stock disponible"
                value={String(inventory.summary.totalStock)}
                icon={Package}
              />
              <StatCard
                label="Reservado"
                value={String(inventory.summary.totalReserved)}
                icon={PackageCheck}
              />
              <StatCard
                label="Valor al costo"
                value={formatMXN(inventory.summary.totalValueCost)}
                icon={DollarSign}
                accent="gold"
              />
              <StatCard
                label="Valor a precio"
                value={formatMXN(inventory.summary.totalValuePrice)}
                icon={TrendingUp}
                accent="green"
              />
            </div>

            {inventory.lowStockItems.length > 0 && (
              <div className="bg-[#141414] rounded-xl border border-[#262626] overflow-hidden">
                <div className="px-5 py-4 border-b border-[#262626] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-yellow-400" />
                    <h2 className="text-sm font-medium text-white">
                      Productos con stock bajo ({inventory.summary.lowStockCount})
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={exportInventoryCSV}
                    className="text-xs text-[#C8A96A] hover:text-[#E5D3A8] flex items-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Exportar CSV
                  </button>
                </div>
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full">
                    <thead className="sticky top-0 bg-[#141414]">
                      <tr className="border-b border-[#1F1F1F]">
                        <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                          Producto
                        </th>
                        <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                          SKU
                        </th>
                        <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                          Stock
                        </th>
                        <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                          Mín.
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {inventory.lowStockItems.map((item) => (
                        <tr
                          key={item.sku}
                          className="border-b border-[#1F1F1F] last:border-0"
                        >
                          <td className="px-5 py-3 text-sm text-white truncate">
                            {item.product_name}
                          </td>
                          <td className="px-5 py-3 text-xs text-[#C8A96A] font-mono">
                            {item.sku}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <span
                              className={`text-sm font-medium tabular-nums ${
                                item.stock === 0
                                  ? "text-red-400"
                                  : "text-yellow-400"
                              }`}
                            >
                              {item.stock}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right text-sm text-[#8A8A8A] tabular-nums">
                            {item.min_stock}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {inventory.byCategory.length > 0 && (
              <div className="bg-[#141414] rounded-xl border border-[#262626] overflow-hidden">
                <div className="px-5 py-4 border-b border-[#262626]">
                  <h2 className="text-sm font-medium text-white">
                    Resumen por categoría
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-[#1F1F1F]">
                        <th className="text-left text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                          Categoría
                        </th>
                        <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                          Stock
                        </th>
                        <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                          Valor costo
                        </th>
                        <th className="text-right text-xs font-medium text-[#8A8A8A] uppercase tracking-wider px-5 py-3">
                          Stock bajo
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {inventory.byCategory.map((cat) => (
                        <tr
                          key={cat.name}
                          className="border-b border-[#1F1F1F] last:border-0"
                        >
                          <td className="px-5 py-3 text-sm text-white">
                            {cat.name}
                          </td>
                          <td className="px-5 py-3 text-sm text-white tabular-nums text-right">
                            {cat.stock}
                          </td>
                          <td className="px-5 py-3 text-sm text-[#C8A96A] tabular-nums text-right">
                            {formatMXN(cat.value)}
                          </td>
                          <td className="px-5 py-3 text-right">
                            {cat.lowStock > 0 ? (
                              <span className="text-sm text-yellow-400 tabular-nums">
                                {cat.lowStock}
                              </span>
                            ) : (
                              <span className="text-sm text-[#666]">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "layaways" && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              label="Apartados creados"
              value={String(layaways.summary.count)}
              icon={PackageCheck}
            />
            <StatCard
              label="Total creado"
              value={formatMXN(layaways.summary.totalCreated)}
              icon={DollarSign}
            />
            <StatCard
              label="Total cobrado"
              value={formatMXN(layaways.summary.totalPaid)}
              icon={TrendingUp}
              accent="green"
            />
            <StatCard
              label="Saldo pendiente"
              value={formatMXN(layaways.summary.totalBalance)}
              icon={Wallet}
              accent="gold"
            />
            <MiniStat label="Activos" value={String(layaways.summary.activeCount)} />
            <MiniStat label="Liquidados" value={String(layaways.summary.paidCount)} />
            <MiniStat label="Entregados" value={String(layaways.summary.deliveredCount)} />
            <MiniStat label="Cancelados" value={String(layaways.summary.cancelledCount)} />
          </div>
        )}

        {tab === "credits" && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              label="Créditos creados"
              value={String(credits.summary.count)}
              icon={CreditCard}
            />
            <StatCard
              label="Total creado"
              value={formatMXN(credits.summary.totalCreated)}
              icon={DollarSign}
            />
            <StatCard
              label="Total cobrado"
              value={formatMXN(credits.summary.totalPaid)}
              icon={TrendingUp}
              accent="green"
            />
            <StatCard
              label="Saldo pendiente"
              value={formatMXN(credits.summary.totalBalance)}
              icon={Wallet}
              accent="gold"
            />
            <MiniStat label="Activos" value={String(credits.summary.activeCount)} />
            <MiniStat label="Liquidados" value={String(credits.summary.paidCount)} />
            <MiniStat label="Cancelados" value={String(credits.summary.cancelledCount)} />
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  accent?: "gold" | "green";
}) {
  const accentClass =
    accent === "gold"
      ? "bg-[#C8A96A]/10 border-[#C8A96A]/20 text-[#C8A96A]"
      : accent === "green"
      ? "bg-green-500/10 border-green-500/20 text-green-400"
      : "bg-[#141414] border-[#262626] text-white";

  return (
    <div className={`p-4 rounded-xl border ${accentClass}`}>
      <div className="flex items-start justify-between mb-2">
        <Icon className="w-4 h-4 opacity-60" />
      </div>
      <p className="text-xl sm:text-2xl font-bold tabular-nums truncate">
        {value}
      </p>
      <p className="text-[10px] opacity-60 uppercase tracking-wider mt-1">
        {label}
      </p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-lg bg-[#141414] border border-[#262626]">
      <p className="text-[10px] text-[#666] uppercase tracking-wider mb-1">
        {label}
      </p>
      <p className="text-sm font-medium text-white tabular-nums">{value}</p>
    </div>
  );
}
