"use client";

import { useState, useRef, useTransition } from "react";
import { Upload, Loader2, X, Check } from "lucide-react";
import { toast } from "sonner";

type Props = {
  currentUrl: string | null;
  onUploaded: (url: string) => void;
  bucket?: string;
  maxSizeMB?: number;
};

export function LogoUploader({
  currentUrl,
  onUploaded,
  bucket = "product-images",
  maxSizeMB = 2,
}: Props) {
  const [preview, setPreview] = useState<string | null>(currentUrl);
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

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload-logo", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        toast.error(data.error ?? "Error al subir");
        return;
      }

      setPreview(data.url);
      onUploaded(data.url);
      toast.success("Logo actualizado");
    } catch {
      toast.error("Error al subir imagen");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-[#8A8A8A] uppercase tracking-wider">
        Logo
      </label>

      {preview ? (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0A0A0A] border border-[#262626]">
          <div className="w-20 h-20 rounded-lg bg-[#141414] flex items-center justify-center overflow-hidden shrink-0">
            <img
              src={preview}
              alt="Logo"
              className="max-w-full max-h-full object-contain"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white truncate">Logo actual</p>
            <p className="text-xs text-[#666] truncate">{preview}</p>
          </div>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={isUploading}
            className="h-9 px-3 rounded-lg bg-[#C8A96A]/10 hover:bg-[#C8A96A]/20 text-[#C8A96A] text-xs font-medium transition-colors disabled:opacity-40"
          >
            Cambiar
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          className="w-full p-6 rounded-lg border-2 border-dashed border-[#262626] hover:border-[#C8A96A]/50 hover:bg-[#C8A96A]/5 transition-colors flex flex-col items-center gap-2 disabled:opacity-40"
        >
          {isUploading ? (
            <Loader2 className="w-6 h-6 text-[#C8A96A] animate-spin" />
          ) : (
            <Upload className="w-6 h-6 text-[#666]" />
          )}
          <p className="text-sm text-white">
            {isUploading ? "Subiendo..." : "Subir logo"}
          </p>
          <p className="text-xs text-[#666]">
            PNG, JPG, WEBP · máx. {maxSizeMB}MB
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
