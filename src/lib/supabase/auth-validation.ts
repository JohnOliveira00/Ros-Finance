import { z } from "zod";

export type AuthActionState = { success: boolean; message: string };

export const emailSchema = z.string({ error: "Informe um email válido." }).trim()
  .max(254, "O email deve ter no máximo 254 caracteres.")
  .pipe(z.email("Informe um email válido."));
export const passwordSchema = z.string({ error: "Informe sua senha." })
  .min(8, "A senha deve ter pelo menos 8 caracteres.")
  .max(128, "A senha deve ter no máximo 128 caracteres.");
export const nameSchema = z.string({ error: "Informe seu nome." }).trim()
  .min(2, "Informe seu nome com pelo menos 2 caracteres.")
  .max(80, "O nome deve ter no máximo 80 caracteres.");
export const timezoneSchema = z.string({ error: "Selecione um fuso horário válido." })
  .max(100, "Selecione um fuso horário válido.").refine((value) => {
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}, "Selecione um fuso horário válido.");

export const signInSchema = z.object({ email: emailSchema, password: passwordSchema });
export const signUpSchema = signInSchema.extend({ name: nameSchema });
export const profileSchema = z.object({ name: nameSchema, timezone: timezoneSchema });
