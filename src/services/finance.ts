import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { calculateFinanceData, todayInBrazil } from "@/lib/finance/calculations";
import { contextSchema, customRangeSchema, periodSchema } from "@/lib/validation/finance";
import type { Database } from "@/types/database";
import type { Account, Budget, Category, DateRange, FinanceContext, FinanceData, Goal, Period, RecurringTransaction, Transaction } from "@/types/finance";
import type { GoalContribution, Investment, InvestmentMovement } from "@/lib/wealth/types";

type ContextTable = Exclude<keyof Database["public"]["Tables"], "owner_movements">;
const PAGE_SIZE = 500;
const MAX_RECORDS = 100_000;

/** Stable UUID ordering + pagination avoids PostgREST's default 1,000-row truncation. */
async function readAll<T>(client: SupabaseClient<Database>, table: ContextTable, userId: string, context: FinanceContext): Promise<T[]> {
  const records: T[] = [];
  for (let offset = 0; offset <= MAX_RECORDS; offset += PAGE_SIZE) {
    const { data, error } = await client.from(table).select("*").eq("user_id", userId).eq("context", context)
      .order("id", { ascending: true }).range(offset, offset + PAGE_SIZE - 1);
    if (error) {
      console.error("finance_read_failed", { table, code: error.code });
      throw new Error("Não foi possível carregar os dados financeiros. Confira a conexão e as migrações do banco.");
    }
    records.push(...((data ?? []) as unknown as T[]));
    if (records.length > MAX_RECORDS) throw new Error("O histórico ultrapassa 100.000 registros. É necessário ampliar o processamento antes de exibir totais com segurança.");
    if ((data?.length ?? 0) < PAGE_SIZE) return records;
  }
  throw new Error("O histórico ultrapassa o limite de processamento.");
}

export async function getFinanceData(context: FinanceContext, period: Period, customRange?: DateRange): Promise<FinanceData> {
  contextSchema.parse(context);
  periodSchema.parse(period);
  if (customRange) customRangeSchema.parse(customRange);
  const user = await requireUser();
  const client = await createClient();
  const [accounts, categories, transactions, budgets, goals, recurring, investments, goalMovements, investmentMovements] = await Promise.all([
    readAll<Omit<Account, "balance_cents">>(client, "accounts", user.id, context),
    readAll<Category>(client, "categories", user.id, context),
    readAll<Transaction>(client, "transactions", user.id, context),
    readAll<Omit<Budget, "spent_cents">>(client, "budgets", user.id, context),
    readAll<Goal>(client, "goals", user.id, context),
    readAll<RecurringTransaction>(client, "recurring_transactions", user.id, context),
    readAll<Investment>(client, "investments", user.id, context),
    readAll<GoalContribution>(client, "goal_contributions", user.id, context),
    readAll<InvestmentMovement>(client, "investment_movements", user.id, context),
  ]);
  let today: string;
  try { today = todayInBrazil(new Date(), String(user.user_metadata.timezone || "America/Fortaleza")); }
  catch { today = todayInBrazil(); }

  const accountMovements = [
    ...goalMovements.map((entry) => ({ account_id: entry.account_id, amount_cents: entry.type === "withdrawal" ? entry.amount_cents : -entry.amount_cents })),
    ...investmentMovements.filter((entry) => entry.account_id && entry.type !== "valuation").map((entry) => ({
      account_id: entry.account_id!, amount_cents: entry.type === "withdrawal" ? entry.amount_cents : -entry.amount_cents,
    })),
  ];
  return calculateFinanceData({
    accounts: accounts.sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    categories: categories.sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    transactions, budgets: budgets.sort((a, b) => b.month.localeCompare(a.month)), goals,
    recurring: recurring.filter((entry) => entry.active),
    period, range: customRange, today, accountMovements,
    investmentBalanceCents: investments.reduce((sum, investment) => sum + investment.current_balance_cents, 0),
  });
}

/** The explicit owner-movement form needs both contexts; ordinary forms use only getFinanceData. */
export async function getOwnerMovementAccounts(): Promise<Pick<Account, "id" | "name" | "context">[]> {
  const user = await requireUser();
  const client = await createClient();
  const records = await Promise.all([
    readAll<Account>(client, "accounts", user.id, "personal"),
    readAll<Account>(client, "accounts", user.id, "salon"),
  ]);
  return records.flat().map(({ id, name, context }) => ({ id, name, context }));
}
