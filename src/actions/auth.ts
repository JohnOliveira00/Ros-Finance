"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAppOrigin, sanitizeLocalRedirect } from "@/lib/supabase/redirect";
import {
  emailSchema, passwordSchema, profileSchema, signInSchema, signUpSchema,
  type AuthActionState,
} from "@/lib/supabase/auth-validation";

const unavailable = { success: false, message: "Não foi possível conectar. Tente novamente em instantes." };

function checkConfiguration() {
  if (!isSupabaseConfigured()) redirect("/configurar");
}

function authError(code?: string): AuthActionState {
  if (code === "email_not_confirmed") {
    return { success: false, message: "Confirme seu email antes de entrar. Verifique também a caixa de spam." };
  }
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit") {
    return { success: false, message: "Muitas tentativas. Aguarde alguns minutos e tente novamente." };
  }
  return { success: false, message: "Não foi possível concluir. Confira os dados e tente novamente." };
}

export async function signIn(_previousState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  checkConfiguration();
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error?.code === "invalid_credentials") {
      return { success: false, message: "Email ou senha incorretos." };
    }
    if (error) return authError(error.code);
  } catch { return unavailable; }

  revalidatePath("/", "layout");
  redirect(sanitizeLocalRedirect(formData.get("next")));
}

export async function signUp(_previousState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  checkConfiguration();
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"), password: formData.get("password"), name: formData.get("name"),
  });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };

  let hasSession = false;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.name, timezone: "America/Fortaleza" },
        emailRedirectTo: `${getAppOrigin()}/auth/callback`,
      },
    });
    if (error) return authError(error.code);
    hasSession = Boolean(data.session);
  } catch { return unavailable; }

  if (hasSession) {
    revalidatePath("/", "layout");
    redirect("/visao-geral");
  }
  return { success: true, message: "Verifique seu email para confirmar o cadastro. Se já tem uma conta, entre ou recupere sua senha." };
}

export async function requestPasswordReset(_previousState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  checkConfiguration();
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { success: false, message: "Informe um email válido." };

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${getAppOrigin()}/auth/callback?next=/redefinir-senha`,
    });
    if (error) return authError(error.code);
  } catch { return unavailable; }
  return { success: true, message: "Se esse email estiver cadastrado, você receberá um link para redefinir sua senha." };
}

export async function updatePassword(_previousState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  await requireUser();
  const parsed = passwordSchema.safeParse(formData.get("password"));
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password: parsed.data });
    if (error?.code === "same_password") {
      return { success: false, message: "Escolha uma senha diferente da atual." };
    }
    if (error) return authError(error.code);
  } catch { return unavailable; }
  revalidatePath("/", "layout");
  return { success: true, message: "Senha atualizada. Você já pode acessar suas finanças." };
}

export async function updateProfile(_previousState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    timezone: formData.get("timezone") ?? user.user_metadata.timezone ?? "America/Fortaleza",
  });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({
      data: { full_name: parsed.data.name, timezone: parsed.data.timezone },
    });
    if (error) return authError(error.code);
  } catch { return unavailable; }
  revalidatePath("/", "layout");
  return { success: true, message: "Perfil atualizado." };
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw new Error("Não foi possível encerrar a sessão. Tente novamente.");
  }
  revalidatePath("/", "layout");
  redirect("/entrar");
}
