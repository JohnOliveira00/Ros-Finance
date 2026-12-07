export type FinanceContext = "personal" | "salon";
export type Period = "week" | "month" | "quarter" | "year";
export type TransactionType = "income" | "expense" | "transfer";
export type TransactionStatus = "paid" | "pending";
export type Recurrence = "none" | "weekly" | "monthly" | "yearly";
export type FinancialClass = "operational" | "owner_contribution" | "owner_withdrawal";
export type AccountKind = "checking" | "savings" | "investment" | "cash";

export interface OwnedRecord {
  id: string;
  user_id: string;
  context: FinanceContext;
  created_at: string;
}

export interface Account extends OwnedRecord {
  name: string;
  kind: AccountKind;
  opening_balance_cents: number;
  balance_cents: number;
}

export interface Category extends OwnedRecord {
  name: string;
  type: "income" | "expense";
  color: string;
  expense_kind: "fixed" | "variable";
}

export interface Transaction extends OwnedRecord {
  type: TransactionType;
  title: string;
  amount_cents: number;
  occurred_on: string;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  status: TransactionStatus;
  payment_method: string | null;
  notes: string | null;
  recurrence: Recurrence;
  recurrence_id: string | null;
  occurrence_date: string | null;
  financial_class: FinancialClass;
  owner_movement_id: string | null;
}

export interface Budget extends OwnedRecord {
  category_id: string;
  month: string;
  limit_cents: number;
  spent_cents: number;
}

export interface Goal extends OwnedRecord {
  name: string;
  target_cents: number;
  saved_cents: number;
  target_date: string | null;
}

export interface DateRange {
  start: string;
  end: string;
}

export interface FinanceSummary {
  balance_cents: number;
  income_cents: number;
  expense_cents: number;
  savings_cents: number;
  investment_cents: number;
}

export interface ChartPoint {
  label: string;
  income_cents: number;
  expense_cents: number;
}

export interface FinanceData {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  summary: FinanceSummary;
  chart: ChartPoint[];
  range: DateRange;
  comparison: {
    income_percent: number | null;
    expense_percent: number | null;
    savings_percent: number | null;
  } | null;
  recurring: RecurringTransaction[];
}

export interface RecurringTransaction extends OwnedRecord {
  source_transaction_id: string;
  type: "income" | "expense";
  title: string;
  amount_cents: number;
  account_id: string;
  category_id: string | null;
  payment_method: string | null;
  notes: string | null;
  frequency: Exclude<Recurrence, "none">;
  start_on: string;
  financial_class: FinancialClass;
  active: boolean;
}

export interface OwnerMovement {
  id: string;
  user_id: string;
  source_account_id: string;
  target_account_id: string;
  amount_cents: number;
  occurred_on: string;
  title: string;
  created_at: string;
}

export interface ActionResult {
  success: boolean;
  message: string;
}

export type FinanceEntity = "transaction" | "account" | "category" | "budget" | "goal" | "owner_movement";
