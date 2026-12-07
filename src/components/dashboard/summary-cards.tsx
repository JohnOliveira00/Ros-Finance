import { ArrowDownLeft, ArrowUpRight, Landmark, Wallet } from "lucide-react";
import { AnimatedMoney } from "@/components/ui/animated-money";
import { InfoTip } from "@/components/ui/tooltip";
import { currency, percent } from "@/lib/format";
import type { FinanceContext, FinanceData } from "@/types/finance";

export function SummaryCards({ data, context }: { data: FinanceData; context: FinanceContext }) {
  const salon = context === "salon";
  const rate = data.summary.income_cents !== 0 ? data.summary.savings_cents / data.summary.income_cents * 100 : null;
  const comparison = (value: number | null | undefined) => value == null ? "Sem comparação disponível" : `${value > 0 ? "+" : ""}${percent(value)} em relação ao período anterior`;
  return <section aria-label="Indicadores financeiros" className="space-y-4">
    <div className="grid gap-4 md:grid-cols-3">
      <div className="panel balance-card min-h-46"><div className="relative z-10"><div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-sm"><Wallet size={17} />{salon ? "Saldo do salão" : "Seu saldo disponível"}</span><InfoTip>Saldo inicial das contas mais movimentações efetivadas, descontando recursos destinados a metas e à carteira. É o saldo atual, independente do período selecionado.</InfoTip></div><p className="mt-5 font-display text-3xl font-semibold tracking-tight xl:text-4xl"><AnimatedMoney value={data.summary.balance_cents} /></p><p className="mt-4 text-xs text-white/85">{data.accounts.length} {data.accounts.length === 1 ? "conta financeira" : "contas financeiras"} · saldo atual</p></div></div>
      <div className="panel"><div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm text-muted-foreground"><ArrowDownLeft size={17} className="text-positive" />{salon ? "Faturamento recebido" : "Receitas do período"}</span><InfoTip>Entradas operacionais recebidas no período. Transferências, aportes da proprietária e pendências não estão incluídos.</InfoTip></div><p className="mt-5 font-display text-3xl font-semibold tracking-tight"><AnimatedMoney value={data.summary.income_cents} /></p><p className="mt-4 text-xs text-muted-foreground">{comparison(data.comparison?.income_percent)}</p></div>
      <div className="panel"><div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm text-muted-foreground"><ArrowUpRight size={17} className="text-destructive" />{salon ? "Despesas operacionais" : "Despesas do período"}</span><InfoTip>Despesas operacionais pagas no período. Pendências, transferências e retiradas da proprietária não estão incluídas.</InfoTip></div><p className="mt-5 font-display text-3xl font-semibold tracking-tight"><AnimatedMoney value={data.summary.expense_cents} /></p><p className="mt-4 text-xs text-muted-foreground">{comparison(data.comparison?.expense_percent)}</p></div>
    </div>
    <div className="grid divide-border rounded-2xl border bg-white sm:grid-cols-3 sm:divide-x">
      <div className="px-5 py-4"><p className="text-xs text-muted-foreground">{salon ? "Resultado operacional" : "Resultado do período"}</p><p className={`mt-2 font-display text-xl font-semibold tabular-nums ${data.summary.savings_cents < 0 ? "text-destructive" : "text-positive"}`}>{currency(data.summary.savings_cents)}</p></div>
      <div className="px-5 py-4"><p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Landmark size={13} />{salon ? "Reservas e reinvestimentos" : "Carteira e contas de investimento"}</p><p className="mt-2 font-display text-xl font-semibold tabular-nums">{currency(data.summary.investment_cents)}</p></div>
      <div className="px-5 py-4"><p className="text-xs text-muted-foreground">{salon ? "Margem operacional" : "Renda economizada no período"}<InfoTip>Resultado operacional dividido pelas receitas recebidas. Sem receitas, o percentual fica indisponível.</InfoTip></p><p className="mt-1 font-display text-xl font-semibold tabular-nums">{percent(rate)}</p></div>
    </div>
  </section>;
}
