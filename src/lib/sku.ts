export function formatVariantDescription(attributes: Record<string, unknown>): string {
  const entries = Object.entries(attributes).filter(
    ([, v]) => v !== null && v !== undefined && String(v).trim() !== ""
  );
  if (entries.length === 0) return "";
  return entries
    .map(([k, v]) => `${k}: ${v}`)
    .join(" · ");
}

export function parseAttributesFromForm(formData: FormData): Record<string, string> {
  const attrs: Record<string, string> = {};
  const raw = String(formData.get("attributes") ?? "").trim();
  if (!raw) return attrs;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      for (const [k, v] of Object.entries(parsed)) {
        const key = String(k).trim();
        const val = String(v ?? "").trim();
        if (key && val) attrs[key] = val;
      }
    }
  } catch {
    // ignorar JSON inválido
  }
  return attrs;
}
