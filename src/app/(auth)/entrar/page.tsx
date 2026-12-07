import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getCurrentUser } from "@/lib/auth";
import { sanitizeLocalRedirect } from "@/lib/supabase/redirect";

export const metadata: Metadata = { title: "Entrar" };

export default async function SignInPage({ searchParams }: {
  searchParams: Promise<{ erro?: string; next?: string }>;
}) {
  const params = await searchParams;
  const next = sanitizeLocalRedirect(params.next);
  if (await getCurrentUser()) redirect(next);

  return (
    <>
      <p className="mb-3 text-xs font-bold tracking-[0.16em] text-[#9f2158] uppercase">Boas-vindas de volta</p>
      <h2 className="font-display text-3xl font-bold tracking-tight text-[#301b2b]">Seu próximo passo<br />começa aqui.</h2>
      <p className="mt-3 mb-8 text-sm leading-6 text-[#806c79]">Entre para acompanhar suas finanças.</p>
      {params.erro === "link-invalido" && (
        <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          Este link é inválido ou expirou. Solicite um novo link de recuperação ou tente entrar.
        </p>
      )}
      <AuthForm mode="sign-in" next={next} />
    </>
  );
}
