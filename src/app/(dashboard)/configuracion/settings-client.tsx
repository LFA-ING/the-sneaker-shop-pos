"use client";

import { useState, useTransition } from "react";
import {
  Building2,
  PackageCheck,
  Save,
  Loader2,
  Settings as SettingsIcon,
  Receipt,
} from "lucide-react";
import { toast } from "sonner";
import { updateBusinessSettings, updateLayawaySettings } from "./actions";
import { TicketsPanel } from "./tickets-panel";
import { LogoUploader } from "@/components/logo-uploader";
import type { TicketSettings } from "@/components/tickets/ticket-view";

type BusinessSettings = {
  business_name: string;
  tagline: string | null;
  address: string | null;
  email: string | null;
  rfc: string | null;
  whatsapp_phone: string | null;
  social_instagram: string | null;
  social_facebook: string | null;
  ticket_footer: string | null;
  ticket_policies: string | null;
  logo_url: string | null;
};

type LayawaySettings = {
  default_duration_days: number;
  min_deposit_percent: number;
};

type Props = {
  business: BusinessSettings;
  layaway: LayawaySettings;
  ticketSettings: TicketSettings;
};

export function SettingsClient({ business, layaway, ticketSettings }: Props) {
  const [tab, setTab] = useState<"business" | "layaway" | "tickets">("business");
  const [logoUrl, setLogoUrl] = useState<string | null>(business.logo_url);
  const [isPending, startTransition] = useTransition();

  function handleBusiness(formData: FormData) {
    formData.set("logo_url", logoUrl ?? "");
    startTransition(async () => {
      const res = await updateBusinessSettings(formData);
      if (res?.error) toast.error(res.error);
      else toast.success("Datos del negocio guardados");
    });
  }

  function handleLayaway(formData: FormData) {
    startTransition(async () => {
      const res = await updateLayawaySettings(formData);
      if (res?.error) toast.error(res.error);
      else toast.success("Configuración de apartados guardada");
    });
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-[#C8A96A]/10 flex items-center justify-center">
              <SettingsIcon className="w-5 h-5 text-[#C8A96A]" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Configuración
              </h1>
              <p className="text-sm text-[#8A8A8A] mt-0.5">
                Datos del negocio, apartados y tickets
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setTab("business")}
            className={`h-10 px-4 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shrink-0 ${
              tab === "business"
                ? "bg-[#C8A96A] text-black"
                : "bg-[#1F1F1F] text-[#8A8A8A] hover:text-white"
            }`}
          >
            <Building2 className="w-4 h-4" />
            Negocio
          </button>
          <button
            type="button"
            onClick={() => setTab("layaway")}
            className={`h-10 px-4 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shrink-0 ${
              tab === "layaway"
                ? "bg-[#C8A96A] text-black"
                : "bg-[#1F1F1F] text-[#8A8A8A] hover:text-white"
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            Apartados
          </button>
          <button
            type="button"
            onClick={() => setTab("tickets")}
            className={`h-10 px-4 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shrink-0 ${
              tab === "tickets"
                ? "bg-[#C8A96A] text-black"
                : "bg-[#1F1F1F] text-[#8A8A8A] hover:text-white"
            }`}
          >
            <Receipt className="w-4 h-4" />
            Tickets
          </button>
        </div>

        {tab === "business" && (
          <form action={handleBusiness} className="space-y-5 max-w-3xl">
            <Section title="Logo del negocio">
              <LogoUploader
                currentUrl={logoUrl}
                onUploaded={(url) => setLogoUrl(url)}
              />
              <p className="text-[10px] text-[#666] mt-2">
                Este logo aparece en el menú lateral, en los tickets y en el recibo.
                Si no subes uno, se muestra el monograma TS.
              </p>
            </Section>

            <Section title="Información del negocio">
              <Field
                label="Nombre comercial *"
                name="business_name"
                defaultValue={business.business_name}
                required
                placeholder="THE SNEAKER SHOP"
              />
              <Field
                label="Lema"
                name="tagline"
                defaultValue={business.tagline ?? ""}
                placeholder="Sneakers · Streetwear · Exclusividad"
              />
              <Field
                label="Dirección"
                name="address"
                defaultValue={business.address ?? ""}
                placeholder="Calle, número, colonia, ciudad"
              />
              <Field
                label="RFC"
                name="rfc"
                defaultValue={business.rfc ?? ""}
                placeholder="XAXX010101000"
              />
            </Section>

            <Section title="Contacto">
              <Field
                label="Correo electrónico"
                name="email"
                type="email"
                defaultValue={business.email ?? ""}
                placeholder="contacto@thesneakershop.com"
              />
              <Field
                label="WhatsApp"
                name="whatsapp_phone"
                defaultValue={business.whatsapp_phone ?? ""}
                placeholder="5512345678"
              />
              <Field
                label="Instagram"
                name="social_instagram"
                defaultValue={business.social_instagram ?? ""}
                placeholder="@thesneakershop"
              />
              <Field
                label="Facebook"
                name="social_facebook"
                defaultValue={business.social_facebook ?? ""}
                placeholder="The Sneaker Shop"
              />
            </Section>

            <Section title="Mensajes de ticket">
              <Field
                label="Pie de ticket"
                name="ticket_footer"
                defaultValue={business.ticket_footer ?? ""}
                placeholder="Gracias por tu compra"
              />
              <TextArea
                label="Políticas de cambio"
                name="ticket_policies"
                defaultValue={business.ticket_policies ?? ""}
                placeholder="Cambios dentro de 15 días con ticket..."
                rows={4}
              />
            </Section>

            <div className="flex justify-end pt-2">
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
                    Guardar cambios
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {tab === "layaway" && (
          <form action={handleLayaway} className="space-y-5 max-w-3xl">
            <Section title="Reglas de apartados">
              <Field
                label="Duración predeterminada (días) *"
                name="default_duration_days"
                type="number"
                min="1"
                max="365"
                defaultValue={String(layaway.default_duration_days)}
                required
                placeholder="30"
              />
              <Field
                label="Anticipo mínimo (%) *"
                name="min_deposit_percent"
                type="number"
                min="0"
                max="100"
                step="0.01"
                defaultValue={String(layaway.min_deposit_percent)}
                required
                placeholder="20"
              />
            </Section>

            <div className="p-4 rounded-lg bg-[#C8A96A]/5 border border-[#C8A96A]/20 text-xs text-[#C8A96A]">
              La duración predeterminada se usa al crear nuevos apartados. El
              anticipo mínimo es una guía.
            </div>

            <div className="flex justify-end pt-2">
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
                    Guardar cambios
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {tab === "tickets" && <TicketsPanel settings={ticketSettings} />}
      </div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="p-5 rounded-xl bg-[#141414] border border-[#262626] space-y-4">
      <h2 className="text-sm font-medium text-[#8A8A8A] uppercase tracking-wider">
        {title}
      </h2>
      {children}
    </div>
  );
}

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  type = "text",
  required,
  min,
  max,
  step,
}: {
  label: string;
  name: string;
  defaultValue: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  min?: string;
  max?: string;
  step?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
        {label}
      </label>
      <input
        type={type}
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        min={min}
        max={max}
        step={step}
        className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
      />
    </div>
  );
}

function TextArea({
  label,
  name,
  defaultValue,
  placeholder,
  rows,
}: {
  label: string;
  name: string;
  defaultValue: string;
  placeholder?: string;
  rows: number;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
        {label}
      </label>
      <textarea
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        rows={rows}
        className="w-full px-4 py-3 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] resize-none text-sm"
      />
    </div>
  );
}
