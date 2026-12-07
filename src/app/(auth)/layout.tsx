import { redirect } from "next/navigation";
import { Brand } from "@/components/ui/brand";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/configurar");

  return (
    <main className="min-h-screen bg-[#fff8fb] p-4 sm:p-8 lg:p-10">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-7xl overflow-hidden rounded-[2rem] border border-[#f0dae3] bg-white shadow-[0_24px_80px_rgba(159,33,88,0.07)] lg:grid-cols-[1fr_1.05fr]">
        <aside className="relative flex flex-col overflow-hidden bg-[#fcecf2] p-8 sm:p-12 lg:p-14">
          <Brand />
          <div className="relative z-10 my-auto py-12 lg:py-20">
            <p className="mb-5 text-xs font-bold tracking-[0.2em] text-[#9f2158] uppercase">Seu dinheiro, com mais intenção</p>
            <h1 className="font-display max-w-md text-4xl leading-[1.12] font-bold tracking-tight text-[#301b2b] sm:text-5xl">
              Mais clareza.<br />Mais possibilidades.
            </h1>
            <p className="mt-6 max-w-sm text-base leading-7 text-[#806c79]">
              Um espaço para cuidar das suas finanças e do seu salão, com a leveza que sua rotina merece.
            </p>
            <div className="mt-10 hidden max-w-sm gap-3 sm:grid sm:grid-cols-2">
              <div className="rounded-2xl border border-white bg-white/70 p-5">
                <span className="mb-4 block h-2 w-8 rounded-full bg-[#db4d86]" aria-hidden="true" />
                <p className="font-semibold text-[#301b2b]">Pessoal</p>
                <p className="mt-1 text-xs leading-5 text-[#806c79]">Seus planos e conquistas.</p>
              </div>
              <div className="rounded-2xl border border-white bg-white/70 p-5">
                <span className="mb-4 block h-2 w-8 rounded-full bg-[#9f2158]" aria-hidden="true" />
                <p className="font-semibold text-[#301b2b]">Meu Salão</p>
                <p className="mt-1 text-xs leading-5 text-[#806c79]">Seu negócio em equilíbrio.</p>
              </div>
            </div>
          </div>
          <p className="relative z-10 hidden text-xs text-[#806c79] lg:block">Organização para viver e empreender melhor.</p>
          <div aria-hidden="true" className="pointer-events-none absolute -right-32 -bottom-40 h-96 w-96 rounded-full border-[50px] border-[#f8d8e5]/70" />
        </aside>
        <section className="flex items-center justify-center px-6 py-12 sm:px-12 lg:px-16">
          <div className="w-full max-w-sm">{children}</div>
        </section>
      </div>
    </main>
  );
}
