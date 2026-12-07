import type { Investment, InvestmentMovement } from "./types";

export function investmentTotals(investments: Investment[], movements: InvestmentMovement[]) {
  const ids = new Set(investments.map((investment) => investment.id));
  const scoped = movements.filter((movement) => ids.has(movement.investment_id));
  const contributed = scoped.filter((movement) => movement.type === "contribution")
    .reduce((sum, movement) => sum + movement.amount_cents, 0);
  const withdrawn = scoped.filter((movement) => movement.type === "withdrawal")
    .reduce((sum, movement) => sum + movement.amount_cents, 0);
  const current = investments.reduce((sum, investment) => sum + investment.current_balance_cents, 0);
  return {
    contributed_cents: contributed,
    withdrawn_cents: withdrawn,
    current_cents: current,
    result_cents: contributed > 0 ? current + withdrawn - contributed : null,
  };
}

export function wealthEvolution(movements: InvestmentMovement[]) {
  const balances = new Map<string, number>();
  const points = new Map<string, number>();
  const sorted = [...movements].sort((left, right) =>
    left.occurred_on.localeCompare(right.occurred_on)
    || left.created_at.localeCompare(right.created_at)
    || left.id.localeCompare(right.id));
  for (const movement of sorted) {
    balances.set(movement.investment_id, movement.balance_after_cents);
    points.set(movement.occurred_on, [...balances.values()].reduce((sum, value) => sum + value, 0));
  }
  return [...points].map(([date, balance_cents]) => ({ date, balance_cents }));
}

export function goalProgress(saved: number, target: number): number {
  return target > 0 ? Math.round((saved / target) * 100) : 0;
}
