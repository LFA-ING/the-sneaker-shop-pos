"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  ShoppingCart,
  Package,
  Tags,
  Warehouse,
  PackageCheck,
  CreditCard,
  Users,
  Wallet,
  BarChart3,
  Bell,
  Settings,
  Menu,
  X,
  LogOut,
  ChevronLeft,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { logout } from "@/app/(auth)/actions";
import { cn } from "@/lib/utils";
import { InstallPWAButton } from "@/components/pwa-install-button";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
};

type Props = {
  userEmail: string;
  userName: string;
  userRole: string;
  cobrosCount: number;
  logoUrl?: string | null;
  businessName?: string;
  children: React.ReactNode;
};

export function DashboardShell({
  userEmail,
  userName,
  userRole,
  cobrosCount,
  logoUrl,
  businessName = "THE SNEAKER SHOP",
  children,
}: Props) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const navItems: NavItem[] = [
    { href: "/", label: "Inicio", icon: Home },
    { href: "/pos", label: "Punto de venta", icon: ShoppingCart },
    { href: "/ventas", label: "Ventas", icon: BarChart3 },
    { href: "/productos", label: "Productos", icon: Package },
    { href: "/categorias", label: "Categorías", icon: Tags },
    { href: "/inventario", label: "Inventario", icon: Warehouse },
    { href: "/apartados", label: "Apartados", icon: PackageCheck },
    { href: "/creditos", label: "Créditos", icon: CreditCard },
    { href: "/clientes", label: "Clientes", icon: Users },
    { href: "/caja", label: "Caja", icon: Wallet },
    { href: "/reportes", label: "Reportes", icon: BarChart3 },
    { href: "/notificaciones", label: "Cobros", icon: Bell, badge: cobrosCount },
    { href: "/configuracion", label: "Configuración", icon: Settings },
  ];

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  const sidebarContent = (
    <>
      <div className="flex items-center justify-between px-4 py-5 border-b border-[#1F1F1F]">
        <Link
          href="/"
          className="flex items-center gap-2.5 min-w-0"
          onClick={() => setMobileOpen(false)}
        >
          {logoUrl ? (
            <div className="w-9 h-9 rounded-lg bg-[#141414] flex items-center justify-center shrink-0 overflow-hidden ring-1 ring-[#262626]">
              <img
                src={logoUrl}
                alt="Logo"
                className="w-full h-full object-contain p-1"
              />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#C8A96A] to-[#8A6D3B] flex items-center justify-center shrink-0">
              <span className="text-black font-bold text-sm">TS</span>
            </div>
          )}
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-white text-sm font-semibold truncate">
                {businessName}
              </p>
            </div>
          )}
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="hidden lg:flex w-7 h-7 items-center justify-center rounded-md text-[#666] hover:text-white hover:bg-[#1F1F1F] transition-colors"
            aria-label="Contraer menú"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="hidden lg:flex absolute -right-3 top-5 w-6 h-6 items-center justify-center rounded-full bg-[#1F1F1F] border border-[#262626] text-[#666] hover:text-white transition-colors z-10"
            aria-label="Expandir menú"
          >
            <ChevronRight className="w-3 h-3" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all mb-0.5 relative",
                active
                  ? "bg-[#C8A96A]/10 text-[#C8A96A] font-medium"
                  : "text-[#8A8A8A] hover:text-white hover:bg-[#1A1A1A]"
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!collapsed && (
                <span className="truncate flex-1">{item.label}</span>
              )}
              {!collapsed && item.badge !== undefined && item.badge > 0 && (
                <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-[#C8A96A] text-black text-[10px] font-bold flex items-center justify-center">
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              )}
              {collapsed && item.badge !== undefined && item.badge > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#C8A96A]" />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#1F1F1F] p-3">
        {!collapsed && (
          <div className="mb-3">
            <InstallPWAButton />
          </div>
        )}
        {!collapsed ? (
          <div className="mb-3 px-2">
            <p className="text-xs text-white font-medium truncate">{userName}</p>
            <p className="text-[10px] text-[#666] truncate">{userEmail}</p>
            <p className="text-[10px] text-[#C8A96A] uppercase tracking-wider mt-1">
              {userRole}
            </p>
          </div>
        ) : (
          <div className="mb-3 flex justify-center">
            <div className="w-8 h-8 rounded-full bg-[#C8A96A]/20 flex items-center justify-center text-[#C8A96A] text-xs font-bold">
              {userName.charAt(0).toUpperCase()}
            </div>
          </div>
        )}
        <form action={logout}>
          <button
            type="submit"
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#8A8A8A] hover:text-red-400 hover:bg-red-500/10 transition-colors",
              collapsed && "justify-center"
            )}
            title={collapsed ? "Cerrar sesión" : undefined}
          >
            <LogOut className="w-3.5 h-3.5" />
            {!collapsed && <span>Cerrar sesión</span>}
          </button>
        </form>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh bg-[#0A0A0A] text-white">
      <header className="lg:hidden sticky top-0 z-40 bg-[#0A0A0A]/95 backdrop-blur border-b border-[#1F1F1F] flex items-center justify-between px-4 h-14">
        <Link href="/" className="flex items-center gap-2">
          {logoUrl ? (
            <div className="w-8 h-8 rounded-lg bg-[#141414] flex items-center justify-center overflow-hidden ring-1 ring-[#262626]">
              <img
                src={logoUrl}
                alt="Logo"
                className="w-full h-full object-contain p-0.5"
              />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#C8A96A] to-[#8A6D3B] flex items-center justify-center">
              <span className="text-black font-bold text-xs">TS</span>
            </div>
          )}
          <span className="text-white text-sm font-semibold truncate max-w-[180px]">
            {businessName}
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="w-10 h-10 flex items-center justify-center rounded-lg text-white hover:bg-[#1A1A1A] transition-colors"
          aria-label="Abrir menú"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      <aside
        className={cn(
          "hidden lg:flex flex-col fixed top-0 left-0 bottom-0 bg-[#0F0F0F] border-r border-[#1F1F1F] transition-all duration-200 z-30",
          collapsed ? "w-[68px]" : "w-64"
        )}
      >
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          "lg:hidden fixed top-0 left-0 bottom-0 w-72 bg-[#0F0F0F] border-r border-[#1F1F1F] flex flex-col z-50 transition-transform duration-200",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-lg text-[#8A8A8A] hover:text-white hover:bg-[#1A1A1A] transition-colors z-10"
          aria-label="Cerrar menú"
        >
          <X className="w-4 h-4" />
        </button>
        {sidebarContent}
      </aside>

      <main
        className={cn(
          "transition-all duration-200 min-h-dvh",
          collapsed ? "lg:pl-[68px]" : "lg:pl-64"
        )}
      >
        {children}
      </main>
    </div>
  );
}
