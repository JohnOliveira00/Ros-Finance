"use client";

import { useCallback, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, CircleHelp, History, Landmark, Pencil, Plus, RefreshCw, ShieldCheck, Sprout, Target, Trash2, TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { currency, dateLabel, shortCurrency } from "@/lib/format";
import { goalProgress, investmentTotals, wealthEvolution } from "@/lib/wealth/calculations";
import { investmentTypeLabel } from "@/lib/wealth/types";
import type { Investment, WealthViewProps } from "@/lib/wealth/types";
import type { FinanceContext, Goal } from "@/types/finance";
import { DeleteGoalForm, GoalForm, InvestmentForm, MovementForm } from "./wealth-forms";
import { WealthHistory } from "./wealth-history";

type Modal = {
  context: FinanceContext;
  kind: "goal-form" | "goal-delete" | "goal-history" | "goal-move" | "investment-form" | "investment-history" | "investment-move";
  goal?: Goal;
  investment?: Investment;
  movement?: "contribution" | "withdrawal" | "valuation";
  requestId: string;
};

export function WealthView({ context, accounts, goals, data, demo = false }: WealthViewProps) {
  const [modal, setModal] = useState<Modal | null>(null);
  const close = useCallback(() => setModal(null), []);
  const open = (selection: Omit<Modal, "context" | "requestId">) => setModal({ ...selection, context, requestId: crypto.randomUUID() });
  const activeModal = modal?.context === context ? modal : null;
  const personal = context === "personal";
  const scopedAccounts = accounts.filter((account) => account.context === context);
  const scopedGoals = goals.filter((goal) => goal.context === context);
  const investments = data.investments.filter((investment) => investment.context === context);
  const investmentMovements = data.investmentMovements.filter((movement) => movement.context === context);
  const goalContributions = data.goalContributions.filter((movement) => movement.context === context);
  const totals = investmentTotals(investments, investmentMovements);
  const reserved = scopedGoals.reduce((sum, goal) => sum + goal.saved_cents, 0);
  const evolution = wealthEvolution(investmentMovements);
  const distribution = investments.reduce<Record<string, number>>((result, investment) => {
    result[investment.investment_type] = (result[investment.investment_type] ?? 0) + investment.current_balance_cents;
    return result;
  }, {});
  const selectedGoalMovements = goalContributions.filter((movement) => movement.goal_id === activeModal?.goal?.id);
  const selectedInvestmentMovements = investmentMovements.filter((movement) => movement.investment_id === activeModal?.investment?.id);
  const latestDate = (activeModal?.goal ? selectedGoalMovements : selectedInvestmentMovements)
    .reduce((latest, movement) => movement.occurred_on > latest ? movement.occurred_on : latest, "1900-01-01");
  const modalTitle = activeModal?.kind === "goal-form" ? (activeModal.goal ? "Editar meta" : "Um novo objetivo")
    : activeModal?.kind === "goal-delete" ? "Excluir meta"
    : activeModal?.kind === "goal-history" ? `Histórico · ${activeModal.goal?.name}`
    : activeModal?.kind === "investment-history" ? `Histórico · ${activeModal.investment?.name}`
    : activeModal?.kind === "investment-form" ? (activeModal.investment ? "Editar dados" : personal ? "Novo investimento" : "Nova reserva do salão")
    : activeModal?.movement === "valuation" ? "Atualizar valor manualmente"
    : activeModal?.movement === "withdrawal" ? "Trazer recursos de volta" : "Mais perto do seu objetivo";

  return <div className="space-y-8">
    {demo && <p className="rounded-2xl border border-border bg-blush p-4 text-sm text-rose">Demonstração: os valores desta página são fictícios. Aportes e alterações ficam disponíveis após entrar na sua conta.</p>}
    <section className="grid gap-4 md:grid-cols-3" aria-label="Resumo de metas e investimentos">
      <div className="panel p-6"><span className="mb-4 inline-flex size-10 items-center justify-center rounded-2xl bg-blush text-rose"><Target size={20} /></span><p className="text-sm text-muted-foreground">Reservado em metas</p><p className="font-display mt-2 text-3xl font-bold tracking-tight tabular-nums">{currency(reserved)}</p><p className="mt-2 text-xs text-muted-foreground">{scopedGoals.length} {scopedGoals.length === 1 ? "objetivo em acompanhamento" : "objetivos em acompanhamento"}</p></div>
      <div className="panel p-6"><span className="mb-4 inline-flex size-10 items-center justify-center rounded-2xl bg-blush text-rose"><Landmark size={20} /></span><p className="text-sm text-muted-foreground">{personal ? "Valor atual da carteira" : "Reservas para o negócio"}</p><p className="font-display mt-2 text-3xl font-bold tracking-tight tabular-nums">{currency(totals.current_cents)}</p><p className="mt-2 text-xs text-muted-foreground">Valores atualizados manualmente</p></div>
      <div className="panel p-6"><span className="mb-4 inline-flex size-10 items-center justify-center rounded-2xl bg-blush text-rose"><TrendingUp size={20} /></span><div className="flex items-center gap-2"><p className="text-sm text-muted-foreground">{personal ? "Resultado acumulado informado" : "Variação informada das reservas"}</p><span tabIndex={0} title="Saldo atual + resgates − aportes. Não é uma cotação nem rentabilidade anualizada." aria-label="Saldo atual mais resgates, menos aportes"><CircleHelp size={14} className="text-muted-foreground" /></span></div><p className={`font-display mt-2 text-3xl font-bold tracking-tight tabular-nums ${totals.result_cents !== null && totals.result_cents < 0 ? "text-negative" : "text-positive"}`}>{totals.result_cents === null ? "Indisponível" : currency(totals.result_cents)}</p><p className="mt-2 text-xs text-muted-foreground">Aportes acumulados: {currency(totals.contributed_cents)}</p></div>
    </section>

    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-rose">Um passo de cada vez</p><h2 className="font-display text-2xl font-bold tracking-tight">Seus próximos objetivos</h2><p className="mt-2 text-sm text-muted-foreground">{personal ? "Dê um destino ao que você quer construir." : "Planeje os próximos capítulos do seu salão."}</p></div><button className="btn btn-primary" disabled={demo} onClick={() => open({ kind: "goal-form" })}><Plus size={17} /> Nova meta</button></div>
      {!scopedGoals.length ? <div className="panel p-5"><EmptyState icon={Target} title="Todo plano começa com um objetivo" description="Crie uma meta, escolha o valor que deseja alcançar e acompanhe cada aporte."><button className="btn btn-secondary" disabled={demo} onClick={() => open({ kind: "goal-form" })}>Criar minha primeira meta</button></EmptyState></div> : <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{scopedGoals.map((goal) => {
        const progress = goalProgress(goal.saved_cents, goal.target_cents);
        const hasHistory = goalContributions.some((movement) => movement.goal_id === goal.id);
        return <article key={goal.id} className="panel flex flex-col p-6 transition-transform duration-200 hover:-translate-y-0.5">
          <div className="flex items-start justify-between gap-3"><span className="inline-flex size-11 items-center justify-center rounded-2xl bg-blush text-rose">{progress >= 100 ? <ShieldCheck size={22} /> : <Target size={22} />}</span><div className="flex gap-1"><button className="icon-button" title="Editar meta" aria-label={`Editar ${goal.name}`} disabled={demo} onClick={() => open({ kind: "goal-form", goal })}><Pencil size={15} /></button>{!hasHistory && goal.saved_cents === 0 && <button className="icon-button" title="Excluir meta" aria-label={`Excluir ${goal.name}`} disabled={demo} onClick={() => open({ kind: "goal-delete", goal })}><Trash2 size={15} /></button>}</div></div>
          <h3 className="font-display mt-5 text-lg font-semibold">{goal.name}</h3><p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays size={13} />{goal.target_date ? `Até ${dateLabel(goal.target_date)}` : "No seu ritmo, sem prazo definido"}</p>
          <div className="mt-6 flex items-baseline justify-between gap-3"><strong className="font-display text-2xl tracking-tight tabular-nums">{currency(goal.saved_cents)}</strong><span className="text-sm font-semibold text-rose">{progress}%</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-blush" role="progressbar" aria-label={`Progresso de ${goal.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, progress)} aria-valuetext={`${progress}% da meta`}><div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${Math.min(100, progress)}%` }} /></div>
          <p className="mt-3 text-xs text-muted-foreground">{progress >= 100 ? "Meta alcançada. Você chegou lá!" : `Faltam ${currency(Math.max(0, goal.target_cents - goal.saved_cents))}`} <span className="whitespace-nowrap">· Objetivo {currency(goal.target_cents)}</span></p>
          <div className="mt-6 flex flex-wrap gap-2"><button className="btn btn-secondary flex-1" disabled={demo || !scopedAccounts.length} onClick={() => open({ kind: "goal-move", goal, movement: "contribution" })}><Plus size={15} /> Aportar</button><button className="icon-button" title="Retirar da meta" aria-label={`Retirar recursos de ${goal.name}`} disabled={demo || goal.saved_cents <= 0} onClick={() => open({ kind: "goal-move", goal, movement: "withdrawal" })}><ArrowUpRight size={17} /></button><button className="icon-button" title="Histórico da meta" aria-label={`Ver histórico de ${goal.name}`} onClick={() => open({ kind: "goal-history", goal })}><History size={17} /></button></div>
        </article>;
      })}</div>}
    </section>

    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-rose">Cuidando do futuro</p><h2 className="font-display text-2xl font-bold tracking-tight">{personal ? "Sua carteira de investimentos" : "Reinvestimento no salão"}</h2><p className="mt-2 text-sm text-muted-foreground">{personal ? "Aportes, resgates e valores reunidos em um só lugar." : "Equipamentos, manutenção e crescimento, com recursos bem separados."}</p></div><button className="btn btn-secondary" disabled={demo || !scopedAccounts.length} onClick={() => open({ kind: "investment-form" })}><Plus size={17} />{personal ? "Novo investimento" : "Nova reserva"}</button></div>
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-blush/50 p-4 text-sm text-muted-foreground"><CircleHelp size={18} className="mt-0.5 shrink-0 text-rose" /><p>Valores informados manualmente, sem atualização de cotações. Aportes e resgates são realocações: não compõem as receitas ou despesas operacionais. {personal ? "Não há recomendações de compra ou venda de ativos." : "Estas reservas pertencem ao negócio e não se confundem com a carteira pessoal."}</p></div>
      {!investments.length ? <div className="panel p-5"><EmptyState icon={Sprout} title={personal ? "Seu futuro merece um espaço" : "Prepare o próximo passo do seu salão"} description={personal ? "Registre um investimento e o aporte inicial para começar a acompanhar sua carteira." : "Separe recursos para manutenção, equipamentos e planos de expansão."}><button className="btn btn-secondary" disabled={demo || !scopedAccounts.length} onClick={() => open({ kind: "investment-form" })}>{personal ? "Registrar investimento" : "Criar reserva"}</button></EmptyState></div> : <div className="panel divide-y divide-border overflow-hidden">{investments.map((investment) => {
        const itemTotals = investmentTotals([investment], investmentMovements);
        return <article key={investment.id} className="p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div className="flex min-w-0 items-start gap-3"><span className="mt-1 grid size-10 shrink-0 place-items-center rounded-2xl bg-blush text-rose"><Landmark size={20} /></span><div><h3 className="font-display font-semibold">{investment.name}</h3><p className="mt-1 text-xs text-muted-foreground">{investmentTypeLabel(investment.investment_type, context)}{investment.institution ? ` · ${investment.institution}` : ""}</p><p className="mt-2 text-xs text-muted-foreground">Desde {dateLabel(investment.started_on)}</p></div></div><div className="sm:text-right"><p className="font-display text-xl font-bold tabular-nums">{currency(investment.current_balance_cents)}</p><p className="mt-1 text-xs text-muted-foreground">{personal ? "Resultado informado" : "Variação informada"}: {itemTotals.result_cents === null ? "indisponível" : currency(itemTotals.result_cents)}</p></div></div>
          <div className="mt-5 flex flex-wrap gap-2"><button className="btn btn-secondary" disabled={demo || !scopedAccounts.length} onClick={() => open({ kind: "investment-move", investment, movement: "contribution" })}><ArrowDownLeft size={15} /> Aportar</button><button className="btn btn-secondary" disabled={demo || investment.current_balance_cents <= 0} onClick={() => open({ kind: "investment-move", investment, movement: "withdrawal" })}><ArrowUpRight size={15} /> Resgatar</button><button className="btn btn-secondary" disabled={demo} onClick={() => open({ kind: "investment-move", investment, movement: "valuation" })}><RefreshCw size={15} /> Atualizar valor</button><button className="icon-button" aria-label={`Editar ${investment.name}`} title="Editar dados" disabled={demo} onClick={() => open({ kind: "investment-form", investment })}><Pencil size={16} /></button><button className="icon-button" aria-label={`Ver histórico de ${investment.name}`} title="Ver histórico" onClick={() => open({ kind: "investment-history", investment })}><History size={17} /></button></div>
        </article>;
      })}</div>}
    </section>

    {!!investments.length && <section className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <div className="panel min-w-0 p-6"><h2 className="font-display text-lg font-semibold">Evolução do saldo informado</h2><p className="mt-1 text-xs text-muted-foreground">Inclui aportes, resgates e atualizações manuais de valor.</p>{evolution.length > 1 ? <div className="mt-6 h-56 w-full" role="img" aria-label="Gráfico da evolução do saldo informado da carteira"><ResponsiveContainer width="100%" height="100%"><AreaChart data={evolution} margin={{ top: 5, right: 8, left: 8, bottom: 0 }}><defs><linearGradient id={`wealth-fill-${context}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#DB4D86" stopOpacity={0.25} /><stop offset="100%" stopColor="#DB4D86" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#F0DAE3" strokeDasharray="3 3" /><XAxis dataKey="date" tickFormatter={(date: string) => dateLabel(date).replace(/ de \d{4}/, "")} fontSize={10} tickLine={false} axisLine={false} minTickGap={40} /><YAxis tickFormatter={(value: number) => shortCurrency(value)} fontSize={10} tickLine={false} axisLine={false} width={65} /><Tooltip labelFormatter={(label) => dateLabel(String(label))} formatter={(value) => [currency(Number(value)), "Saldo informado"]} contentStyle={{ borderColor: "#F0DAE3", borderRadius: 14, fontSize: 12 }} /><Area type="monotone" dataKey="balance_cents" stroke="#9F2158" fill={`url(#wealth-fill-${context})`} strokeWidth={2.5} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div> : <p className="py-14 text-center text-sm text-muted-foreground">A evolução aparecerá com movimentações em pelo menos duas datas.</p>}</div>
      <div className="panel p-6"><h2 className="font-display text-lg font-semibold">Distribuição por tipo</h2><p className="mt-1 text-xs text-muted-foreground">Sobre o valor atual informado.</p><div className="mt-6 space-y-5">{Object.entries(distribution).sort((left, right) => right[1] - left[1]).map(([type, amount]) => {
        const share = totals.current_cents > 0 ? (amount / totals.current_cents) * 100 : 0;
        return <div key={type}><div className="flex items-center justify-between gap-3 text-sm"><span>{investmentTypeLabel(type, context)}</span><strong className="tabular-nums">{currency(amount)}</strong></div><div className="mt-2 h-1.5 rounded-full bg-blush"><div className="h-full rounded-full bg-primary" style={{ width: `${share}%` }} /></div><p className="mt-1 text-right text-xs text-muted-foreground">{share.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% da carteira</p></div>;
      })}</div></div>
    </section>}

    <Dialog open={!!activeModal} onOpenChange={(isOpen) => { if (!isOpen) close(); }} title={modalTitle}>
      {activeModal?.kind === "goal-form" && <GoalForm context={context} goal={activeModal.goal} onSuccess={close} />}
      {activeModal?.kind === "goal-delete" && activeModal.goal && <DeleteGoalForm goal={activeModal.goal} onSuccess={close} />}
      {activeModal?.kind === "goal-history" && <WealthHistory movements={selectedGoalMovements} accounts={scopedAccounts} />}
      {activeModal?.kind === "investment-history" && <WealthHistory movements={selectedInvestmentMovements} accounts={scopedAccounts} />}
      {activeModal?.kind === "investment-form" && <InvestmentForm context={context} accounts={scopedAccounts} investment={activeModal.investment} requestId={activeModal.requestId} onSuccess={close} />}
      {(activeModal?.kind === "goal-move" || activeModal?.kind === "investment-move") && <MovementForm context={context} accounts={scopedAccounts} id={activeModal.goal?.id ?? activeModal.investment!.id} kind={activeModal.goal ? "goal" : "investment"} type={activeModal.movement!} requestId={activeModal.requestId} latestDate={latestDate} onSuccess={close} />}
    </Dialog>
  </div>;
}
