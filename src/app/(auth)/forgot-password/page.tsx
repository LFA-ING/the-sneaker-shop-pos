"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const supabase = createClient();
      const origin = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/auth/callback?next=/update-password`,
      });

      if (error) {
        setError("No se pudo enviar el correo. Verifica el correo e intenta de nuevo.");
        return;
      }

      setSent(true);
    });
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#0A0A0A] px-4 py-8">
      <div className="w-full max-w-md">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-sm text-[#8A8A8A] hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a iniciar sesión
        </Link>

        <div className="bg-[#141414] rounded-2xl border border-[#262626] p-6 sm:p-8">
          {sent ? (
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/10 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-green-400" />
              </div>
              <h2 className="text-xl font-semibold text-white mb-2">
                Correo enviado
              </h2>
              <p className="text-sm text-[#8A8A8A] mb-6">
                Revisa tu bandeja de entrada y haz clic en el enlace para
                restablecer tu contraseña.
              </p>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] text-black font-medium text-sm transition-colors"
              >
                Volver al inicio de sesión
              </Link>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-[#C8A96A]/10 flex items-center justify-center">
                  <Mail className="w-5 h-5 text-[#C8A96A]" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-white">
                    Recuperar contraseña
                  </h1>
                  <p className="text-xs text-[#8A8A8A]">
                    Te enviaremos un enlace a tu correo
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#8A8A8A] mb-1.5 uppercase tracking-wider">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoFocus
                    placeholder="tu@correo.com"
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
                      Enviando...
                    </>
                  ) : (
                    <>Enviar enlace de recuperación</>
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
