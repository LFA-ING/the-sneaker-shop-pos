"use client";

import { useEffect, useState } from "react";
import { Download, Smartphone } from "lucide-react";
import { toast } from "sonner";

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallPWAButton({ variant = "menu" }: { variant?: "menu" | "compact" }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) {
      setInstalled(true);
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);

    const installedHandler = () => setInstalled(true);
    window.addEventListener("appinstalled", installedHandler);

    // Detectar si el navegador soporta instalación
    const timer = setTimeout(() => {
      if (!deferredPrompt) {
        // Safari iOS u otros no disparan el evento: dejamos el botón visible
        // pero el click hará fallback
        setSupported(true);
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installedHandler);
    };
  }, [deferredPrompt]);

  async function handleInstall() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }

    // Fallback automático sin instrucciones largas
    try {
      await navigator.clipboard.writeText(window.location.origin);
      toast.success(
        "URL copiada. Si tu navegador no mostró la instalación automática, abre el menú y elige 'Instalar app' o 'Añadir a pantalla de inicio'.",
        { duration: 5000 }
      );
    } catch {
      toast(
        "Abre el menú de tu navegador y elige 'Instalar app' o 'Añadir a pantalla de inicio'.",
        { duration: 5000 }
      );
    }
  }

  if (installed) return null;

  return (
    <button
      type="button"
      onClick={handleInstall}
      className={
        variant === "compact"
          ? "inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors"
          : "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-[#C8A96A] hover:text-white hover:bg-[#C8A96A]/10 border border-[#C8A96A]/30 hover:border-[#C8A96A] transition-all mb-0.5 w-full"
      }
    >
      {variant === "compact" ? (
        <>
          <Download className="w-4 h-4" />
          Instalar aplicación
        </>
      ) : (
        <>
          <Smartphone className="w-4 h-4 shrink-0" />
          <span className="truncate flex-1 text-left">Instalar app</span>
        </>
      )}
    </button>
  );
}
