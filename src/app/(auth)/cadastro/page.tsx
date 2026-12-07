import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Criar conta" };

export default async function SignUpPage() {
  if (await getCurrentUser()) redirect("/visao-geral");
  return (
    <>
      <p className="mb-3 text-xs font-bold tracking-[0.16em] text-[#9f2158] uppercase">Um novo começo</p>
      <h2 className="font-display text-3xl font-bold tracking-tight text-[#301b2b]">Crie seu espaço.</h2>
      <p className="mt-3 mb-8 text-sm leading-6 text-[#806c79]">Organize seu dinheiro e acompanhe seus objetivos em um só lugar.</p>
      <AuthForm mode="sign-up" />
    </>
  );
}
