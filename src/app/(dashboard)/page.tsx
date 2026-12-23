import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import {
  ShoppingCart,
  Package,
  Tags,
  PackageCheck,
  CreditCard,
  Users,
  Wallet,
  BarChart3,
  Bell,
  Settings,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  type LucideIcon,
} from "lucide-react";

export const dynamic = "force-dynamic";

type QuickLink = {
  href: string;
  label: string;
  desc: string;
  icon: LucideIcon;
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user?.id)
    .single();

  // Métricas reales
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    { count: productsCount },
    { count: lowStockCount },
    { count: layawaysActive },
    { count: creditsActive },
    { count: cobrosCount },
  ] = await Promise.all([
    supabase
      .from("products")
      .select("*", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("product_variants")
      .select("*", { count: "exact", head: true })
      .eq("is_active", true)
      .lt("stock", 5),
    supabase
      .from("layaways")
      .select("*", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("credits")
      .select("*", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("cobros_hoy")
      .select("*", { count: "exact", head: true }),
  ]);

  const quickLinks: QuickLink[] = [
    {
      href: "/pos",
      label: "Punto de venta",
      desc: "Registrar una venta",
      icon: ShoppingCart,
    },
    {
      href: "/productos",
      label: "Productos",
      desc: "Administrar catálogo",
      icon: Package,
    },
    {
      href: "/categorias",
      label: "Categorías",
      desc: "Organizar catálogo",
      icon: Tags,
    },
    {
      href: "/apartados",
      label: "Apartados",
      desc: "Reservas con anticipo",
      icon: PackageCheck,
    },
    {
      href: "/creditos",
      label: "Créditos",
      desc: "Cuentas por cobrar",
      icon: CreditCard,
    },
    {
      href: "/clientes",
      label: "Clientes",
      desc: "Historial y saldos",
      icon: Users,
    },
    {
      href: "/caja",
      label: "Caja",
      desc: "Abrir jornada",
      icon: Wallet,
    },
    {
      href: "/reportes",
      label: "Reportes",
      desc: "Ver estadísticas",
      icon: BarChart3,
    },
    {
      href: "/notificaciones",
      label: "Cobros",
      desc: "Cobros pendientes",
      icon: Bell,
    },
  ];

  const firstName = profile?.full_name?.split(" ")[0] ?? "Usuario";

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Saludo */}
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Hola, {firstName}
          </h1>
          <p className="text-sm text-[#8A8A8A] mt-1">
            Panel de administración de THE SNEAKER SHOP
          </p>
        </div>

        {/* Métricas */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
          <MetricCard
            label="Productos activos"
            value={productsCount ?? 0}
            icon={Package}
            accent="gold"
          />
          <MetricCard
            label="Stock bajo"
            value={lowStockCount ?? 0}
            icon={AlertTriangle}
            accent={lowStockCount && lowStockCount > 0 ? "red" : "neutral"}
          />
          <MetricCard
            label="Apartados activos"
            value={layawaysActive ?? 0}
            icon={PackageCheck}
            accent="neutral"
          />
          <MetricCard
            label="Cobros del día"
            value={cobrosCount ?? 0}
            icon={Bell}
            accent={cobrosCount && cobrosCount > 0 ? "gold" : "neutral"}
          />
        </div>

        {/* Accesos rápidos */}
        <div>
          <h2 className="text-sm font-medium text-[#8A8A8A] uppercase tracking-wider mb-4">
            Accesos rápidos
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {quickLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="group p-4 sm:p-5 bg-[#141414] rounded-xl border border-[#262626] hover:border-[#C8A96A]/50 hover:bg-[#1A1A1A] transition-all"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-lg bg-[#C8A96A]/10 flex items-center justify-center group-hover:bg-[#C8A96A]/20 transition-colors">
                      <Icon className="w-5 h-5 text-[#C8A96A]" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#444] group-hover:text-[#C8A96A] transition-colors" />
                  </div>
                  <p className="font-medium text-white text-sm">{link.label}</p>
                  <p className="text-xs text-[#8A8A8A] mt-1">{link.desc}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  accent: "gold" | "red" | "neutral";
}) {
  const accentClasses = {
    gold: "text-[#C8A96A] bg-[#C8A96A]/10",
    red: "text-red-400 bg-red-500/10",
    neutral: "text-[#8A8A8A] bg-[#1F1F1F]",
  }[accent];

  return (
    <div className="p-4 sm:p-5 bg-[#141414] rounded-xl border border-[#262626]">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${accentClasses}`}>
          <Icon className="w-4 h-4" />
        </div>
        <TrendingUp className="w-3.5 h-3.5 text-[#333]" />
      </div>
      <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
        {value}
      </p>
      <p className="text-xs text-[#8A8A8A] mt-1">{label}</p>
    </div>
  );
}
