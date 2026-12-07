import "server-only";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import type { FinanceContext } from "@/types/finance";
import type { GoalContribution, Investment, InvestmentMovement, WealthData } from "@/lib/wealth/types";

export async function getWealthData(context: FinanceContext): Promise<WealthData> {
  const user = await requireUser();
  const supabase = await createClient();
  async function readRows<T>(table: "investments" | "goal_contributions" | "investment_movements"): Promise<T[]> {
    const records: T[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await supabase.from(table).select("*").eq("user_id", user.id)
        .eq("context", context).order("created_at").order("id").range(offset, offset + 999);
      if (error) throw new Error("Não foi possível carregar metas e investimentos. Verifique a conexão e as migrações do Supabase.");
      records.push(...(data as unknown as T[]));
      if (data.length < 1000) return records;
    }
  }
  const [investments, goalContributions, investmentMovements] = await Promise.all([
    readRows<Investment>("investments"), readRows<GoalContribution>("goal_contributions"),
    readRows<InvestmentMovement>("investment_movements"),
  ]);
  return { investments, goalContributions, investmentMovements };
}
