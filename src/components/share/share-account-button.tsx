"use client";

import { useState } from "react";
import { Share2, Download, MessageCircle, X, Loader2, FileText } from "lucide-react";
import { toast } from "sonner";
import { formatMXN } from "@/lib/money";
import { buildWhatsAppUrl, formatPhoneDisplay } from "@/lib/phone";

export type AccountData = {
  type: "layaway" | "credit";
  folio: string;
  customer_name: string;
  customer_phone: string | null;
  created_at: string;
  due_date: string | null;
  status: string;
  subtotal: number;
  discount: number;
  total: number;
  deposit: number;
  paid: number;
  balance: number;
  items: Array<{
    product_name: string;
    variant_description: string | null;
    sku: string;
    quantity: number;
    unit_price: number;
    line_total: number;
  }>;
  payments: Array<{
    amount: number;
    method: string;
    created_at: string;
    reference?: string | null;
  }>;
};

type BusinessSettings = {
  business_name: string;
  tagline: string | null;
  logo_url: string | null;
  ticket_show_logo: boolean;
  whatsapp_phone: string | null;
  address: string | null;
  email: string | null;
};

type Props = {
  account: AccountData;
  settings: BusinessSettings;
  variant?: "compact" | "full";
};

export function ShareAccountButton({ account, settings, variant = "full" }: Props) {
  const [open, setOpen] = useState(false);
  const [generating, setGenerating] = useState(false);

  const typeLabel = account.type === "layaway" ? "Apartado" : "Crédito";

  const message = buildShareMessage(account, settings, typeLabel);

  async function generatePDF(): Promise<Blob | null> {
    try {
      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;

      const doc = new jsPDF({ unit: "mm", format: "letter" });
      const pageWidth = doc.internal.pageSize.getWidth();

      // Encabezado
      let y = 15;
      if (settings.ticket_show_logo && settings.logo_url) {
        try {
          const img = new Image();
          img.crossOrigin = "anonymous";
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = settings.logo_url!;
          });
          const ratio = img.height / img.width;
          const w = 25;
          const h = w * ratio;
          doc.addImage(img, "PNG", pageWidth / 2 - w / 2, y, w, h);
          y += h + 3;
        } catch {
          // si falla el logo, continuar
        }
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text(settings.business_name, pageWidth / 2, y, { align: "center" });
      y += 6;

      if (settings.tagline) {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(settings.tagline, pageWidth / 2, y, { align: "center" });
        y += 5;
      }

      doc.setDrawColor(200, 169, 106);
      doc.setLineWidth(0.5);
      doc.line(20, y, pageWidth - 20, y);
      y += 6;

      // Título del documento
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text(`Estado de cuenta · ${typeLabel}`, pageWidth / 2, y, {
        align: "center",
      });
      y += 8;

      // Datos del cliente y folio
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");

      const infoRows: Array<[string, string]> = [
        ["Folio", account.folio],
        ["Cliente", account.customer_name],
        ["Teléfono", account.customer_phone ? formatPhoneDisplay(account.customer_phone) : "—"],
        ["Fecha de creación", new Date(account.created_at).toLocaleDateString("es-MX", { day: "2-digit", month: "long", year: "numeric" })],
      ];
      if (account.due_date) {
        infoRows.push([
          "Fecha límite",
          new Date(account.due_date + "T12:00:00").toLocaleDateString("es-MX", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          }),
        ]);
      }

      autoTable(doc, {
        startY: y,
        body: infoRows,
        theme: "plain",
        styles: { fontSize: 9, cellPadding: 1.5 },
        columnStyles: {
          0: { fontStyle: "bold", cellWidth: 50, textColor: 80 },
          1: { textColor: 20 },
        },
        margin: { left: 20, right: 20 },
      });

      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

      // Productos
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("Productos", 20, y);
      y += 3;

      autoTable(doc, {
        startY: y,
        head: [["Producto", "SKU", "Cant.", "P. unit.", "Total"]],
        body: account.items.map((it) => [
          it.product_name + (it.variant_description ? `\n${it.variant_description}` : ""),
          it.sku,
          it.quantity.toString(),
          formatMXN(it.unit_price),
          formatMXN(it.line_total),
        ]),
        theme: "grid",
        headStyles: { fillColor: [200, 169, 106], textColor: 0, fontStyle: "bold" },
        styles: { fontSize: 9, cellPadding: 2 },
        columnStyles: {
          0: { cellWidth: 70 },
          2: { halign: "center", cellWidth: 15 },
          3: { halign: "right" },
          4: { halign: "right" },
        },
        margin: { left: 20, right: 20 },
      });

      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

      // Resumen de totales
      const totals: Array<[string, string, boolean?]> = [
        ["Subtotal", formatMXN(account.subtotal)],
      ];
      if (account.discount > 0) {
        totals.push(["Descuento", `-${formatMXN(account.discount)}`]);
      }
      totals.push(["Total", formatMXN(account.total), true]);
      totals.push(["Pagado", formatMXN(account.paid)]);
      totals.push(["Saldo pendiente", formatMXN(account.balance), true]);

      autoTable(doc, {
        startY: y,
        body: totals.map(([label, value, bold]) => [
          { content: label, styles: { fontStyle: bold ? "bold" : "normal" } },
          { content: value, styles: { fontStyle: bold ? "bold" : "normal", halign: "right" } },
        ]),
        theme: "plain",
        styles: { fontSize: 10, cellPadding: 2 },
        columnStyles: {
          0: { cellWidth: 70 },
        },
        margin: { left: 20, right: 20 },
      });

      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

      // Historial de pagos
      if (account.payments.length > 0) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text("Historial de pagos", 20, y);
        y += 3;

        autoTable(doc, {
          startY: y,
          head: [["Fecha", "Método", "Referencia", "Importe"]],
          body: account.payments.map((p) => [
            new Date(p.created_at).toLocaleDateString("es-MX", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            }),
            methodLabel(p.method),
            p.reference ?? "—",
            formatMXN(p.amount),
          ]),
          theme: "striped",
          headStyles: { fillColor: [240, 235, 227], textColor: 0, fontStyle: "bold" },
          styles: { fontSize: 9, cellPadding: 2 },
          columnStyles: {
            3: { halign: "right" },
          },
          margin: { left: 20, right: 20 },
        });

        y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
      }

      // Footer
      doc.setDrawColor(200, 169, 106);
      doc.line(20, y, pageWidth - 20, y);
      y += 5;
      doc.setFontSize(9);
      doc.setTextColor(100);
      doc.text(
        `Generado el ${new Date().toLocaleString("es-MX")}`,
        pageWidth / 2,
        y,
        { align: "center" }
      );
      y += 4;
      if (settings.whatsapp_phone) {
        doc.text(
          `WhatsApp: ${settings.whatsapp_phone}`,
          pageWidth / 2,
          y,
          { align: "center" }
        );
        y += 4;
      }
      if (settings.email) {
        doc.text(settings.email, pageWidth / 2, y, { align: "center" });
      }

      return doc.output("blob");
    } catch (err) {
      console.error("PDF generation error:", err);
      return null;
    }
  }

  async function downloadPDF() {
    setGenerating(true);
    const blob = await generatePDF();
    setGenerating(false);
    if (!blob) {
      toast.error("No se pudo generar el PDF");
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `estado-cuenta-${account.folio}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("PDF descargado");
  }

  async function sharePDF() {
    setGenerating(true);
    const blob = await generatePDF();
    setGenerating(false);
    if (!blob) {
      toast.error("No se pudo generar el PDF");
      return;
    }

    const file = new File([blob], `estado-cuenta-${account.folio}.pdf`, {
      type: "application/pdf",
    });

    // Intentar Web Share API con archivos (móvil moderno)
    if (
      typeof navigator !== "undefined" &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          files: [file],
          title: `Estado de cuenta ${account.folio}`,
          text: message,
        });
        toast.success("Compartido");
        return;
      } catch (err) {
        const e = err as { name?: string };
        if (e.name === "AbortError") return;
        // Si falla, seguir al fallback
      }
    }

    // Fallback: descargar
    await downloadPDF();
  }

  function shareWhatsApp() {
    const url = buildWhatsAppUrl(account.customer_phone, message);
    if (!url) {
      toast.error("El cliente no tiene teléfono registrado");
      return;
    }
    window.open(url, "_blank");
  }

  if (variant === "compact") {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-[#C8A96A] hover:border-[#C8A96A]/50 hover:bg-[#C8A96A]/5 text-xs font-medium transition-colors"
      >
        <Share2 className="w-3.5 h-3.5" />
        Compartir
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-[#262626] text-[#C8A96A] hover:bg-[#C8A96A]/10 hover:border-[#C8A96A]/50 text-sm font-medium transition-colors"
      >
        <Share2 className="w-4 h-4" />
        Compartir estado de cuenta
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-[#141414] rounded-2xl border border-[#262626] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  Compartir estado de cuenta
                </h3>
                <p className="text-xs text-[#8A8A8A]">
                  {typeLabel} {account.folio}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-lg text-[#666] hover:text-white hover:bg-[#1F1F1F] flex items-center justify-center"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div className="p-3 rounded-lg bg-[#0A0A0A] border border-[#262626] space-y-1.5 text-sm">
                <div className="flex justify-between text-[#8A8A8A]">
                  <span>Cliente</span>
                  <span className="text-white truncate ml-2">
                    {account.customer_name}
                  </span>
                </div>
                <div className="flex justify-between text-[#8A8A8A]">
                  <span>Saldo pendiente</span>
                  <span className="text-[#C8A96A] font-bold tabular-nums">
                    {formatMXN(account.balance)}
                  </span>
                </div>
              </div>

              {account.customer_phone ? (
                <button
                  type="button"
                  onClick={shareWhatsApp}
                  className="w-full h-12 rounded-lg bg-[#25D366] hover:bg-[#1FB855] text-white font-medium text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enviar por WhatsApp
                </button>
              ) : (
                <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-xs text-yellow-400">
                  El cliente no tiene teléfono registrado. Agrégalo para
                  compartir por WhatsApp.
                </div>
              )}

              <button
                type="button"
                onClick={sharePDF}
                disabled={generating}
                className="w-full h-12 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-60 text-black font-medium text-sm transition-colors flex items-center justify-center gap-2"
              >
                {generating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
                {generating ? "Generando..." : "Compartir PDF"}
              </button>

              <button
                type="button"
                onClick={downloadPDF}
                disabled={generating}
                className="w-full h-11 rounded-lg border border-[#262626] text-[#8A8A8A] hover:text-white hover:bg-[#1F1F1F] disabled:opacity-40 text-sm font-medium transition-colors flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Solo descargar PDF
              </button>

              <div className="pt-2 border-t border-[#262626]">
                <p className="text-[10px] text-[#666] text-center">
                  El PDF incluye folio, cliente, productos, pagos y saldo.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function buildShareMessage(
  account: AccountData,
  settings: BusinessSettings,
  typeLabel: string
): string {
  const lines: string[] = [];
  lines.push(`*${settings.business_name}*`);
  lines.push(`${typeLabel} ${account.folio}`);
  lines.push("");
  lines.push(`Hola ${account.customer_name.split(" ")[0]}, te compartimos el estado de tu ${typeLabel.toLowerCase()}:`);
  lines.push("");
  lines.push(`Total: ${formatMXN(account.total)}`);
  lines.push(`Pagado: ${formatMXN(account.paid)}`);
  lines.push(`*Saldo pendiente: ${formatMXN(account.balance)}*`);
  if (account.due_date) {
    lines.push(
      `Fecha límite: ${new Date(account.due_date + "T12:00:00").toLocaleDateString("es-MX", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })}`
    );
  }
  lines.push("");
  lines.push("Productos:");
  account.items.forEach((it) => {
    lines.push(
      `• ${it.product_name}${it.variant_description ? ` (${it.variant_description})` : ""} ×${it.quantity} - ${formatMXN(it.line_total)}`
    );
  });
  lines.push("");
  if (settings.whatsapp_phone) {
    lines.push(`Cualquier duda, contáctanos al ${settings.whatsapp_phone}`);
  }
  return lines.join("\n");
}

function methodLabel(method: string): string {
  switch (method) {
    case "cash":
      return "Efectivo";
    case "card":
      return "Tarjeta";
    case "transfer":
      return "Transferencia";
    default:
      return "Otro";
  }
}
