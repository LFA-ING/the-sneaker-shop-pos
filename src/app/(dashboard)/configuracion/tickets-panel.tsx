"use client";

import { useState, useRef, useTransition } from "react";
import {
  Loader2,
  Save,
  Eye,
  Download,
  Image as ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { updateTicketSettings } from "./ticket-actions";
import {
  TicketView,
  type TicketSettings,
  type TicketData,
} from "@/components/tickets/ticket-view";

type Props = {
  settings: TicketSettings;
};

const MOCK_TICKET: TicketData = {
  folio: "V-00001",
  date: new Date().toLocaleString("es-MX"),
  customer_name: "Cliente Demo",
  items: [
    {
      product_name: "Nike Air Force 1",
      variant_description: "Talla: 26 · Color: Blanco",
      sku: "1025",
      quantity: 1,
      unit_price: 1800,
      line_total: 1800,
    },
    {
      product_name: "Gorra Negra",
      variant_description: "Talla: Única",
      sku: "2048",
      quantity: 2,
      unit_price: 450,
      line_total: 900,
    },
  ],
  subtotal: 2700,
  discount: 0,
  total: 2700,
  payment_method: "cash",
  cash_received: 3000,
  change_given: 300,
};

export function TicketsPanel({ settings }: Props) {
  const [local, setLocal] = useState<TicketSettings>(settings);
  const [isPending, startTransition] = useTransition();
  const ticketRef = useRef<HTMLDivElement>(null);

  function update<K extends keyof TicketSettings>(key: K, value: TicketSettings[K]) {
    setLocal((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(formData: FormData) {
    // Override con valores locales
    formData.set("ticket_show_logo", local.ticket_show_logo ? "on" : "");
    formData.set("ticket_iva_enabled", local.ticket_iva_enabled ? "on" : "");
    formData.set("ticket_font_scale", String(local.ticket_font_scale));
    formData.set("ticket_image_scale", String(local.ticket_image_scale));
    formData.set("logo_width", String(local.logo_width));
    formData.set("logo_height", String(local.logo_height));
    formData.set("logo_position", local.logo_position);
    formData.set("ticket_iva_rate", String(local.ticket_iva_rate));
    formData.set("logo_url", local.logo_url ?? "");

    startTransition(async () => {
      const res = await updateTicketSettings(formData);
      if (res?.error) toast.error(res.error);
      else toast.success("Configuración de ticket guardada");
    });
  }

  async function exportPNG() {
    if (!ticketRef.current) return;
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(ticketRef.current, {
        scale: 4,
        backgroundColor: "#ffffff",
        useCORS: true,
      });
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ticket-demo-${Date.now()}.png`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("PNG exportado");
      });
    } catch (err) {
      toast.error("No se pudo exportar PNG");
    }
  }

  async function exportPDF() {
    if (!ticketRef.current) return;
    try {
      const html2canvas = (await import("html2canvas")).default;
      const { jsPDF } = await import("jspdf");
      const canvas = await html2canvas(ticketRef.current, {
        scale: 4,
        backgroundColor: "#ffffff",
        useCORS: true,
      });
      const imgData = canvas.toDataURL("image/png");
      const imgW = 80; // mm
      const imgH = (canvas.height / canvas.width) * imgW;
      const pdf = new jsPDF({
        unit: "mm",
        format: [imgW, imgH + 10],
        orientation: "portrait",
      });
      pdf.addImage(imgData, "PNG", 0, 5, imgW, imgH);
      pdf.save(`ticket-demo-${Date.now()}.pdf`);
      toast.success("PDF exportado");
    } catch (err) {
      toast.error("No se pudo exportar PDF");
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6">
      {/* Panel de configuración */}
      <form action={handleSubmit} className="space-y-4">
        <div className="p-5 rounded-xl bg-[#141414] border border-[#262626] space-y-4">
          <h3 className="text-sm font-medium text-[#8A8A8A] uppercase tracking-wider">
            Logo
          </h3>

          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              URL del logo
            </label>
            <input
              type="url"
              value={local.logo_url ?? ""}
              onChange={(e) => update("logo_url", e.target.value)}
              placeholder="https://..."
              className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] text-sm"
            />
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={local.ticket_show_logo}
              onChange={(e) => update("ticket_show_logo", e.target.checked)}
              className="w-4 h-4 accent-[#C8A96A]"
            />
            <span className="text-sm text-white">Mostrar logo en el ticket</span>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                Ancho (px)
              </label>
              <input
                type="number"
                min="20"
                max="400"
                value={local.logo_width}
                onChange={(e) => update("logo_width", Number(e.target.value) || 80)}
                className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                Alto (px)
              </label>
              <input
                type="number"
                min="20"
                max="400"
                value={local.logo_height}
                onChange={(e) => update("logo_height", Number(e.target.value) || 80)}
                className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Posición
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["left", "center", "right"] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => update("logo_position", pos)}
                  className={`h-10 rounded-lg text-sm font-medium transition-colors ${
                    local.logo_position === pos
                      ? "bg-[#C8A96A] text-black"
                      : "bg-[#0A0A0A] text-[#8A8A8A] hover:text-white border border-[#262626]"
                  }`}
                >
                  {pos === "left" ? "Izq" : pos === "center" ? "Centro" : "Der"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#141414] border border-[#262626] space-y-4">
          <h3 className="text-sm font-medium text-[#8A8A8A] uppercase tracking-wider">
            Tamaños
          </h3>
          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Escala de texto: {local.ticket_font_scale.toFixed(2)}x
            </label>
            <input
              type="range"
              min="0.75"
              max="1.5"
              step="0.05"
              value={local.ticket_font_scale}
              onChange={(e) => update("ticket_font_scale", Number(e.target.value))}
              className="w-full accent-[#C8A96A]"
            />
            <div className="flex justify-between text-[10px] text-[#666] mt-1">
              <span>Pequeño</span>
              <span>Normal</span>
              <span>Grande</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
              Escala de imagen: {local.ticket_image_scale.toFixed(2)}x
            </label>
            <input
              type="range"
              min="0.75"
              max="2"
              step="0.05"
              value={local.ticket_image_scale}
              onChange={(e) => update("ticket_image_scale", Number(e.target.value))}
              className="w-full accent-[#C8A96A]"
            />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#141414] border border-[#262626] space-y-4">
          <h3 className="text-sm font-medium text-[#8A8A8A] uppercase tracking-wider">
            IVA
          </h3>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={local.ticket_iva_enabled}
              onChange={(e) => update("ticket_iva_enabled", e.target.checked)}
              className="w-4 h-4 accent-[#C8A96A]"
            />
            <span className="text-sm text-white">Desglosar IVA en el ticket</span>
          </label>
          {local.ticket_iva_enabled && (
            <div>
              <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                Tasa de IVA (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={local.ticket_iva_rate}
                onChange={(e) => update("ticket_iva_rate", Number(e.target.value) || 16)}
                className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
              />
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="h-11 px-6 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-60 text-black font-medium text-sm transition-colors flex items-center gap-2"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Guardar configuración
              </>
            )}
          </button>
        </div>
      </form>

      {/* Vista previa */}
      <div className="lg:sticky lg:top-4 self-start">
        <div className="p-4 rounded-xl bg-[#141414] border border-[#262626]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#C8A96A]" />
              <span className="text-sm font-medium text-white">Vista previa</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={exportPNG}
                className="h-8 px-3 rounded-md bg-[#1F1F1F] text-[#8A8A8A] hover:text-white text-xs transition-colors flex items-center gap-1.5"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                PNG
              </button>
              <button
                type="button"
                onClick={exportPDF}
                className="h-8 px-3 rounded-md bg-[#1F1F1F] text-[#8A8A8A] hover:text-white text-xs transition-colors flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                PDF
              </button>
            </div>
          </div>

          <div className="bg-[#0A0A0A] p-4 rounded-lg overflow-auto max-h-[80vh]">
            <div className="inline-block shadow-2xl">
              <TicketView
                ref={ticketRef}
                settings={local}
                data={MOCK_TICKET}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
