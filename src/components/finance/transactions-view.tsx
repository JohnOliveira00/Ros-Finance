"use client";
import { useActionState, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { generateRecurringTransactions } from "@/actions/finance";
import { TransactionForm } from "@/components/finance/transaction-form";
import { TransactionList } from "@/components/finance/transaction-list";
import { DeleteDialog } from "@/components/finance/delete-dialog";
import { Dialog } from "@/components/ui/dialog";
import { FormSubmit } from "@/components/ui/form-submit";
import { RangeFilter } from "@/components/finance/range-filter";
import { useQuickTransaction } from "@/components/layout/app-shell";
import { downloadTransactions } from "@/lib/finance/export";
import { currency } from "@/lib/format";
import type { FinanceContext, FinanceData, Transaction } from "@/types/finance";

const PAGE_SIZE = 12;

export function TransactionsView({ data, context, timezone, demo, initialCategory = "" }: { data: FinanceData; context: FinanceContext; timezone: string; demo: boolean; initialCategory?: string }) {
  const router = useRouter();
  const open = useQuickTransaction();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState(data.categories.some(item => item.id === initialCategory) ? initialCategory : "");
  const [sort, setSort] = useState("date-desc");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const close = useCallback(() => { setEditing(null); setDeleting(null); router.refresh(); }, [router]);
  const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
  const filtered = data.transactions.filter(transaction => transaction.context === context
    && (!type || transaction.type === type) && (!status || transaction.status === status)
    && (!category || transaction.category_id === category) && normalize(transaction.title).includes(normalize(search)))
    .sort((a, b) => sort === "amount-desc" ? b.amount_cents - a.amount_cents : sort === "amount-asc" ? a.amount_cents - b.amount_cents : sort === "date-asc" ? a.occurred_on.localeCompare(b.occurred_on) : b.occurred_on.localeCompare(a.occurred_on));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages - 1);
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-2xl font-semibold">Cada movimento, no seu lugar.</h2><p className="mt-2 text-sm text-muted-foreground">Pesquise, acompanhe e organize entradas e saídas.</p></div><div className="flex flex-wrap gap-2"><button className="btn btn-secondary" onClick={() => downloadTransactions(filtered, data, `rose-${demo ? "demo-" : ""}${context}-transacoes.csv`)} disabled={!filtered.length}><Download size={16} />Exportar CSV</button><button className="btn btn-primary" onClick={() => open()}><Plus size={16} />Novo lançamento</button></div></div>
    <div className="panel space-y-5"><RangeFilter range={data.range} /><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <label className="field"><span className="label flex items-center gap-1.5"><Search size={13} />Pesquisar</span><input className="input" placeholder="Descrição do lançamento" value={search} onChange={event => { setSearch(event.target.value); setPage(0); }} /></label>
      <label className="field"><span className="label">Tipo</span><select className="input" value={type} onChange={event => { setType(event.target.value); setPage(0); }}><option value="">Todos os tipos</option><option value="income">Receitas</option><option value="expense">Despesas</option><option value="transfer">Transferências</option></select></label>
      <label className="field"><span className="label">Categoria</span><select className="input" value={category} onChange={event => { setCategory(event.target.value); setPage(0); }}><option value="">Todas as categorias</option>{data.categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="field"><span className="label">Situação</span><select className="input" value={status} onChange={event => { setStatus(event.target.value); setPage(0); }}><option value="">Todas as situações</option><option value="paid">Efetivados</option><option value="pending">Pendentes</option></select></label>
      <label className="field"><span className="label">Ordenação</span><select className="input" value={sort} onChange={event => { setSort(event.target.value); setPage(0); }}><option value="date-desc">Mais recentes</option><option value="date-asc">Mais antigos</option><option value="amount-desc">Maior valor</option><option value="amount-asc">Menor valor</option></select></label>
    </div></div>
    <section className="panel"><div className="flex items-center justify-between gap-3"><h2 className="panel-title">Lançamentos</h2><span className="badge">{filtered.length} encontrados</span></div>
      <TransactionList data={data} transactions={filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)} renderActions={transaction => <>
        <button className="icon-button" disabled={demo || !!transaction.owner_movement_id} onClick={() => setEditing(transaction)} aria-label={`Editar ${transaction.title}`} title={transaction.owner_movement_id ? "Movimentações entre contextos são corrigidas como um todo" : "Editar lançamento"}><Pencil size={15} /></button>
        <button className="icon-button" disabled={demo} onClick={() => setDeleting(transaction)} aria-label={`Excluir ${transaction.title}`}><Trash2 size={15} /></button>
      </>} />
      <div className="mt-3 flex items-center justify-between gap-2 border-t pt-4"><p className="text-xs text-muted-foreground">Página {currentPage + 1} de {pages}</p><div className="flex gap-2"><button className="btn btn-secondary" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Anterior</button><button className="btn btn-secondary" disabled={currentPage + 1 >= pages} onClick={() => setPage(currentPage + 1)}>Próxima</button></div></div>
    </section>
    {!!data.recurring.length && <RecurringPanel context={context} data={data} demo={demo} />}
    <Dialog open={!!editing && !demo} onOpenChange={isOpen => { if (!isOpen) close(); }} title="Editar lançamento" description="Os saldos e indicadores serão recalculados após salvar.">{editing && !demo && <TransactionForm context={context} accounts={data.accounts} categories={data.categories} transaction={editing} onComplete={close} timezone={timezone} />}</Dialog>
    {deleting && !demo && <DeleteDialog entity={deleting.owner_movement_id ? "owner_movement" : "transaction"} id={deleting.owner_movement_id ?? deleting.id} context={context} name={deleting.title} onClose={close} />}
  </div>;
}

function RecurringPanel({ context, data, demo }: { context: FinanceContext; data: FinanceData; demo: boolean }) {
  const [state, action] = useActionState(generateRecurringTransactions, { success: false, message: "" });
  const router = useRouter();
  useEffect(() => { if (state.message) { if (state.success) { toast.success(state.message); router.refresh(); } else toast.error(state.message); } }, [state, router]);
  const frequency = { weekly: "Semanal", monthly: "Mensal", yearly: "Anual" };
  return <section className="panel"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="panel-title flex items-center gap-2"><RefreshCw size={17} />Lançamentos recorrentes</h2><p className="mt-2 text-xs text-muted-foreground">Gere vencimentos até hoje como pendentes. Datas já geradas não são duplicadas.</p></div>{!demo && <form action={action}><input type="hidden" name="context" value={context} /><FormSubmit>Gerar vencimentos</FormSubmit></form>}</div><ul className="mt-5 divide-y">{data.recurring.map(item => <li key={item.id} className="flex flex-wrap justify-between gap-3 py-3 text-sm"><span>{item.title} <span className="text-xs text-muted-foreground">· {frequency[item.frequency]}</span></span><span className="tabular-nums">{currency(item.amount_cents)}</span></li>)}</ul>{state.message && <p role="status" className="mt-3 text-sm">{state.message}</p>}</section>;
}
