import { ArrowDownLeft, ArrowRightLeft, ArrowUpRight } from "lucide-react";
import { currency, dateLabel } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";
import type { FinanceData, Transaction } from "@/types/finance";

export const transactionTypeLabels = { income: "Receita", expense: "Despesa", transfer: "Transferência" } as const;

export function TransactionList({ transactions, data, renderActions }: { transactions: Transaction[]; data: FinanceData; renderActions?: (transaction: Transaction) => React.ReactNode }) {
  if (!transactions.length) return <EmptyState title="Nenhum lançamento por aqui" description="Registre uma movimentação ou ajuste os filtros para encontrar o que procura." />;
  return <ul className="divide-y divide-border" aria-label="Lançamentos financeiros">{transactions.map(transaction => {
    const category = data.categories.find(item => item.id === transaction.category_id);
    const account = data.accounts.find(item => item.id === transaction.account_id);
    const target = data.accounts.find(item => item.id === transaction.to_account_id);
    const Icon = transaction.type === "income" ? ArrowDownLeft : transaction.type === "expense" ? ArrowUpRight : ArrowRightLeft;
    const label = transaction.financial_class === "owner_contribution" ? "Aporte da proprietária" : transaction.financial_class === "owner_withdrawal" ? "Retirada da proprietária" : transactionTypeLabels[transaction.type];
    return <li key={transaction.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-4">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${transaction.type === "income" ? "bg-emerald-50 text-positive" : "bg-secondary text-primary"}`}><Icon size={18} strokeWidth={1.6} /></span>
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{transaction.title}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{category?.name ?? label} · {account?.name ?? "Conta"}{target ? ` → ${target.name}` : ""}</p><p className="mt-1 text-xs text-muted-foreground">{dateLabel(transaction.occurred_on)}</p></div>
      <div className="ml-auto text-right"><p className={`font-display text-sm font-semibold tabular-nums ${transaction.type === "income" ? "text-positive" : "text-foreground"}`}>{transaction.type === "income" ? "+ " : transaction.type === "expense" ? "− " : ""}{currency(transaction.amount_cents)}</p><p className={`mt-1 text-xs ${transaction.status === "pending" ? "text-warning" : "text-muted-foreground"}`}>{transaction.status === "pending" ? "Pendente" : transaction.type === "income" ? "Recebido" : transaction.type === "transfer" ? "Transferido" : "Pago"} · {label}</p></div>
      {renderActions && <div className="flex shrink-0 gap-1">{renderActions(transaction)}</div>}
    </li>;
  })}</ul>;
}
