"use client";

import { forwardRef } from "react";
import { formatMXN } from "@/lib/money";

export type TicketSettings = {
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
  ticket_show_logo: boolean;
  ticket_font_scale: number;
  ticket_image_scale: number;
  logo_url: string | null;
  logo_width: number;
  logo_height: number;
  logo_position: "left" | "center" | "right";
  ticket_iva_enabled: boolean;
  ticket_iva_rate: number;
};

export type TicketData = {
  folio: string;
  date: string;
  customer_name?: string;
  items: Array<{
    product_name: string;
    variant_description?: string;
    sku: string;
    quantity: number;
    unit_price: number;
    line_total: number;
  }>;
  subtotal: number;
  discount: number;
  total: number;
  payment_method: string;
  cash_received?: number;
  change_given?: number;
  notes?: string;
};

type Props = {
  settings: TicketSettings;
  data: TicketData;
  type?: "sale" | "layaway" | "payment";
};

export const TicketView = forwardRef<HTMLDivElement, Props>(
  ({ settings, data, type = "sale" }, ref) => {
    const fontScale = settings.ticket_font_scale ?? 1;
    const baseFont = 12 * fontScale;
    const logoPosition = settings.logo_position ?? "center";
    const logoJustify =
      logoPosition === "left"
        ? "justify-start"
        : logoPosition === "right"
        ? "justify-end"
        : "justify-center";

    const ivaAmount = settings.ticket_iva_enabled
      ? data.total - data.total / (1 + settings.ticket_iva_rate / 100)
      : 0;

    return (
      <div
        ref={ref}
        className="bg-white text-black"
        style={{
          width: "80mm",
          padding: "8mm 6mm",
          fontFamily: "ui-monospace, 'Courier New', monospace",
          fontSize: `${baseFont}px`,
          lineHeight: 1.4,
        }}
      >
        {/* Logo */}
        {settings.ticket_show_logo && settings.logo_url && (
          <div className={`flex ${logoJustify} mb-3`}>
            <img
              src={settings.logo_url}
              alt="Logo"
              style={{
                width: `${settings.logo_width * settings.ticket_image_scale}px`,
                height: `${settings.logo_height * settings.ticket_image_scale}px`,
                objectFit: "contain",
              }}
            />
          </div>
        )}

        {/* Header */}
        <div className="text-center mb-3">
          <p className="font-bold" style={{ fontSize: `${baseFont * 1.3}px` }}>
            {settings.business_name}
          </p>
          {settings.tagline && (
            <p style={{ fontSize: `${baseFont * 0.9}px` }}>{settings.tagline}</p>
          )}
          {settings.address && (
            <p style={{ fontSize: `${baseFont * 0.85}px` }} className="mt-1">
              {settings.address}
            </p>
          )}
          {settings.rfc && (
            <p style={{ fontSize: `${baseFont * 0.85}px` }}>RFC: {settings.rfc}</p>
          )}
          {settings.whatsapp_phone && (
            <p style={{ fontSize: `${baseFont * 0.85}px` }}>
              Tel: {settings.whatsapp_phone}
            </p>
          )}
          {settings.email && (
            <p style={{ fontSize: `${baseFont * 0.85}px` }}>{settings.email}</p>
          )}
        </div>

        <div className="border-t border-dashed border-black my-2" />

        {/* Folio y fecha */}
        <div className="mb-2" style={{ fontSize: `${baseFont * 0.9}px` }}>
          <div className="flex justify-between">
            <span>Folio:</span>
            <span className="font-bold">{data.folio}</span>
          </div>
          <div className="flex justify-between">
            <span>Fecha:</span>
            <span>{data.date}</span>
          </div>
          {data.customer_name && (
            <div className="flex justify-between">
              <span>Cliente:</span>
              <span className="truncate ml-2">{data.customer_name}</span>
            </div>
          )}
        </div>

        <div className="border-t border-dashed border-black my-2" />

        {/* Items */}
        <table className="w-full mb-2" style={{ fontSize: `${baseFont * 0.85}px` }}>
          <thead>
            <tr className="border-b border-black">
              <th className="text-left py-1">Cant</th>
              <th className="text-left py-1">Descripción</th>
              <th className="text-right py-1">Importe</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((it, idx) => (
              <tr key={idx} className="border-b border-dotted border-black/40">
                <td className="py-1 align-top">{it.quantity}</td>
                <td className="py-1 align-top pr-2">
                  <div>{it.product_name}</div>
                  {(it.variant_description || it.sku) && (
                    <div style={{ fontSize: `${baseFont * 0.75}px` }} className="opacity-70">
                      {it.variant_description || it.sku}
                    </div>
                  )}
                  <div style={{ fontSize: `${baseFont * 0.75}px` }} className="opacity-70">
                    {formatMXN(it.unit_price)} c/u
                  </div>
                </td>
                <td className="py-1 text-right align-top tabular-nums">
                  {formatMXN(it.line_total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t border-dashed border-black my-2" />

        {/* Totales */}
        <div style={{ fontSize: `${baseFont * 0.9}px` }}>
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatMXN(data.subtotal)}</span>
          </div>
          {data.discount > 0 && (
            <div className="flex justify-between">
              <span>Descuento</span>
              <span className="tabular-nums">-{formatMXN(data.discount)}</span>
            </div>
          )}
          <div
            className="flex justify-between font-bold mt-1 pt-1 border-t border-black"
            style={{ fontSize: `${baseFont * 1.2}px` }}
          >
            <span>TOTAL</span>
            <span className="tabular-nums">{formatMXN(data.total)}</span>
          </div>
          {settings.ticket_iva_enabled && (
            <div
              className="flex justify-between mt-1"
              style={{ fontSize: `${baseFont * 0.8}px` }}
            >
              <span>IVA incluido ({settings.ticket_iva_rate}%)</span>
              <span className="tabular-nums">{formatMXN(ivaAmount)}</span>
            </div>
          )}
        </div>

        <div className="border-t border-dashed border-black my-2" />

        {/* Pago */}
        <div style={{ fontSize: `${baseFont * 0.9}px` }}>
          <div className="flex justify-between">
            <span>Método:</span>
            <span className="capitalize">{data.payment_method}</span>
          </div>
          {data.cash_received !== undefined && data.cash_received > 0 && (
            <>
              <div className="flex justify-between">
                <span>Efectivo recibido</span>
                <span className="tabular-nums">{formatMXN(data.cash_received)}</span>
              </div>
              <div className="flex justify-between">
                <span>Cambio</span>
                <span className="tabular-nums">{formatMXN(data.change_given ?? 0)}</span>
              </div>
            </>
          )}
        </div>

        {data.notes && (
          <>
            <div className="border-t border-dashed border-black my-2" />
            <p style={{ fontSize: `${baseFont * 0.85}px` }} className="italic">
              {data.notes}
            </p>
          </>
        )}

        {settings.ticket_policies && (
          <>
            <div className="border-t border-dashed border-black my-2" />
            <p style={{ fontSize: `${baseFont * 0.75}px` }} className="whitespace-pre-wrap text-center">
              {settings.ticket_policies}
            </p>
          </>
        )}

        <div className="border-t border-dashed border-black my-2" />

        {/* Footer */}
        <div className="text-center" style={{ fontSize: `${baseFont * 0.85}px` }}>
          {settings.ticket_footer && (
            <p className="font-medium mb-1">{settings.ticket_footer}</p>
          )}
          {settings.social_instagram && (
            <p style={{ fontSize: `${baseFont * 0.75}px` }}>
              IG: {settings.social_instagram}
            </p>
          )}
          {settings.social_facebook && (
            <p style={{ fontSize: `${baseFont * 0.75}px` }}>
              FB: {settings.social_facebook}
            </p>
          )}
        </div>
      </div>
    );
  }
);

TicketView.displayName = "TicketView";
