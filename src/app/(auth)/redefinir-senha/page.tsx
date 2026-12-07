import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Redefinir senha" };

export default async function ResetPasswordPage() {
  const user = await getCurrentUser();
  return (
    <>
      <p className="mb-3 text-xs font-bold tracking-[0.16em] text-[#9f2158] uppercase">Seu acesso</p>
      <h2 className="font-display text-3xl font-bold tracking-tight text-[#301b2b]">Uma nova senha.</h2>
      <p className="mt-3 mb-8 text-sm leading-6 text-[#806c79]">
        {user ? "Escolha uma senha segura para proteger suas finanças." : "Abra o link enviado ao seu email para definir uma nova senha. Se ele expirou, solicite outro."}
      </p>
      {user ? <AuthForm mode="reset-password" /> : (
        <Link className="btn btn-primary w-full justify-center" href="/recuperar-senha">Solicitar novo link</Link>
      )}
    </>
  );
}
