import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function ForgotPasswordPage() {
  return (
    <>
      <p className="mb-3 text-xs font-bold tracking-[0.16em] text-[#9f2158] uppercase">Vamos ajudar</p>
      <h2 className="font-display text-3xl font-bold tracking-tight text-[#301b2b]">Esqueceu sua senha?</h2>
      <p className="mt-3 mb-8 text-sm leading-6 text-[#806c79]">Informe seu email e enviaremos um link para você criar uma nova senha.</p>
      <AuthForm mode="forgot-password" />
    </>
  );
}
