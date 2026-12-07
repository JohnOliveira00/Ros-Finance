import Link from "next/link";
import { Brand } from "@/components/ui/brand";
export default function NotFound() { return <main id="conteudo" className="mx-auto max-w-lg px-6 py-20"><Brand /><h1 className="mt-12 text-3xl font-semibold">Essa página tomou outro caminho.</h1><p className="mt-4 text-muted-foreground">Volte à visão geral para continuar cuidando das suas finanças.</p><Link href="/visao-geral" className="btn btn-primary mt-6">Ir para a visão geral</Link></main>; }
