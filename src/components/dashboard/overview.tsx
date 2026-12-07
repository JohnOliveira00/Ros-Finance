import Link from "next/link";
import { Lightbulb, Target, Wallet } from "lucide-react";
import { FlowChart, ExpenseChart } from "@/components/dashboard/finance-charts";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { TransactionList } from "@/components/finance/transaction-list";
import { BudgetProgress } from "@/components/finance/budget-progress";
import { QuickActions } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { currency, dateLabel, percent } from "@/lib/format";
import { financeHref, type FinancePageName } from "@/lib/navigation";
import type { FinanceContext, FinanceData, Period } from "@/types/finance";

export function Overview({ data, context, period, name, demo }: { data: FinanceData; context: FinanceContext; period: Period; name: string; demo: boolean }) {
  const href = (page: FinancePageName) => financeHref(page, context, period, demo);
  const monthlyBudgets = data.budgets.filter(budget => budget.month.slice(0, 7) === data.range.end.slice(0, 7));
  const alert = monthlyBudgets.find(budget => budget.spent_cents >= budget.limit_cents * .8);
  const closestGoal = [...data.goals].sort((a, b) => b.saved_cents / b.target_cents - a.saved_cents / a.target_cents)[0];
  const hasComparison = data.comparison?.expense_percent != null;
  return <div className="space-y-7">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow mb-2">{context === "salon" ? "Cuidando do seu negócio" : "Um olhar para o que importa"}</p><h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{context === "salon" ? "Seu salão, em perspectiva." : `Olá, ${name.split(" ")[0]}. Tudo no seu ritmo.`}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{context === "salon" ? "Acompanhe seus resultados e planeje o próximo passo." : "Mais clareza para hoje. Mais tranquilidade para o amanhã."}</p></div><p className="text-xs text-muted-foreground">{dateLabel(data.range.start)} — {dateLabel(data.range.end)}</p></div>
    <SummaryCards data={data} context={context} />
    <div className="grid items-start gap-5 xl:grid-cols-[1.8fr_1fr]">
      <section className="panel min-w-0"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="panel-title">Fluxo financeiro</h2><p className="mt-1 text-xs text-muted-foreground">Entradas e saídas efetivadas no período.</p></div><div className="flex gap-3 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><i className="h-0.5 w-4 bg-pink" />Receitas</span><span className="flex items-center gap-1.5"><i className="h-0.5 w-4 border-t-2 border-dashed border-primary" />Despesas</span></div></div><FlowChart data={data} /><Link href={href("relatorios")} className="mt-4 inline-block text-xs font-semibold text-primary hover:underline">Explorar relatório completo</Link></section>
      <section className="panel"><div className="mb-3 flex items-center justify-between"><h2 className="panel-title">Para onde vai o dinheiro</h2><span className="badge">Despesas</span></div><ExpenseChart data={data} href={href("transacoes")} /></section>
    </div>
    <div className="grid items-start gap-5 xl:grid-cols-[1.8fr_1fr]">
      <section className="panel"><div className="flex items-center justify-between gap-3"><h2 className="panel-title">Últimas movimentações</h2><Link href={href("transacoes")} className="text-xs font-semibold text-primary hover:underline">Ver todas</Link></div><TransactionList transactions={data.transactions.slice(0, 5)} data={data} /></section>
      <section className="panel"><div className="mb-6 flex items-center justify-between gap-3"><h2 className="panel-title">Orçamento do mês</h2><Link href={href("orcamentos")} className="text-xs font-semibold text-primary hover:underline">Gerenciar</Link></div>{monthlyBudgets.length ? <div className="space-y-6">{monthlyBudgets.slice(0, 3).map(budget => <BudgetProgress key={budget.id} budget={budget} name={data.categories.find(category => category.id === budget.category_id)?.name ?? "Categoria"} />)}</div> : <EmptyState title="Planeje com tranquilidade" description="Defina um limite mensal para cada categoria e acompanhe seu consumo." icon={Wallet}><Link className="btn btn-secondary" href={href("orcamentos")}>Criar orçamento</Link></EmptyState>}</section>
    </div>
    <section className="grid gap-5 lg:grid-cols-2">
      <div className="panel"><h2 className="panel-title mb-5 flex items-center gap-2"><Lightbulb size={18} className="text-primary" />Um olhar sobre seus números</h2><div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
        {hasComparison ? <p>As despesas {data.comparison!.expense_percent! >= 0 ? "aumentaram" : "diminuíram"} <strong className="text-foreground">{percent(Math.abs(data.comparison!.expense_percent!))}</strong> em relação ao período anterior de mesma duração.</p> : <p>Os comparativos aparecerão quando houver movimentações em períodos anteriores.</p>}
        {alert && <p><strong className="text-warning">Atenção ao orçamento de {data.categories.find(category => category.id === alert.category_id)?.name}:</strong> {percent(alert.spent_cents / alert.limit_cents * 100)} do limite mensal já foi utilizado.</p>}
        {closestGoal && <p>Você já reservou <strong className="text-primary">{percent(closestGoal.saved_cents / closestGoal.target_cents * 100)}</strong> para {closestGoal.name.toLocaleLowerCase("pt-BR")}.</p>}
      </div></div>
      <div className="panel"><div className="mb-5 flex items-center justify-between"><h2 className="panel-title">Seus próximos capítulos</h2><Link href={href("metas")} className="text-xs font-semibold text-primary hover:underline">Ver metas</Link></div>{data.goals.length ? <div className="space-y-5">{data.goals.slice(0, 2).map(goal => <div key={goal.id} className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><Target size={18} /></span><div className="min-w-0 flex-1"><p className="text-sm font-medium">{goal.name}</p><p className="mt-1 text-xs text-muted-foreground">{currency(goal.saved_cents)} de {currency(goal.target_cents)}</p></div><span className="text-xs font-semibold text-primary">{percent(goal.saved_cents / goal.target_cents * 100)}</span></div>)}</div> : <EmptyState title="Dê um destino aos seus planos" description="Crie sua primeira meta e acompanhe cada conquista." icon={Target} />}</div>
    </section>
    <div className="no-print flex flex-wrap items-center justify-between gap-4 border-t pt-5"><span className="text-xs text-muted-foreground">Um registro de cada vez. Mais controle todos os dias.</span><QuickActions /></div>
  </div>;
}
