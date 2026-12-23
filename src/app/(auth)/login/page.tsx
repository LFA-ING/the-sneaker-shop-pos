import { Suspense } from "react";
import { AuthForm } from "./auth-form";

async function ErrorBanner({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const errorMessage =
    params.error === "auth_callback_failed"
      ? "El enlace de confirmación expiró o no es válido. Intenta iniciar sesión o crea la cuenta de nuevo."
      : null;

  if (!errorMessage) return null;

  return (
    <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-400">
      {errorMessage}
    </div>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#0A0A0A] px-4 py-8 sm:py-12 relative overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(200,169,106,0.12), transparent 70%)",
        }}
      />

      <div className="w-full max-w-md relative">
        <div className="text-center mb-8 sm:mb-10">
          <div className="mb-4 flex justify-center">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-[#141414] border border-[#262626] flex items-center justify-center overflow-hidden p-2 shadow-lg shadow-[#C8A96A]/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icon-512.png"
                alt="THE SNEAKER SHOP"
                className="w-full h-full object-contain"
              />
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            THE SNEAKER SHOP
          </h1>
          <p className="mt-2 text-[10px] sm:text-xs tracking-[0.35em] text-[#C8A96A] uppercase">
            Sistema de ventas
          </p>
        </div>

        <Suspense fallback={null}>
          <ErrorBanner searchParams={searchParams} />
        </Suspense>

        <div className="bg-[#141414] rounded-2xl border border-[#262626] p-6 sm:p-8 shadow-2xl shadow-black/50">
          <AuthForm />
        </div>

        <p className="text-center text-xs text-[#555] mt-6 sm:mt-8">
          Sistema exclusivo para personal autorizado
        </p>
      </div>
    </div>
  );
}
