import type { Account, Budget, Category, DateRange, FinanceData, Goal, Period, Transaction } from "../../types/finance";

export const MAX_MONEY_CENTS = 99_999_999_999;

/** Brazilian calendar date, independent of the server's local timezone. */
export function todayInBrazil(now = new Date(), timeZone = "America/Fortaleza"): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function isoDate(year: number, month: number, day: number): string {
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const parsed = new Date(`${date}T12:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

/** Rolling 7/30/90-day periods and the current calendar year, including today. */
export function getPeriodRange(period: Period, today = todayInBrazil()): DateRange {
  const year = Number(today.slice(0, 4));
  return {
    start: period === "year" ? isoDate(year, 0, 1) : addDays(today, -(period === "week" ? 6 : period === "quarter" ? 89 : 29)),
    end: today,
  };
}

export function inRange(date: string, range: DateRange): boolean {
  return date >= range.start && date <= range.end;
}

/** Avoid binary floating-point conversion when accepting decimal currency inputs. */
export function parseMoney(value: string, allowNegative = false): number | null {
  let normalized = value.trim();
  const signedPattern = allowNegative ? "-?" : "";
  // BR grouping is explicit: 1.234,56 / 1.234. Decimal-dot inputs remain valid (1234.56).
  if (new RegExp(`^${signedPattern}\\d{1,3}(\\.\\d{3})+(,\\d{1,2})?$`).test(normalized)) {
    normalized = normalized.replaceAll(".", "").replace(",", ".");
  } else {
    normalized = normalized.replace(",", ".");
  }
  if (!(allowNegative ? /^-?\d{1,10}(\.\d{1,2})?$/ : /^\d{1,10}(\.\d{1,2})?$/).test(normalized)) return null;
  const negative = normalized.startsWith("-");
  const unsigned = negative ? normalized.slice(1) : normalized;
  const [whole, fractional = ""] = unsigned.split(".");
  const cents = (Number(whole) * 100 + Number(fractional.padEnd(2, "0"))) * (negative ? -1 : 1);
  return Number.isSafeInteger(cents) && Math.abs(cents) <= MAX_MONEY_CENTS ? cents : null;
}

export function calculateAccountBalances(
  accounts: Omit<Account, "balance_cents">[],
  transactions: Transaction[],
  accountMovements: { account_id: string; amount_cents: number }[] = [],
): Account[] {
  const balances = new Map(accounts.map((account) => [account.id, account.opening_balance_cents]));
  for (const transaction of transactions) {
    if (transaction.status !== "paid") continue;
    const sign = transaction.type === "income" ? 1 : -1;
    balances.set(transaction.account_id, (balances.get(transaction.account_id) ?? 0) + sign * transaction.amount_cents);
    if (transaction.type === "transfer" && transaction.to_account_id) {
      balances.set(transaction.to_account_id, (balances.get(transaction.to_account_id) ?? 0) + transaction.amount_cents);
    }
  }
  for (const movement of accountMovements) {
    balances.set(movement.account_id, (balances.get(movement.account_id) ?? 0) + movement.amount_cents);
  }
  return accounts.map((account) => ({ ...account, balance_cents: balances.get(account.id) ?? account.opening_balance_cents }));
}

export function calculateFinanceData(input: {
  accounts: Omit<Account, "balance_cents">[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Omit<Budget, "spent_cents">[];
  goals: Goal[];
  period: Period;
  today?: string;
  range?: DateRange;
  accountMovements?: { account_id: string; amount_cents: number }[];
  investmentBalanceCents?: number;
  recurring?: FinanceData["recurring"];
}): FinanceData {
  const range = input.range ?? getPeriodRange(input.period, input.today);
  const accounts = calculateAccountBalances(input.accounts, input.transactions, input.accountMovements);
  const transactions = input.transactions.filter((transaction) => inRange(transaction.occurred_on, range))
    .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on) || b.created_at.localeCompare(a.created_at));
  const operational = (transaction: Transaction) => transaction.status === "paid" && transaction.financial_class === "operational";
  const total = (records: Transaction[], type: "income" | "expense") => records.filter((transaction) => operational(transaction) && transaction.type === type)
    .reduce((sum, transaction) => sum + transaction.amount_cents, 0);
  const income = total(transactions, "income");
  const expense = total(transactions, "expense");
  const budgets = input.budgets.filter((budget) => budget.month >= `${range.start.slice(0, 7)}-01` && budget.month <= range.end).map((budget) => ({
    ...budget,
    spent_cents: input.transactions.filter((transaction) => operational(transaction) && transaction.type === "expense"
      && transaction.category_id === budget.category_id
      && transaction.occurred_on.slice(0, 7) === budget.month.slice(0, 7))
      .reduce((total, transaction) => total + transaction.amount_cents, 0),
  }));

  const buckets: { label: string; start: string; end: string; income_cents: number; expense_cents: number }[] = [];
  const numberOfDays = Math.round((new Date(range.end).getTime() - new Date(range.start).getTime()) / 86_400_000) + 1;
  if (numberOfDays <= 90) {
    const step = numberOfDays <= 7 ? 1 : Math.ceil(numberOfDays / 6);
    for (let offset = 0; offset < numberOfDays; offset += step) {
      const start = addDays(range.start, offset);
      const end = addDays(range.start, Math.min(offset + step - 1, numberOfDays - 1));
      buckets.push({ label: `${start.slice(8, 10)}/${start.slice(5, 7)}`, start, end, income_cents: 0, expense_cents: 0 });
    }
  } else {
    const start = new Date(`${range.start}T12:00:00Z`);
    for (let index = 0; index < 61; index++) {
      const month = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1, 12));
      if (month.toISOString().slice(0, 10) > range.end) break;
      buckets.push({ label: month.toLocaleDateString("pt-BR", { month: "short", ...(numberOfDays > 366 ? { year: "2-digit" as const } : {}), timeZone: "UTC" }).replace(".", ""),
        start: month.toISOString().slice(0, 10), end: isoDate(month.getUTCFullYear(), month.getUTCMonth() + 1, 0),
        income_cents: 0, expense_cents: 0 });
    }
  }
  for (const transaction of transactions) {
    if (!operational(transaction)) continue;
    const bucket = buckets.find((entry) => inRange(transaction.occurred_on, entry));
    if (bucket && transaction.type === "income") bucket.income_cents += transaction.amount_cents;
    if (bucket && transaction.type === "expense") bucket.expense_cents += transaction.amount_cents;
  }

  const previousRange = { start: addDays(range.start, -numberOfDays), end: addDays(range.start, -1) };
  const previous = input.transactions.filter((transaction) => inRange(transaction.occurred_on, previousRange) && operational(transaction) && transaction.type !== "transfer");
  const previousIncome = total(previous, "income");
  const previousExpense = total(previous, "expense");
  const percent = (current: number, before: number) => before === 0 ? null : ((current - before) / Math.abs(before)) * 100;

  return {
    accounts, categories: input.categories, transactions, budgets, goals: input.goals, range,
    recurring: input.recurring ?? [],
    comparison: previous.length === 0 ? null : {
      income_percent: percent(income, previousIncome), expense_percent: percent(expense, previousExpense),
      savings_percent: percent(income - expense, previousIncome - previousExpense),
    },
    summary: {
      balance_cents: accounts.reduce((total, account) => total + account.balance_cents, 0),
      income_cents: income, expense_cents: expense, savings_cents: income - expense,
      investment_cents: (input.investmentBalanceCents ?? 0) + accounts.filter((account) => account.kind === "investment").reduce((total, account) => total + account.balance_cents, 0),
    },
    chart: buckets.map(({ label, income_cents, expense_cents }) => ({ label, income_cents, expense_cents })),
  };
}
