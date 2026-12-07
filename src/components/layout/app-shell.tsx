"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useState, useTransition } from "react";
import { ArrowDownLeft, ArrowRight, ArrowRightLeft, ChartNoAxesCombined, ChevronRight, Home, LayoutDashboard, LogOut, Menu, PanelLeftClose, Plus, Scissors, Settings2, ShieldCheck, Tags, Target, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { signOut } from "@/actions/auth";
import { Brand } from "@/components/ui/brand";
import { Dialog } from "@/components/ui/dialog";
import { OfflineNotice } from "@/components/ui/offline-notice";
import { TransactionForm } from "@/components/finance/transaction-form";
import { contextLabel } from "@/lib/format";
import { financeHref, type FinancePageName } from "@/lib/navigation";
import type { FinanceContext, FinanceData, Period, TransactionType } from "@/types/finance";

export const navigation = [
  { path:"visao-geral",label:"Visão geral",icon:LayoutDashboard },{ path:"transacoes",label:"Transações",icon:ArrowRightLeft },{ path:"categorias",label:"Categorias",icon:Tags },{ path:"orcamentos",label:"Orçamentos",icon:Wallet },{ path:"metas",label:"Metas e investimentos",icon:Target },{ path:"relatorios",label:"Relatórios",icon:ChartNoAxesCombined },{ path:"configuracoes",label:"Configurações",icon:Settings2 },
] satisfies { path: FinancePageName; label: string; icon: typeof Home }[];
const QuickActionContext = createContext<(type?:TransactionType)=>void>(()=>{});
export function useQuickTransaction() { return useContext(QuickActionContext); }

function persistFilterPreference(key: "context" | "period", value: string) {
  document.cookie = `rose-${key}=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function AppShell({ context, period, data, page, name, timezone, demo = false, children }: { context:FinanceContext;period:Period;data:FinanceData;page:string;name:string;timezone:string;demo?:boolean;children:React.ReactNode }) {
  const router = useRouter(); const pathname = usePathname(); const searchParams = useSearchParams();
  const [collapsed,setCollapsed] = useState(false); const [mobile,setMobile] = useState(false); const [transactionType,setTransactionType] = useState<TransactionType | null>(null); const [pending,startTransition] = useTransition();
  const title = navigation.find(item=>item.path===page)?.label ?? "Contas financeiras";
  const href = (path: FinancePageName) => financeHref(path, context, period, demo);
  const closeTransaction = useCallback(()=>{setTransactionType(null);router.refresh();},[router]);
  const openTransaction = useCallback((type:TransactionType="expense")=>{if(demo){toast.info("A demonstração é somente leitura. Crie sua conta para registrar suas próprias finanças.");return;}setTransactionType(type);},[demo]);
  function changeFilter(key:"context"|"period",value:string) { const params = new URLSearchParams(searchParams.toString());params.set(key,value);params.delete("category");params.delete("start");params.delete("end");if(!demo)persistFilterPreference(key,value);startTransition(()=>router.replace(`${pathname}?${params}`,{scroll:false})); }
  return <QuickActionContext.Provider value={openTransaction}><div className="min-h-dvh">
    {demo && <div className="no-print flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-primary px-4 py-2 text-center text-xs text-white"><span><strong>Demonstração</strong> · Dados fictícios, somente leitura</span><Link href="/cadastro" className="inline-flex items-center gap-1 font-semibold underline underline-offset-4">Criar meu espaço <ArrowRight size={12}/></Link></div>}
    {mobile && <button onClick={()=>setMobile(false)} aria-label="Fechar menu" className="no-print fixed inset-0 z-40 bg-foreground/30 lg:hidden" />}
    <aside className={`no-print fixed top-0 bottom-0 left-0 z-50 flex flex-col border-r border-border bg-white px-4 py-7 transition-[width,transform] duration-200 ${collapsed ? "lg:w-22" : "lg:w-60"} ${mobile ? "translate-x-0" : "-translate-x-full lg:translate-x-0"} w-64 ${demo ? "lg:top-8" : ""}`}>
      <div className="mb-10 flex items-center justify-between px-2"><Link href={href("visao-geral")} aria-label="Rosé Finance · Visão geral"><Brand compact={collapsed}/></Link><button className="icon-button lg:hidden" aria-label="Fechar navegação" onClick={()=>setMobile(false)}><X size={18}/></button></div>
      {!collapsed && <span className="eyebrow mb-3 px-3">Seu espaço financeiro</span>}
      <nav aria-label="Navegação principal" className="space-y-1">{navigation.map(item=><Link key={item.path} href={href(item.path)} data-active={page===item.path || (item.path==="configuracoes" && page==="contas")} aria-current={page===item.path ? "page" : undefined} title={collapsed ? item.label : undefined} className="nav-link" onClick={()=>setMobile(false)}><item.icon size={18} strokeWidth={1.65} className="shrink-0"/>{!collapsed && item.label}</Link>)}</nav>
      <div className="mt-auto pt-12">{!collapsed && <div className="mb-6 rounded-2xl bg-background p-4"><ShieldCheck size={18} className="mb-2 text-primary"/><p className="mb-1 text-xs font-semibold">Um espaço só seu.</p><p className="text-[11px] leading-relaxed text-muted-foreground">Vida pessoal e salão, cada um no seu lugar.</p></div>}<button className="icon-button mx-auto mb-5 hidden lg:grid" onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed ? "Expandir menu" : "Recolher menu"}>{collapsed ? <ChevronRight size={17}/> : <PanelLeftClose size={17}/>}</button><div className="flex items-center gap-3 border-t pt-5"><Link href={href("configuracoes")} className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-primary" aria-label="Meu perfil">{name.split(" ").slice(0,2).map(part=>part[0]).join("").toUpperCase()}</Link>{!collapsed && <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{name}</p><p className="mt-1 text-[10px] text-muted-foreground">{demo ? "Perfil demonstrativo" : "Seu espaço pessoal"}</p></div>}{!collapsed && (demo ? <Link href="/entrar" className="icon-button" aria-label="Sair da demonstração"><LogOut size={16}/></Link> : <form action={signOut}><button className="icon-button" aria-label="Sair da conta"><LogOut size={16}/></button></form>)}</div></div>
    </aside>
    <main id="conteudo" className={`min-w-0 px-4 pb-24 transition-[margin] sm:px-7 lg:pb-10 xl:px-9 ${collapsed ? "lg:ml-22" : "lg:ml-60"}`}>
      <header className="no-print mx-auto flex max-w-375 flex-wrap items-center justify-between gap-4 border-b border-border py-5 sm:py-6"><div className="flex items-center gap-3"><button className="icon-button lg:hidden" aria-label="Abrir navegação" onClick={()=>setMobile(true)}><Menu size={20}/></button><div><div className="mb-1 hidden text-[10px] font-medium tracking-widest text-muted-foreground uppercase sm:block">Seu dinheiro, com propósito</div><h1 className="font-display text-lg font-bold tracking-tight">{title}</h1></div></div><div className="flex flex-wrap items-center gap-2 sm:gap-3"><div className="relative flex h-11 w-53 rounded-xl border border-border bg-[#f8eef3] p-1" role="group" aria-label="Contexto financeiro"><span aria-hidden className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg border border-border bg-white shadow-sm transition-transform duration-200 ${context === "salon" ? "translate-x-full" : ""}`}/>{([{value:"personal",label:"Pessoal",icon:Home},{value:"salon",label:"Meu Salão",icon:Scissors}] as const).map(item=><button key={item.value} type="button" onClick={()=>changeFilter("context",item.value)} aria-pressed={context===item.value} disabled={pending} className={`relative z-10 flex flex-1 items-center justify-center gap-2 rounded-lg text-xs font-semibold ${context===item.value ? "text-primary" : "text-muted-foreground"}`}><item.icon size={15}/>{item.label}</button>)}</div><label className="sr-only" htmlFor="periodo">Período financeiro</label><select id="periodo" value={period} onChange={e=>changeFilter("period",e.target.value)} disabled={pending} className="h-11 rounded-xl border border-border bg-white px-3 text-xs"><option value="week">7 dias</option><option value="month">30 dias</option><option value="quarter">90 dias</option><option value="year">Este ano</option></select><button className="btn btn-primary hidden sm:inline-flex" onClick={()=>openTransaction()} disabled={pending}><Plus size={16}/>Novo lançamento</button></div></header>
      <div className="mx-auto max-w-375 pt-7"><OfflineNotice/><div aria-live="polite" className="sr-only">{pending ? "Atualizando visão financeira…" : `Contexto ${contextLabel(context)} selecionado.`}</div><div aria-busy={pending} className={`page-enter ${pending ? "pointer-events-none opacity-45" : ""}`}>{children}</div></div>
    </main><button className="no-print fixed right-5 bottom-5 z-30 inline-flex size-14 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/20 sm:hidden" onClick={()=>openTransaction()} aria-label="Novo lançamento"><Plus size={24}/></button>
    <Dialog open={transactionType!==null} onOpenChange={open=>{if(!open)setTransactionType(null);}} title="Novo lançamento" description="Um pequeno registro. Mais clareza para o seu dia.">{transactionType && <TransactionForm key={`${context}-${transactionType}`} context={context} accounts={data.accounts} categories={data.categories} initialType={transactionType} timezone={timezone} onComplete={closeTransaction}/>}</Dialog>
  </div></QuickActionContext.Provider>;
}

export function QuickActions() { const open = useQuickTransaction(); return <div className="flex flex-wrap gap-2"><button className="btn btn-secondary" onClick={()=>open("income")}><ArrowDownLeft size={16}/>Registrar receita</button><button className="btn btn-secondary" onClick={()=>open("transfer")}><ArrowRightLeft size={16}/>Transferir entre contas</button></div>; }
