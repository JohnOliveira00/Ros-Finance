import type { FinanceContext, Period } from "@/types/finance";

export const financePages = {
  "visao-geral": "Visão geral",
  transacoes: "Transações",
  categorias: "Categorias",
  orcamentos: "Orçamentos",
  metas: "Metas e investimentos",
  relatorios: "Relatórios",
  configuracoes: "Configurações",
  contas: "Contas financeiras",
} as const;

export type FinancePageName = keyof typeof financePages;

export function isFinancePage(value: string): value is FinancePageName {
  return Object.hasOwn(financePages, value);
}

export function financeHref(page: FinancePageName, context: FinanceContext, period: Period, demo = false) {
  return `${demo ? "/demo" : ""}/${page}?${new URLSearchParams({ context, period })}`;
}
