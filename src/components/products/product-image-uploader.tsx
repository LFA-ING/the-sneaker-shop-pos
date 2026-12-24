"use client";

import { useState, useRef } from "react";
import { Upload, Loader2, Image as ImageIcon, X } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

type Props = {
  productId: string | null;
  currentUrl?: string | null;
  onUploaded?: (url: string) => void;
  maxSizeMB?: number;
};

export function ProductImageUploader({
  productId,
  currentUrl,
  onUploaded,
  maxSizeMB = 5,
}: Props) {
  const [preview, setPreview] = useState<string | null>(currentUrl ?? null);
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Solo se permiten imágenes");
      return;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      toast.error(`Máximo ${maxSizeMB}MB`);
      return;
    }

    if (!productId) {
      toast.error("Guarda el producto primero para agregar imágenes");
      return;
    }

    setIsUploading(true);
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        toast.error("Sesión expirada. Inicia sesión de nuevo.");
        return;
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("product_id", productId);

      const res = await fetch("/api/upload-product-image", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        toast.error(data.error ?? "Error al subir");
        return;
      }

      setPreview(data.url);
      onUploaded?.(data.url);
      toast.success("Imagen subida");
    } catch {
      toast.error("Error al subir imagen");
    } finally {
      setIsUploading(false);
    }
  }

  function clearPreview() {
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-[#8A8A8A] uppercase tracking-wider">
        Imagen del producto
      </label>

      {preview ? (
        <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[#0A0A0A] border border-[#262626] group">
          <img
            src={preview}
            alt="Producto"
            className="w-full h-full object-contain"
          />
          <button
            type="button"
            onClick={clearPreview}
            className="absolute top-2 right-2 w-8 h-8 rounded-lg bg-black/70 text-white hover:bg-red-500/80 transition-colors flex items-center justify-center"
            aria-label="Quitar imagen"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={isUploading}
            className="absolute bottom-2 right-2 h-9 px-3 rounded-lg bg-black/70 text-white text-xs font-medium hover:bg-black/90 transition-colors disabled:opacity-40"
          >
            {isUploading ? "Subiendo..." : "Cambiar"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading || !productId}
          className="w-full aspect-square rounded-xl border-2 border-dashed border-[#262626] hover:border-[#C8A96A]/50 hover:bg-[#C8A96A]/5 transition-colors flex flex-col items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isUploading ? (
            <Loader2 className="w-8 h-8 text-[#C8A96A] animate-spin" />
          ) : (
            <ImageIcon className="w-8 h-8 text-[#555]" />
          )}
          <p className="text-sm text-white">
            {isUploading
              ? "Subiendo..."
              : productId
              ? "Subir imagen"
              : "Guarda primero"}
          </p>
          <p className="text-xs text-[#666]">
            {productId ? `PNG, JPG, WEBP · máx ${maxSizeMB}MB` : "Después de crear el producto"}
          </p>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
    </div>
  );
}
