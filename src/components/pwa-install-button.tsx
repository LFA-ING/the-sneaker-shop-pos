"use client";

import { useEffect, useState } from "react";
import { Download, Share, Plus, X, Smartphone } from "lucide-react";

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallPWAButton({ variant = "menu" }: { variant?: "menu" | "compact" }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BIPEvent | null>(null);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Detectar iOS
    const ua = navigator.userAgent;
    const ios =
      /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;
    setIsIOS(ios);

    // Detectar si ya está instalada (standalone)
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) setInstalled(true);

    // Evento de instalación (Chrome, Edge, Android)
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);

    const installedHandler = () => setInstalled(true);
    window.addEventListener("appinstalled", installedHandler);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installedHandler);
    };
  }, []);

  async function handleInstall() {
    if (isIOS) {
      setShowIOSInstructions(true);
      return;
    }

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }

    // Fallback: instrucciones genéricas
    alert(
      "Para instalar la app, abre el menú de tu navegador (⋮ o ⋯) y busca 'Instalar app' o 'Agregar a pantalla de inicio'."
    );
  }

  if (installed) return null;

  return (
    <>
      <button
        type="button"
        onClick={handleInstall}
        className={
          variant === "compact"
            ? "inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors"
            : "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-[#8A8A8A] hover:text-white hover:bg-[#1A1A1A] transition-all mb-0.5 w-full"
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

      {showIOSInstructions && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowIOSInstructions(false)}
        >
          <div
            className="w-full max-w-md bg-[#141414] rounded-2xl border border-[#262626] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">
                Instalar en tu iPhone
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSInstructions(false)}
                className="w-8 h-8 rounded-lg text-[#666] hover:text-white hover:bg-[#1F1F1F] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-4 text-sm text-[#C8A96A]">
              <li className="flex gap-3">
                <span className="w-7 h-7 rounded-full bg-[#C8A96A] text-black font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <div>
                  <p className="text-white font-medium">
                    Abre esta página en Safari
                  </p>
                  <p className="text-xs text-[#8A8A8A] mt-1">
                    Si estás en Chrome o en otra app, copia la URL y ábrela en Safari.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="w-7 h-7 rounded-full bg-[#C8A96A] text-black font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <div>
                  <p className="text-white font-medium flex items-center gap-2">
                    Toca el botón Compartir
                    <Share className="w-4 h-4 text-[#C8A96A]" />
                  </p>
                  <p className="text-xs text-[#8A8A8A] mt-1">
                    Es el ícono del cuadro con la flecha hacia arriba, en la parte inferior de Safari.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="w-7 h-7 rounded-full bg-[#C8A96A] text-black font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <div>
                  <p className="text-white font-medium flex items-center gap-2">
                    Toca "Añadir a pantalla de inicio"
                    <Plus className="w-4 h-4 text-[#C8A96A]" />
                  </p>
                  <p className="text-xs text-[#8A8A8A] mt-1">
                    Desliza hacia abajo en el menú de compartir hasta encontrarlo.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="w-7 h-7 rounded-full bg-[#C8A96A] text-black font-bold flex items-center justify-center shrink-0">
                  4
                </span>
                <div>
                  <p className="text-white font-medium">Toca "Añadir"</p>
                  <p className="text-xs text-[#8A8A8A] mt-1">
                    Listo. La app aparecerá en tu pantalla de inicio como THE SNEAKER SHOP.
                  </p>
                </div>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSInstructions(false)}
              className="w-full h-11 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm mt-6 transition-colors"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
