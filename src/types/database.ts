import type { Account, Budget, Category, Goal, OwnerMovement, RecurringTransaction, Transaction } from "./finance";
import type { GoalContribution, Investment, InvestmentMovement } from "../lib/wealth/types";

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type AccountRow = Omit<Account, "balance_cents">;
type BudgetRow = Omit<Budget, "spent_cents">;
type NullableColumns<Row> = {
  [Key in keyof Row]-?: null extends Row[Key] ? Key : never;
}[keyof Row];
type Insert<Row, Defaults extends keyof Row> =
  Omit<Row, Defaults | NullableColumns<Row>> & Partial<Pick<Row, Defaults | NullableColumns<Row>>>;

type Table<Row, Defaults extends keyof Row = never> = {
  // O SDK exige um tipo de objeto fechado; interfaces de domínio não satisfazem Record<string, unknown>.
  Row: { [Key in keyof Row]: Row[Key] };
  Insert: Insert<Row, Defaults | Extract<keyof Row, "id" | "created_at">>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      accounts: Table<AccountRow, "user_id" | "opening_balance_cents">;
      categories: Table<Category, "user_id" | "color" | "expense_kind">;
      transactions: Table<Transaction, "user_id" | "status" | "recurrence" | "financial_class">;
      budgets: Table<BudgetRow, "user_id">;
      goals: Table<Goal, "user_id" | "saved_cents">;
      recurring_transactions: Table<RecurringTransaction, "user_id" | "financial_class" | "active">;
      owner_movements: Table<OwnerMovement, "user_id">;
      investments: Table<Investment & { request_id: string }, "institution" | "current_balance_cents" | "updated_at">;
      goal_contributions: Table<GoalContribution & { request_id: string }>;
      investment_movements: Table<InvestmentMovement & { request_id: string }>;
    };
    Views: { [_ in never]: never };
    Functions: {
      generate_recurring_transactions: { Args: { p_context: string; p_until: string }; Returns: number };
      create_owner_movement: { Args: { p_source_account_id: string; p_target_account_id: string; p_amount_cents: number; p_occurred_on: string; p_title: string }; Returns: string };
      delete_owner_movement: { Args: { p_id: string }; Returns: undefined };
      wealth_create_investment: { Args: { p_context: string; p_name: string; p_investment_type: string; p_institution: string; p_started_on: string; p_account_id: string; p_amount_cents: number; p_request_id: string }; Returns: string };
      wealth_move_goal: { Args: { p_goal_id: string; p_account_id: string; p_type: string; p_amount_cents: number; p_occurred_on: string; p_notes: string; p_request_id: string }; Returns: undefined };
      wealth_move_investment: { Args: { p_investment_id: string; p_account_id: string | null; p_type: string; p_amount_cents: number; p_occurred_on: string; p_notes: string; p_request_id: string }; Returns: undefined };
      wealth_update_investment: { Args: { p_id: string; p_name: string; p_investment_type: string; p_institution: string }; Returns: undefined };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
