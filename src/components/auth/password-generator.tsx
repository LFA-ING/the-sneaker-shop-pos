"use client";

import { useState } from "react";
import { Check, Copy, RefreshCw, Shield } from "lucide-react";
import { toast } from "sonner";

type Props = {
  onGenerate: (password: string) => void;
};

function generateStrongPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*?-_+=";
  const all = upper + lower + digits + symbols;

  let password = "";
  password += upper[Math.floor(Math.random() * upper.length)];
  password += lower[Math.floor(Math.random() * lower.length)];
  password += digits[Math.floor(Math.random() * digits.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];

  const length = 16;
  for (let i = password.length; i < length; i++) {
    password += all[Math.floor(Math.random() * all.length)];
  }

  return password
    .split("")
    .sort(() => Math.random() - 0.5)
    .join("");
}

export function PasswordGenerator({ onGenerate }: Props) {
  const [generated, setGenerated] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function handleGenerate() {
    const pwd = generateStrongPassword();
    setGenerated(pwd);
    onGenerate(pwd);
    setCopied(false);
  }

  async function handleCopy() {
    if (!generated) return;
    try {
      await navigator.clipboard.writeText(generated);
      setCopied(true);
      toast.success("Contraseña copiada al portapapeles");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("No se pudo copiar. Selecciónala manualmente.");
    }
  }

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={handleGenerate}
        className="inline-flex items-center gap-1.5 text-xs text-[#C8A96A] hover:text-[#E5D3A8] transition-colors"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Generar contraseña segura
      </button>

      {generated && (
        <div className="mt-3 p-3 rounded-lg bg-[#0A0A0A] border border-[#262626]">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-[10px] text-green-400 uppercase tracking-wider">
              <Shield className="w-3 h-3" />
              Contraseña segura
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="text-[#C8A96A] hover:text-[#E5D3A8] transition-colors"
              aria-label="Copiar contraseña"
            >
              {copied ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
          <p className="font-mono text-xs text-white break-all">{generated}</p>
          <p className="text-[10px] text-[#666] mt-2">
            Guárdala en tu gestor de contraseñas antes de continuar.
          </p>
        </div>
      )}
    </div>
  );
}
