/**
 * Normaliza un teléfono mexicano a formato internacional sin espacios.
 * Acepta: "5512345678", "55 1234 5678", "+52 55 1234 5678", "5215512345678"
 * Devuelve: "5215512345678" o null si inválido.
 */
export function normalizePhoneMX(input: string | null | undefined): string | null {
  if (!input) return null;
  const digits = input.replace(/\D/g, "");
  if (digits.length === 0) return null;

  // 10 dígitos: agregar 52
  if (digits.length === 10) return "52" + digits;
  // 12 dígitos: 52 + 10
  if (digits.length === 12 && digits.startsWith("52")) return digits;
  // 13 dígitos: 521 + 10 (formato WhatsApp México antiguo)
  if (digits.length === 13 && digits.startsWith("521")) return digits;
  // 11 dígitos: 1 + 10 (por si viene sin 52)
  if (digits.length === 11 && digits.startsWith("1")) return "52" + digits.slice(1);
  // Cualquier otro: devolver tal cual si tiene al menos 10
  if (digits.length >= 10) return digits;

  return null;
}

export function formatPhoneDisplay(phone: string | null | undefined): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 2)} ${digits.slice(2, 6)} ${digits.slice(6)}`;
  }
  if (digits.length === 12 && digits.startsWith("52")) {
    const d = digits.slice(2);
    return `+52 ${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}`;
  }
  if (digits.length === 13 && digits.startsWith("521")) {
    const d = digits.slice(3);
    return `+52 1 ${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}`;
  }
  return phone;
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string | null {
  const normalized = normalizePhoneMX(phone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function buildTelUrl(phone: string | null | undefined): string | null {
  const normalized = normalizePhoneMX(phone);
  if (!normalized) return null;
  return `tel:+${normalized}`;
}
