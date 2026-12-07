import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { getDemoData } from "../src/lib/demo/data";
import { readFinanceFilters } from "../src/lib/finance/filters";
import { transactionsCsv } from "../src/lib/finance/export";
import { financeHref, financePages, isFinancePage } from "../src/lib/navigation";

const today = "2026-11-21";

describe("rotas e filtros financeiros", () => {
  it.each(Object.keys(financePages))("possui uma página autenticada para %s", page => {
    expect(existsSync(resolve("src/app/(app)", page, "page.tsx"))).toBe(true);
    expect(isFinancePage(page)).toBe(true);
  });

  it("preserva contexto e período nos links reais e demonstrativos", () => {
    expect(financeHref("transacoes", "salon", "quarter", true)).toBe("/demo/transacoes?context=salon&period=quarter");
    expect(financeHref("metas", "personal", "year")).toBe("/metas?context=personal&period=year");
    expect(isFinancePage("desconhecida")).toBe(false);
    expect(isFinancePage("toString")).toBe(false);
  });

  it("prioriza a URL e utiliza preferências validadas quando não há filtros", () => {
    expect(readFinanceFilters({}, { context: "salon", period: "year" })).toEqual({ context: "salon", period: "year" });
    expect(readFinanceFilters({ context: "personal", period: "week" }, { context: "salon", period: "year" })).toEqual({ context: "personal", period: "week" });
    expect(readFinanceFilters({ context: ["personal", "salon"], period: "incorreto" })).toEqual({ context: "personal", period: "month" });
  });

  it("valida intervalos personalizados antes de chamar os serviços", () => {
    expect(readFinanceFilters({ start: "2026-11-01", end: today }).range).toEqual({ start: "2026-11-01", end: today });
    for (const params of [{ start: today }, { start: today, end: "2026-11-01" }, { start: "2026-02-30", end: today }]) {
      const result = readFinanceFilters(params);
      expect(result.range).toBeUndefined();
      expect(result.rangeError).toBeTruthy();
    }
  });
});

describe("demonstração isolada", () => {
  it("mantém todas as entidades pessoais e do salão separadas", () => {
    const personal = getDemoData("personal", "quarter", undefined, today);
    const salon = getDemoData("salon", "quarter", undefined, today);
    const ids = new Set<string>();
    for (const [context, demo] of [["personal", personal], ["salon", salon]] as const) {
      const records = [...demo.finance.accounts, ...demo.finance.categories, ...demo.finance.transactions, ...demo.finance.budgets, ...demo.finance.goals, ...demo.wealth.investments, ...demo.wealth.goalContributions, ...demo.wealth.investmentMovements];
      expect(records.every(record => record.context === context)).toBe(true);
      for (const record of records) { expect(ids.has(record.id)).toBe(false); ids.add(record.id); }
      expect(demo.finance.transactions.every(transaction => demo.finance.accounts.some(account => account.id === transaction.account_id))).toBe(true);
    }
    expect(personal.finance.summary).not.toEqual(salon.finance.summary);
  });

  it.each(["personal", "salon"] as const)("concilia gráficos, contas e histórico de metas em %s", context => {
    const { finance, wealth } = getDemoData(context, "month", undefined, today);
    expect(finance.chart.reduce((total, point) => total + point.income_cents, 0)).toBe(finance.summary.income_cents);
    expect(finance.chart.reduce((total, point) => total + point.expense_cents, 0)).toBe(finance.summary.expense_cents);
    expect(finance.accounts.reduce((total, account) => total + account.balance_cents, 0)).toBe(finance.summary.balance_cents);
    expect(finance.transactions.some(transaction => transaction.status === "pending")).toBe(true);
    expect(finance.transactions.some(transaction => transaction.type === "transfer")).toBe(true);
    for (const goal of finance.goals) expect(wealth.goalContributions.filter(movement => movement.goal_id === goal.id).reduce((sum, movement) => sum + movement.amount_cents, 0)).toBe(goal.saved_cents);
  });

  it("filtra as movimentações por data e mantém o saldo atual independente do período", () => {
    const month = getDemoData("personal", "month", undefined, today).finance;
    const week = getDemoData("personal", "week", undefined, today).finance;
    expect(week.transactions.length).toBeLessThan(month.transactions.length);
    expect(week.transactions.every(transaction => transaction.occurred_on >= "2026-11-15" && transaction.occurred_on <= today)).toBe(true);
    expect(week.summary.balance_cents).toBe(month.summary.balance_cents);
    const empty = getDemoData("personal", "month", { start: "2020-01-01", end: "2020-01-31" }, today).finance;
    expect(empty.transactions).toEqual([]);
    expect(empty.summary.income_cents).toBe(0);
    expect(empty.summary.expense_cents).toBe(0);
    expect(empty.comparison).toBeNull();
  });

  it("cria fixtures independentes a cada consulta", () => {
    const first = getDemoData("personal", "month", undefined, today);
    first.finance.accounts[0].name = "Alteração de teste";
    expect(getDemoData("personal", "month", undefined, today).finance.accounts[0].name).toBe("Conta principal");
  });
});

describe("exportação CSV", () => {
  it("exporta apenas as linhas selecionadas, com contexto e centavos", () => {
    const { finance } = getDemoData("personal", "month", undefined, today);
    const transaction = { ...finance.transactions[0], amount_cents: 123456, title: 'Compra; com "aspas"' };
    const csv = transactionsCsv([transaction], finance);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"Pessoal"');
    expect(csv).toContain('"1234,56"');
    expect(csv).toContain('"Compra; com ""aspas"""');
    expect(csv.split("\r\n")).toHaveLength(2);
  });

  it.each(["=1+1", "+SUM(A1)", "@SUM(A1)", "-1+2"])("neutraliza fórmulas de planilha: %s", title => {
    const { finance } = getDemoData("salon", "month", undefined, today);
    const csv = transactionsCsv([{ ...finance.transactions[0], title }], finance);
    expect(csv).toContain(`"'${title}"`);
  });
});
