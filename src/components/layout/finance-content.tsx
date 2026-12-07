import Link from "next/link";
import { Landmark, LockKeyhole, ShieldCheck } from "lucide-react";
import { AppShell, QuickActions } from "@/components/layout/app-shell";
import { Overview } from "@/components/dashboard/overview";
import { TransactionsView } from "@/components/finance/transactions-view";
import { RecordsView } from "@/components/finance/records-view";
import { ReportsView } from "@/components/finance/reports-view";
import { OwnerMovementForm } from "@/components/finance/owner-movement-form";
import { ProfileForm } from "@/components/auth/profile-form";
import { WealthView } from "@/components/wealth/wealth-view";
import { contextLabel } from "@/lib/format";
import { financeHref, type FinancePageName } from "@/lib/navigation";
import type { Account, FinanceContext, FinanceData, Period } from "@/types/finance";
import type { WealthData } from "@/lib/wealth/types";

type FinanceContentProps = {
  page: FinancePageName;
  context: FinanceContext;
  period: Period;
  data: FinanceData;
  wealth: WealthData;
  name: string;
  email: string;
  timezone: string;
  demo?: boolean;
  initialCategory?: string;
  rangeError?: string;
  ownerAccounts?: Pick<Account, "id" | "name" | "context">[];
};

export function FinanceContent({ page, context, period, data, wealth, name, email, timezone, demo = false, initialCategory, rangeError, ownerAccounts = [] }: FinanceContentProps) {
  const shared = { data, context, period, demo };
  return <AppShell {...shared} page={page} name={name} timezone={timezone}>
    {rangeError && <p role="alert" className="mb-5 rounded-xl border border-warning/30 bg-amber-50 p-4 text-sm text-warning">{rangeError}</p>}
    <div key={`${page}-${context}-${period}-${data.range.start}-${data.range.end}-${initialCategory ?? ""}`}>
      {page === "visao-geral" && <Overview {...shared} name={name} />}
      {page === "transacoes" && <TransactionsView {...shared} timezone={timezone} initialCategory={initialCategory} />}
      {page === "categorias" && <RecordsView {...shared} entity="category" />}
      {page === "orcamentos" && <RecordsView {...shared} entity="budget" />}
      {page === "metas" && <WealthView context={context} accounts={data.accounts} goals={data.goals} data={wealth} demo={demo} />}
      {page === "relatorios" && <ReportsView {...shared} />}
      {page === "contas" && <div className="space-y-7"><RecordsView {...shared} entity="account" /><div className="panel"><h2 className="panel-title mb-4">Transferências no contexto {contextLabel(context)}</h2><QuickActions /></div>
        <section className="panel"><h2 className="panel-title">Aportes e retiradas entre Pessoal e Meu Salão</h2><p className="mt-2 mb-5 max-w-2xl text-sm leading-relaxed text-muted-foreground">Esta ação movimenta as duas contas de forma conjunta. A saída é classificada como retirada e a entrada como aporte da proprietária. Os valores não contam como receita ou despesa operacional.</p>{demo ? <p className="text-sm text-primary">Disponível na conta real. A demonstração não registra movimentações.</p> : <OwnerMovementForm accounts={ownerAccounts} context={context} timezone={timezone} />}</section>
      </div>}
      {page === "configuracoes" && <div className="space-y-6"><div><h2 className="text-2xl font-semibold">Seu espaço, do seu jeito.</h2><p className="mt-2 text-sm text-muted-foreground">Perfil, preferências e organização das suas contas.</p></div><div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="panel"><h2 className="panel-title mb-6">Meu perfil</h2>{demo ? <div className="space-y-4 text-sm"><p><span className="text-muted-foreground">Nome: </span>{name}</p><p><span className="text-muted-foreground">Fuso horário: </span>America/Fortaleza</p><p className="rounded-xl bg-secondary p-4 leading-relaxed text-primary">Você está em uma demonstração de leitura com dados fictícios. Seu perfil e suas informações reais só serão criados após o cadastro.</p><Link className="btn btn-primary" href="/configurar">Configurar meu espaço</Link></div> : <ProfileForm name={name} email={email} timezone={timezone} />}</section>
        <div className="space-y-5"><section className="panel"><Landmark className="mb-4 text-primary" size={24} /><h2 className="panel-title">Contas de {contextLabel(context)}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Cadastre contas, confira saldos e organize suas transferências.</p><Link href={financeHref("contas", context, period, demo)} className="btn btn-secondary mt-5">Gerenciar contas financeiras</Link></section><section className="panel"><ShieldCheck className="mb-4 text-primary" size={24} /><h2 className="panel-title">Privacidade em primeiro lugar</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Os registros da sua conta são protegidos por autenticação e políticas de acesso no banco. Seus dois contextos permanecem identificados em cada movimentação.</p>{!demo && <Link href="/recuperar-senha" className="btn btn-secondary mt-5"><LockKeyhole size={16} />Redefinir minha senha</Link>}</section></div>
      </div></div>}
    </div>
  </AppShell>;
}
