"use client";
import Link from "next/link";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Landmark, Pencil, Plus, Tags, Trash2, Wallet } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { RecordEditor } from "@/components/finance/record-editor";
import { DeleteDialog } from "@/components/finance/delete-dialog";
import { BudgetProgress } from "@/components/finance/budget-progress";
import { RangeFilter } from "@/components/finance/range-filter";
import { currency, dateLabel } from "@/lib/format";
import { financeHref } from "@/lib/navigation";
import type { Account, Budget, Category, FinanceContext, FinanceData, Period } from "@/types/finance";

type Entity = "account" | "category" | "budget";
type Editor = { entity: "account"; record?: Account } | { entity: "category"; record?: Category } | { entity: "budget"; record?: Budget };
const labels = { account: { title: "Contas financeiras", singular: "conta", action: "Nova conta", description: "Contas organizadas, saldos que fazem sentido.", icon: Landmark }, category: { title: "Categorias", singular: "categoria", action: "Nova categoria", description: "Dê significado às suas entradas e saídas.", icon: Tags }, budget: { title: "Orçamentos", singular: "orçamento", action: "Novo orçamento", description: "Planeje o mês com limites que respeitam seus objetivos.", icon: Wallet } };
const accountKinds = { checking: "Conta corrente / digital", savings: "Poupança / reserva", investment: "Conta de investimentos", cash: "Carteira / caixa" };

export function RecordsView({ entity, data, context, period, demo }: { entity: Entity; data: FinanceData; context: FinanceContext; period: Period; demo: boolean }) {
  const router = useRouter();
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deletion, setDeletion] = useState<{ id: string; name: string } | null>(null);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const close = useCallback(() => { setEditor(null); setDeletion(null); router.refresh(); }, [router]);
  const label = labels[entity];
  const matches = (name: string) => name.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR"));
  const accounts = data.accounts.filter(account => account.context === context && matches(account.name));
  const categories = data.categories.filter(category => category.context === context && matches(category.name) && (!type || category.type === type));
  const budgets = data.budgets.filter(budget => budget.context === context && matches(data.categories.find(category => category.id === budget.category_id)?.name ?? ""));
  const count = entity === "account" ? accounts.length : entity === "category" ? categories.length : budgets.length;
  function actions(selection: Editor, id: string, name: string) {
    return <div className="flex shrink-0 gap-1"><button className="icon-button" disabled={demo} onClick={() => setEditor(selection)} aria-label={`Editar ${name}`}><Pencil size={15} /></button><button className="icon-button" disabled={demo} onClick={() => setDeletion({ id, name })} aria-label={`Excluir ${name}`}><Trash2 size={15} /></button></div>;
  }
  return <section className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-2xl font-semibold">{label.title}</h2><p className="mt-2 text-sm text-muted-foreground">{label.description}</p></div><button className="btn btn-primary" disabled={demo} onClick={() => setEditor({ entity })}><Plus size={16} />{label.action}</button></div>
    <div className="panel space-y-4">{entity === "budget" && <RangeFilter range={data.range} />}<div className="flex flex-wrap items-end gap-4"><label className="field flex-1"><span className="label">Pesquisar {label.singular}</span><input className="input" placeholder="Pesquisar pelo nome" value={search} onChange={event => setSearch(event.target.value)} /></label>{entity === "category" && <label className="field"><span className="label">Tipo de categoria</span><select className="input" value={type} onChange={event => setType(event.target.value)}><option value="">Receitas e despesas</option><option value="income">Receitas</option><option value="expense">Despesas</option></select></label>}</div></div>
    {count === 0 && <div className="panel"><EmptyState icon={label.icon} title={`Nenhum ${label.singular} encontrado`} description={search ? "Experimente outro termo de pesquisa." : `Crie um ${label.singular} para começar a organizar este contexto.`}>{!demo && <button className="btn btn-primary" onClick={() => setEditor({ entity })}>{label.action}</button>}</EmptyState></div>}
    <div className={`grid gap-4 ${entity === "category" ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3"}`}>
      {entity === "account" && accounts.map(account => <article key={account.id} className="panel"><div className="flex items-start justify-between gap-2"><span className="grid size-11 place-items-center rounded-2xl bg-secondary text-primary"><Landmark size={21} /></span>{actions({ entity: "account", record: account }, account.id, account.name)}</div><h3 className="mt-5 text-lg font-semibold">{account.name}</h3><p className="mt-1 text-xs text-muted-foreground">{accountKinds[account.kind]}</p><p className="mt-6 font-display text-3xl font-semibold tabular-nums">{currency(account.balance_cents)}</p><p className="mt-2 text-xs text-muted-foreground">Saldo inicial: {currency(account.opening_balance_cents)}</p></article>)}
      {entity === "category" && categories.map(category => <article key={category.id} className="panel flex items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ backgroundColor: `${category.color}18`, color: category.color }}><Tags size={18} /></span><div className="min-w-0"><h3 className="text-sm font-semibold">{category.name}</h3><p className="mt-1 text-xs text-muted-foreground">{category.type === "income" ? "Receita" : `Despesa ${category.expense_kind === "fixed" ? "fixa" : "variável"}`}</p><Link href={`${financeHref("transacoes", context, period, demo)}&category=${category.id}`} className="mt-2 inline-block text-xs font-semibold text-primary hover:underline">Ver lançamentos</Link></div></div>{actions({ entity: "category", record: category }, category.id, category.name)}</article>)}
      {entity === "budget" && budgets.map(budget => {
        const name = data.categories.find(category => category.id === budget.category_id)?.name ?? "Categoria";
        return <article key={budget.id} className="panel"><div className="mb-5 flex items-center justify-between"><span className="badge">{dateLabel(budget.month).replace(/^01\s*/, "")}</span>{actions({ entity: "budget", record: budget }, budget.id, name)}</div><BudgetProgress budget={budget} name={name} /></article>;
      })}
    </div>
    {entity === "budget" && <p className="text-xs leading-relaxed text-muted-foreground">Cada orçamento acompanha o mês inteiro da categoria. Lançamentos pendentes e transferências não consomem o limite. Selecione outro intervalo para consultar meses anteriores.</p>}
    {entity === "account" && <p className="text-xs leading-relaxed text-muted-foreground">Saldos atuais calculados a partir do saldo inicial e das movimentações efetivadas. Aportes em metas e investimentos são realocações e não despesas.</p>}
    <Dialog open={!!editor && !demo} onOpenChange={isOpen => { if (!isOpen) close(); }} title={`${editor?.record ? "Editar" : "Criar"} ${label.singular}`}>
      {editor && !demo && <RecordEditor {...editor} context={context} categories={data.categories} onComplete={close} />}
    </Dialog>
    {deletion && !demo && <DeleteDialog entity={entity} context={context} id={deletion.id} name={deletion.name} onClose={close} />}
  </section>;
}
