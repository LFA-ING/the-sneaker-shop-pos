import { createClient } from "@/lib/supabase/server";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";

export default async function ConfiguracionPage() {
  const supabase = await createClient();

  const [businessRes, layawayRes] = await Promise.all([
    supabase.from("business_settings").select("*").eq("id", 1).single(),
    supabase.from("layaway_settings").select("*").eq("id", 1).single(),
  ]);

  const business = businessRes.data ?? {
    business_name: "THE SNEAKER SHOP",
    tagline: null,
    address: null,
    email: null,
    rfc: null,
    whatsapp_phone: null,
    social_instagram: null,
    social_facebook: null,
    ticket_footer: null,
    ticket_policies: null,
  };

  const layaway = layawayRes.data ?? {
    default_duration_days: 30,
    min_deposit_percent: 20,
  };

  return (
    <SettingsClient
      business={{
        business_name: business.business_name,
        tagline: business.tagline,
        address: business.address,
        email: business.email,
        rfc: business.rfc,
        whatsapp_phone: business.whatsapp_phone,
        social_instagram: business.social_instagram,
        social_facebook: business.social_facebook,
        ticket_footer: business.ticket_footer,
        ticket_policies: business.ticket_policies,
      }}
      layaway={{
        default_duration_days: layaway.default_duration_days,
        min_deposit_percent: Number(layaway.min_deposit_percent),
      }}
    />
  );
}
