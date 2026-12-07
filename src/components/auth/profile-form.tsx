"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { updateProfile } from "@/actions/auth";
import type { AuthActionState } from "@/lib/supabase/auth-validation";

const initialState: AuthActionState = { success: false, message: "" };
const timezones = [
  { value: "America/Fortaleza", label: "Fortaleza (UTC−3)" },
  { value: "America/Sao_Paulo", label: "São Paulo / Brasília (UTC−3)" },
  { value: "America/Manaus", label: "Manaus (UTC−4)" },
  { value: "America/Rio_Branco", label: "Rio Branco (UTC−5)" },
  { value: "America/Noronha", label: "Fernando de Noronha (UTC−2)" },
];

export function ProfileForm({ name, email, timezone }: { name: string; email: string; timezone: string }) {
  const [state, formAction, pending] = useActionState(updateProfile, initialState);
  useEffect(() => {
    if (state.message) {
      if (state.success) toast.success(state.message);
      else toast.error(state.message);
    }
  }, [state]);

  return (
    <form action={formAction} className="space-y-5">
      <div className="field">
        <label className="label" htmlFor="profile-name">Seu nome</label>
        <input className="input" id="profile-name" name="name" defaultValue={name}
          autoComplete="name" required minLength={2} maxLength={80} disabled={pending} />
      </div>
      <div className="field">
        <label className="label" htmlFor="profile-email">Email da conta</label>
        <input className="input bg-[#fff8fb]!" id="profile-email" type="email" value={email} readOnly aria-describedby="profile-email-help" />
        <p id="profile-email-help" className="text-xs text-[#806c79]">O email identifica sua conta e é usado na recuperação de acesso.</p>
      </div>
      <div className="field">
        <label className="label" htmlFor="profile-timezone">Fuso horário</label>
        <select className="input" id="profile-timezone" name="timezone" defaultValue={timezone || "America/Fortaleza"} disabled={pending}>
          {timezone && !timezones.some((option) => option.value === timezone) && <option value={timezone}>{timezone}</option>}
          {timezones.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
        </select>
        <p className="text-xs text-[#806c79]">Usado para definir o dia atual e os períodos dos seus relatórios.</p>
      </div>
      {state.message && <p role={state.success ? "status" : "alert"} className={`text-sm ${state.success ? "text-emerald-700" : "text-rose-800"}`}>{state.message}</p>}
      <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Salvando…" : "Salvar perfil"}</button>
    </form>
  );
}
