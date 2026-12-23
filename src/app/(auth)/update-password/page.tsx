"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Supabase emite PASSWORD_RECOVERY cuando el usuario llega desde el enlace
    const supabase = createClient();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setReady(true);
      }
    });

    // Si ya hay sesión activa (por el callback), también permitir
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 9) {
      setError("La contraseña debe tener al menos 9 caracteres");
      return;
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden");
      return;
    }

    startTransition(async () => {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setError("No se pudo actualizar la contraseña. El enlace puede haber expirado.");
        return;
      }

      setDone(true);
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    });
  }

  if (!ready) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#0A0A0A] px-4">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-[#C8A96A] animate-spin mx-auto mb-4" />
          <p className="text-sm text-[#8A8A8A]">Verificando enlace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#0A0A0A] px-4 py-8">
      <div className="w-full max-w-md">
        <div className="bg-[#141414] rounded-2xl border border-[#262626] p-6 sm:p-8">
          {done ? (
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/10 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-green-400" />
              </div>
              <h2 className="text-xl font-semibold text-white mb-2">
                Contraseña actualizada
              </h2>
              <p className="text-sm text-[#8A8A8A]">
                Redirigiendo al inicio de sesión...
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-[#C8A96A]/10 flex items-center justify-center">
                  <Lock className="w-5 h-5 text-[#C8A96A]" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-white">
                    Nueva contraseña
                  </h1>
                  <p className="text-xs text-[#8A8A8A]">
                    Mínimo 9 caracteres, mayúscula, minúscula, número y símbolo
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                    Nueva contraseña
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoFocus
                    placeholder="••••••••"
                    className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                    Confirmar contraseña
                  </label>
                  <input
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A]"
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-400">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full h-11 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-60 text-black font-medium text-sm transition-colors flex items-center justify-center gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Actualizando...
                    </>
                  ) : (
                    <>Guardar nueva contraseña</>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
