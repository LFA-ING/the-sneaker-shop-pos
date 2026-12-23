"use client";

import { useState, useTransition } from "react";
import { Loader2, Mail } from "lucide-react";
import Link from "next/link";
import { login, register } from "../actions";
import { PasswordInput } from "@/components/auth/password-input";
import { PasswordGenerator } from "@/components/auth/password-generator";

type Mode = "login" | "register";

export function AuthForm() {
  const [mode, setMode] = useState<Mode>("login");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    setSuccess(null);
    formData.set("password", password);
    startTransition(async () => {
      const action = mode === "login" ? login : register;
      const result = await action(formData);
      if (result?.error) {
        setError(result.error);
      } else if ("success" in result && result.success && "message" in result) {
        setSuccess(result.message);
        setPassword("");
      }
    });
  }

  function switchMode(newMode: Mode) {
    setMode(newMode);
    setError(null);
    setSuccess(null);
    setPassword("");
  }

  return (
    <div>
      <div className="flex gap-1 p-1 bg-[#1F1F1F] rounded-lg mb-6">
        <button
          type="button"
          onClick={() => switchMode("login")}
          className={`flex-1 h-9 rounded-md text-sm font-medium transition-all ${
            mode === "login"
              ? "bg-[#C8A96A] text-black"
              : "text-[#888] hover:text-white"
          }`}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          onClick={() => switchMode("register")}
          className={`flex-1 h-9 rounded-md text-sm font-medium transition-all ${
            mode === "register"
              ? "bg-[#C8A96A] text-black"
              : "text-[#888] hover:text-white"
          }`}
        >
          Crear cuenta
        </button>
      </div>

      <h2 className="text-xl text-white mb-1">
        {mode === "login" ? "Bienvenida" : "Nueva cuenta"}
      </h2>
      <p className="text-sm text-[#888] mb-6">
        {mode === "login"
          ? "Ingresa tus credenciales para continuar"
          : "La primera cuenta registrada será la administradora"}
      </p>

      {success && (
        <div className="mb-5 p-4 rounded-lg bg-green-500/10 border border-green-500/30 flex gap-3">
          <Mail className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-green-400">Cuenta creada</p>
            <p className="text-xs text-green-400/80 mt-1">{success}</p>
          </div>
        </div>
      )}

      <form action={handleSubmit} className="space-y-5">
        {mode === "register" && (
          <div>
            <label
              htmlFor="full_name"
              className="block text-xs font-medium text-[#888] mb-1.5 uppercase tracking-wider"
            >
              Nombre completo
            </label>
            <input
              id="full_name"
              name="full_name"
              type="text"
              required
              autoComplete="name"
              placeholder="Tu nombre"
              className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] transition-colors"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="email"
            className="block text-xs font-medium text-[#888] mb-1.5 uppercase tracking-wider"
          >
            Correo electrónico
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="tu@correo.com"
            className="w-full h-11 px-4 rounded-lg border border-[#262626] bg-[#0A0A0A] text-white placeholder:text-[#555] focus:outline-none focus:ring-2 focus:ring-[#C8A96A]/30 focus:border-[#C8A96A] transition-colors"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-xs font-medium text-[#888] mb-1.5 uppercase tracking-wider"
          >
            Contraseña
          </label>
          <PasswordInput
            id="password"
            name="password"
            value={password}
            onChange={setPassword}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
          {mode === "register" && (
            <>
              <p className="text-xs text-[#666] mt-1.5">
                Mínimo 9 caracteres, una mayúscula, una minúscula, un número y un símbolo.
              </p>
              <PasswordGenerator onGenerate={setPassword} />
            </>
          )}
          {mode === "login" && (
            <div className="text-right mt-1.5">
              <Link
                href="/forgot-password"
                className="text-xs text-[#C8A96A] hover:text-[#E5D3A8] transition-colors"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-400">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="w-full h-11 rounded-lg bg-[#C8A96A] hover:bg-[#B8965A] disabled:opacity-60 disabled:cursor-not-allowed text-black font-medium text-sm transition-colors flex items-center justify-center gap-2"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {mode === "login" ? "Ingresando..." : "Creando cuenta..."}
            </>
          ) : (
            <>{mode === "login" ? "Iniciar sesión" : "Crear cuenta"}</>
          )}
        </button>
      </form>
    </div>
  );
}
