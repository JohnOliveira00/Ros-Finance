"use client";

import { ArrowDownLeft, ArrowUpRight, RefreshCw } from "lucide-react";
import { currency, dateLabel } from "@/lib/format";
import type { Account } from "@/types/finance";
import type { GoalContribution, InvestmentMovement } from "@/lib/wealth/types";

export function WealthHistory({ movements, accounts }: { movements: (GoalContribution | InvestmentMovement)[]; accounts: Account[] }) {
  const sorted = [...movements].sort((left, right) => right.occurred_on.localeCompare(left.occurred_on) || right.created_at.localeCompare(left.created_at));
  if (!sorted.length) return <p className="py-8 text-center text-sm text-muted-foreground">Os aportes e retiradas aparecerão aqui após a primeira movimentação.</p>;
  return <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">{sorted.map((movement) => {
    const valuation = movement.type === "valuation";
    const Icon = valuation ? RefreshCw : movement.type === "contribution" ? ArrowDownLeft : ArrowUpRight;
    return <div key={movement.id} className="flex gap-3 border-b border-border pb-4 last:border-0">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blush text-rose"><Icon size={18} /></span>
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-1"><p className="text-sm font-semibold">{valuation ? "Atualização manual de saldo" : movement.type === "contribution" ? "Aporte" : "Retirada"}</p><strong className="font-display tabular-nums">{currency(valuation ? movement.balance_after_cents : movement.amount_cents)}</strong></div>
        <p className="mt-1 text-xs text-muted-foreground">{dateLabel(movement.occurred_on)}{movement.account_id ? ` · ${accounts.find((account) => account.id === movement.account_id)?.name ?? "Conta financeira"}` : " · Valor informado pela usuária"}</p>
        {!valuation && <p className="mt-1 text-xs text-muted-foreground">Saldo reservado após a operação: {currency(movement.balance_after_cents)}</p>}
        {movement.notes && <p className="mt-2 break-words text-sm text-muted-foreground">{movement.notes}</p>}
      </div>
    </div>;
  })}</div>;
}
