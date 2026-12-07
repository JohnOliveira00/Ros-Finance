import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { currency } from "@/lib/format";
import type { Budget } from "@/types/finance";

export function BudgetProgress({ budget, name }: { budget: Budget; name: string }) {
  const percentage = budget.limit_cents > 0 ? Math.round(budget.spent_cents / budget.limit_cents * 100) : 0;
  const exceeded = percentage > 100;
  const near = percentage >= 80;
  return <div className="space-y-3">
    <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">{name}</h3><span className={`text-xs font-medium ${exceeded ? "text-destructive" : near ? "text-warning" : "text-positive"}`}>{percentage}% utilizado</span></div>
    <div className="h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label={`Orçamento de ${name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, percentage)} aria-valuetext={`${percentage}% do limite utilizado`}><div className={`h-full rounded-full ${exceeded ? "bg-destructive" : near ? "bg-warning" : "bg-primary"}`} style={{ width: `${Math.min(100, percentage)}%` }} /></div>
    <p className="text-xs text-muted-foreground"><strong className="font-medium text-foreground">{currency(budget.spent_cents)}</strong> de {currency(budget.limit_cents)}</p>
    <p className={`flex items-center gap-1.5 text-xs ${exceeded ? "text-destructive" : near ? "text-warning" : "text-muted-foreground"}`}>{near ? <AlertTriangle size={13} /> : <CheckCircle2 size={13} />}{exceeded ? `${currency(budget.spent_cents - budget.limit_cents)} acima do limite` : `${currency(budget.limit_cents - budget.spent_cents)} disponíveis no orçamento`}</p>
  </div>;
}
