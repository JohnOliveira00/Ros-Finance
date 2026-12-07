import type { Account, FinanceContext, Goal } from "@/types/finance";

export interface Investment {
  id: string;
  user_id: string;
  context: FinanceContext;
  name: string;
  investment_type: string;
  institution: string;
  started_on: string;
  current_balance_cents: number;
  created_at: string;
  updated_at: string;
}

export interface GoalContribution {
  id: string;
  user_id: string;
  context: FinanceContext;
  goal_id: string;
  account_id: string;
  type: "contribution" | "withdrawal";
  amount_cents: number;
  balance_after_cents: number;
  occurred_on: string;
  notes: string | null;
  created_at: string;
}

export interface InvestmentMovement {
  id: string;
  user_id: string;
  context: FinanceContext;
  investment_id: string;
  account_id: string | null;
  type: "contribution" | "withdrawal" | "valuation";
  amount_cents: number;
  balance_after_cents: number;
  occurred_on: string;
  notes: string | null;
  created_at: string;
}

export interface WealthData {
  investments: Investment[];
  goalContributions: GoalContribution[];
  investmentMovements: InvestmentMovement[];
}

export interface WealthViewProps {
  context: FinanceContext;
  accounts: Account[];
  goals: Goal[];
  data: WealthData;
  demo?: boolean;
}

export const INVESTMENT_TYPES: Record<FinanceContext, { value: string; label: string }[]> = {
  personal: [
    { value: "fixed_income", label: "Renda fixa" },
    { value: "stocks", label: "Ações" },
    { value: "funds", label: "Fundos" },
    { value: "pension", label: "Previdência" },
    { value: "other", label: "Outros" },
  ],
  salon: [
    { value: "maintenance", label: "Manutenção" },
    { value: "equipment", label: "Equipamentos" },
    { value: "renovation", label: "Reforma e ampliação" },
    { value: "working_capital", label: "Capital de giro" },
    { value: "training", label: "Treinamentos" },
    { value: "other", label: "Outras reservas" },
  ],
};

export function investmentTypeLabel(type: string, context: FinanceContext): string {
  return INVESTMENT_TYPES[context].find((item) => item.value === type)?.label ?? "Outros";
}
