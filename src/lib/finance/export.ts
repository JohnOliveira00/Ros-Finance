import { contextLabel } from "@/lib/format";
import type { FinanceData, Transaction } from "@/types/finance";

function csvCell(value: string) {
  const safe = /^[=+@\-\t\r]/.test(value.trimStart()) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function transactionsCsv(transactions: Transaction[], data: FinanceData) {
  const header = ["Contexto", "Data", "Descrição", "Tipo", "Situação", "Categoria", "Conta", "Destino", "Valor (BRL)", "Classificação", "Pagamento", "Observações"];
  const classes = { operational: "Operacional", owner_contribution: "Aporte da proprietária", owner_withdrawal: "Retirada da proprietária" };
  const types = { income: "Receita", expense: "Despesa", transfer: "Transferência" };
  const rows = transactions.map(transaction => [
    contextLabel(transaction.context), transaction.occurred_on, transaction.title, types[transaction.type],
    transaction.status === "paid" ? "Efetivado" : "Pendente",
    data.categories.find(category => category.id === transaction.category_id)?.name ?? "",
    data.accounts.find(account => account.id === transaction.account_id)?.name ?? "",
    data.accounts.find(account => account.id === transaction.to_account_id)?.name ?? "",
    (transaction.amount_cents / 100).toFixed(2).replace(".", ","), classes[transaction.financial_class],
    transaction.payment_method ?? "", transaction.notes ?? "",
  ]);
  return "\uFEFF" + [header, ...rows].map(row => row.map(csvCell).join(";")).join("\r\n");
}

export function downloadTransactions(transactions: Transaction[], data: FinanceData, filename: string) {
  const url = URL.createObjectURL(new Blob([transactionsCsv(transactions, data)], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
