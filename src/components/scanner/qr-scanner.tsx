"use client";

import { useEffect, useRef, useState } from "react";
import { X, Camera, Loader2, AlertCircle, SwitchCamera } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  onScan: (code: string) => void;
};

export function QRScanner({ open, onClose, onScan }: Props) {
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const containerId = "qr-scanner-container";
  const scannedRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    scannedRef.current = false;
    setError(null);
    setStarting(true);

    (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!mounted) return;

        const scanner = new Html5Qrcode(containerId);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode },
          {
            fps: 10,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const size = Math.min(viewfinderWidth, viewfinderHeight) * 0.7;
              return { width: size, height: size };
            },
            aspectRatio: 1,
          },
          (decodedText) => {
            if (scannedRef.current) return;
            scannedRef.current = true;
            onScan(decodedText);
            scanner
              .stop()
              .then(() => {
                scanner.clear();
                onClose();
              })
              .catch(() => {});
          },
          () => {
            // ignorar errores intermitentes de lectura
          }
        );

        if (mounted) setStarting(false);
      } catch (err: unknown) {
        console.error("Scanner error:", err);
        const message = (err as Error)?.message ?? "";
        if (message.includes("Permission") || message.includes("NotAllowed")) {
          setError(
            "Permiso de cámara denegado. Abre los ajustes del navegador y permite el acceso a la cámara."
          );
        } else if (message.includes("NotFound") || message.includes("Requested device not found")) {
          setError("No se encontró ninguna cámara en este dispositivo.");
        } else {
          setError(
            "No se pudo iniciar la cámara. Verifica que estés en HTTPS y que hayas concedido el permiso."
          );
        }
        setStarting(false);
      }
    })();

    return () => {
      mounted = false;
      const scanner = scannerRef.current;
      if (scanner) {
        scanner
          .stop()
          .catch(() => {})
          .finally(() => scanner.clear());
        scannerRef.current = null;
      }
    };
  }, [open, onScan, onClose, facingMode]);

  async function switchCamera() {
    const scanner = scannerRef.current;
    if (scanner) {
      try {
        await scanner.stop();
        scanner.clear();
      } catch {
        // ignorar
      }
      scannerRef.current = null;
    }
    setFacingMode((m) => (m === "environment" ? "user" : "environment"));
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4"
      onClick={() => !starting && onClose()}
    >
      <div
        className="w-full max-w-md bg-[#141414] rounded-2xl border border-[#262626] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-[#C8A96A]" />
            <h3 className="text-lg font-semibold text-white">Escanear código</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={switchCamera}
              disabled={starting}
              className="w-8 h-8 rounded-lg text-[#666] hover:text-white hover:bg-[#1F1F1F] transition-colors flex items-center justify-center disabled:opacity-40"
              aria-label="Cambiar cámara"
              title="Cambiar cámara"
            >
              <SwitchCamera className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg text-[#666] hover:text-white hover:bg-[#1F1F1F] transition-colors flex items-center justify-center"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {error ? (
          <div className="p-8 text-center">
            <AlertCircle className="w-12 h-12 mx-auto mb-3 text-red-400" />
            <p className="text-sm text-white mb-2">No se puede usar la cámara</p>
            <p className="text-xs text-[#8A8A8A] mb-6">{error}</p>
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black text-sm font-medium transition-colors"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <>
            <div className="relative aspect-square bg-black">
              <div id={containerId} className="w-full h-full" />
              {starting && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                  <div className="text-center">
                    <Loader2 className="w-8 h-8 text-[#C8A96A] animate-spin mx-auto mb-2" />
                    <p className="text-xs text-[#8A8A8A]">Iniciando cámara...</p>
                  </div>
                </div>
              )}
              {!starting && (
                <div
                  aria-hidden
                  className="absolute inset-0 pointer-events-none flex items-center justify-center"
                >
                  <div className="w-[70%] h-[70%] border-2 border-[#C8A96A] rounded-2xl relative">
                    <div className="absolute -top-px -left-px w-6 h-6 border-t-2 border-l-2 border-[#C8A96A] rounded-tl-2xl" />
                    <div className="absolute -top-px -right-px w-6 h-6 border-t-2 border-r-2 border-[#C8A96A] rounded-tr-2xl" />
                    <div className="absolute -bottom-px -left-px w-6 h-6 border-b-2 border-l-2 border-[#C8A96A] rounded-bl-2xl" />
                    <div className="absolute -bottom-px -right-px w-6 h-6 border-b-2 border-r-2 border-[#C8A96A] rounded-br-2xl" />
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 text-center">
              <p className="text-xs text-[#8A8A8A]">
                Apunta la cámara al código QR o de barras del producto
              </p>
              <p className="text-[10px] text-[#555] mt-1">
                Si no se escanea, mantén el código dentro del recuadro dorado
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
