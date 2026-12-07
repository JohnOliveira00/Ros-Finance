"use client";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { saveFinanceRecord } from "@/actions/finance";
import { MoneyInput } from "@/components/ui/money-input";
import { FormSubmit } from "@/components/ui/form-submit";
import { contextLabel, todayIn } from "@/lib/format";
import type { Account, FinanceContext } from "@/types/finance";

export function OwnerMovementForm({ accounts, context, timezone }: { accounts: Pick<Account, "id" | "name" | "context">[]; context: FinanceContext; timezone: string }) {
  const [sourceId, setSourceId] = useState(accounts.find(account => account.context === context)?.id ?? "");
  const source = accounts.find(account => account.id === sourceId);
  const [state, action] = useActionState(saveFinanceRecord, { success: false, message: "" });
  const router = useRouter();
  useEffect(() => { if (state.message) { if (state.success) { toast.success(state.message); router.refresh(); } else toast.error(state.message); } }, [state, router]);
  return <form action={action} className="space-y-5"><input type="hidden" name="entity" value="owner_movement" /><input type="hidden" name="context" value={context} />
    <div className="grid gap-4 sm:grid-cols-2"><label className="field"><span className="label">Conta de origem</span><select className="input" name="source_account_id" value={sourceId} onChange={event => setSourceId(event.target.value)} required><option value="">Selecione</option>{accounts.map(account => <option key={account.id} value={account.id}>{account.name} · {contextLabel(account.context)}</option>)}</select></label>
      <label className="field"><span className="label">Destino no outro contexto</span><select key={sourceId} className="input" name="target_account_id" defaultValue="" required><option value="">Selecione</option>{accounts.filter(account => source && account.context !== source.context).map(account => <option key={account.id} value={account.id}>{account.name} · {contextLabel(account.context)}</option>)}</select></label>
      <MoneyInput name="amount" /><label className="field"><span className="label">Data</span><input className="input" type="date" name="occurred_on" defaultValue={todayIn(timezone)} required /></label></div>
    <label className="field"><span className="label">Descrição da movimentação</span><input className="input" name="title" placeholder="Ex.: aporte para o salão" maxLength={120} required /></label>
    {state.message && <p role={state.success ? "status" : "alert"} className={`text-sm ${state.success ? "text-positive" : "text-destructive"}`}>{state.message}</p>}
    <FormSubmit>Registrar aporte ou retirada</FormSubmit>
  </form>;
}
