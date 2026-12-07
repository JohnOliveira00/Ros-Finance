"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signIn, signUp, requestPasswordReset, updatePassword } from "@/actions/auth";
import type { AuthActionState } from "@/lib/supabase/auth-validation";

type Mode = "sign-in" | "sign-up" | "forgot-password" | "reset-password";

const actions = {
  "sign-in": signIn,
  "sign-up": signUp,
  "forgot-password": requestPasswordReset,
  "reset-password": updatePassword,
};

const labels = {
  "sign-in": "Entrar na minha conta",
  "sign-up": "Criar minha conta",
  "forgot-password": "Enviar link de recuperação",
  "reset-password": "Salvar nova senha",
};

const initialState: AuthActionState = { success: false, message: "" };

export function AuthForm({ mode, next = "/visao-geral" }: { mode: Mode; next?: string }) {
  const [state, formAction, pending] = useActionState(actions[mode], initialState);
  const [showPassword, setShowPassword] = useState(false);
  const hasPassword = mode !== "forgot-password";
  const hasEmail = mode !== "reset-password";

  return (
    <form action={formAction} className="space-y-5">
      {mode === "sign-in" && <input type="hidden" name="next" value={next} />}
      {mode === "sign-up" && (
        <div className="field">
          <label className="label" htmlFor="auth-name">Seu nome</label>
          <input className="input" id="auth-name" name="name" type="text" autoComplete="name"
            placeholder="Como podemos chamar você?" minLength={2} maxLength={80} required disabled={pending} />
        </div>
      )}
      {hasEmail && (
        <div className="field">
          <label className="label" htmlFor="auth-email">Email</label>
          <input className="input" id="auth-email" name="email" type="email" autoComplete="email"
            placeholder="voce@exemplo.com" maxLength={254} required disabled={pending} />
        </div>
      )}
      {hasPassword && (
        <div className="field">
          <div className="flex items-center justify-between gap-3">
            <label className="label" htmlFor="auth-password">{mode === "reset-password" ? "Nova senha" : "Senha"}</label>
            {mode === "sign-in" && (
              <Link href="/recuperar-senha" className="text-sm font-semibold text-[#9f2158] hover:underline">Esqueci minha senha</Link>
            )}
          </div>
          <div className="relative">
            <input className="input pr-20!" id="auth-password" name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
              aria-describedby={mode !== "sign-in" ? "password-hint" : undefined}
              placeholder="Pelo menos 8 caracteres" minLength={8} maxLength={128} required disabled={pending} />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-3 text-xs font-semibold text-[#806c79] hover:text-[#9f2158]">
              {showPassword ? "Ocultar" : "Mostrar"}
            </button>
          </div>
          {mode !== "sign-in" && <p className="text-xs text-[#806c79]" id="password-hint">Use de 8 a 128 caracteres. Escolha uma senha que você não usa em outros sites.</p>}
        </div>
      )}
      {state.message && (
        <div role={state.success ? "status" : "alert"}
          className={`rounded-xl border p-4 text-sm leading-relaxed ${state.success ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-rose-200 bg-rose-50 text-rose-900"}`}>
          {state.message}
        </div>
      )}
      {state.success && mode === "reset-password" ? (
        <Link href="/visao-geral" className="btn btn-primary w-full justify-center">Acessar minhas finanças</Link>
      ) : (
        <button type="submit" className="btn btn-primary w-full justify-center" disabled={pending || state.success}>
          {pending ? "Aguarde…" : labels[mode]}
        </button>
      )}
      <div className="text-center text-sm leading-relaxed text-[#806c79]">
        {mode === "sign-in" ? (
          <>Ainda não tem uma conta? <Link className="font-semibold text-[#9f2158] hover:underline" href="/cadastro">Comece por aqui</Link></>
        ) : (
          <Link className="font-semibold text-[#9f2158] hover:underline" href="/entrar">Voltar para entrar</Link>
        )}
      </div>
    </form>
  );
}
