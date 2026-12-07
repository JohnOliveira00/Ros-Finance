"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { saveFinanceRecord, deleteFinanceRecord } from "@/actions/finance";
import { submitWealthAction } from "@/actions/wealth";
import { MoneyInput } from "@/components/ui/money-input";
import { FormSubmit } from "@/components/ui/form-submit";
import { currency, todayIn } from "@/lib/format";
import { INVESTMENT_TYPES } from "@/lib/wealth/types";
import type { Investment } from "@/lib/wealth/types";
import type { Account, ActionResult, FinanceContext, Goal } from "@/types/finance";

const initialState: ActionResult = { success: false, message: "" };

function ActionForm({ action, children, onSuccess, label = "Salvar" }: {
  action: (previous: ActionResult, form: FormData) => Promise<ActionResult>;
  children: React.ReactNode;
  onSuccess: () => void;
  label?: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  useEffect(() => {
    if (state.success) { toast.success(state.message); onSuccess(); }
    else if (state.message) toast.error(state.message);
  }, [state, onSuccess]);
  return <form action={formAction} className="space-y-5">
    {children}
    {state.message && !state.success && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{state.message}</p>}
    <div className="flex justify-end gap-3 border-t border-border pt-5"><FormSubmit>{label}</FormSubmit></div>
  </form>;
}

function ContextField({ context }: { context: FinanceContext }) {
  return <><input type="hidden" name="context" value={context} /><p className="rounded-xl bg-blush px-3 py-2 text-sm text-rose">Contexto: <strong>{context === "personal" ? "Pessoal" : "Meu Salão"}</strong></p></>;
}

function AccountField({ accounts, label = "Conta de origem" }: { accounts: Account[]; label?: string }) {
  return <label className="field"><span className="label">{label}</span><select className="input" name="account_id" required defaultValue=""><option value="" disabled>Selecione uma conta</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {currency(account.balance_cents)}</option>)}</select></label>;
}

export function GoalForm({ context, goal, onSuccess }: { context: FinanceContext; goal?: Goal; onSuccess: () => void }) {
  return <ActionForm action={saveFinanceRecord} onSuccess={onSuccess} label={goal ? "Salvar alterações" : "Criar meta"}>
    <input type="hidden" name="entity" value="goal" />
    {goal && <input type="hidden" name="id" value={goal.id} />}
    <ContextField context={context} />
    <label className="field"><span className="label">Nome da meta</span><input name="name" className="input" required maxLength={100} placeholder={context === "personal" ? "Ex.: Reserva de emergência" : "Ex.: Reforma do salão"} defaultValue={goal?.name} autoFocus /></label>
    <div className="grid gap-4 sm:grid-cols-2"><MoneyInput name="target" defaultValue={goal?.target_cents} label="Valor objetivo" /><label className="field"><span className="label">Prazo (opcional)</span><input type="date" className="input" name="target_date" defaultValue={goal?.target_date ?? ""} /></label></div>
    <p className="text-sm text-muted-foreground">O valor acumulado é calculado pelos aportes e retiradas. Ao reservar, o dinheiro sai do saldo disponível da conta e fica separado nesta meta.</p>
  </ActionForm>;
}

export function DeleteGoalForm({ goal, onSuccess }: { goal: Goal; onSuccess: () => void }) {
  return <ActionForm action={deleteFinanceRecord} onSuccess={onSuccess} label="Excluir meta">
    <input type="hidden" name="entity" value="goal" /><input type="hidden" name="id" value={goal.id} /><input type="hidden" name="context" value={goal.context} />
    <p className="text-sm text-muted-foreground">Excluir a meta <strong className="text-foreground">{goal.name}</strong>? Esta ação não pode ser desfeita. Metas com histórico financeiro são preservadas.</p>
  </ActionForm>;
}

export function InvestmentForm({ context, accounts, investment, requestId, onSuccess }: {
  context: FinanceContext; accounts: Account[]; investment?: Investment; requestId: string; onSuccess: () => void;
}) {
  return <ActionForm action={submitWealthAction} onSuccess={onSuccess} label={investment ? "Salvar alterações" : "Registrar e reservar valor"}>
    <input type="hidden" name="operation" value={investment ? "investment-update" : "investment-create"} />
    <input type="hidden" name="request_id" value={requestId} />
    {investment && <input type="hidden" name="id" value={investment.id} />}
    <ContextField context={context} />
    <label className="field"><span className="label">{context === "personal" ? "Nome do investimento" : "Nome da reserva"}</span><input name="name" className="input" required maxLength={100} defaultValue={investment?.name} placeholder={context === "personal" ? "Ex.: CDB de liquidez diária" : "Ex.: Novos equipamentos"} autoFocus /></label>
    <div className="grid gap-4 sm:grid-cols-2"><label className="field"><span className="label">Tipo</span><select name="investment_type" className="input" defaultValue={investment?.investment_type ?? INVESTMENT_TYPES[context][0].value}>{INVESTMENT_TYPES[context].map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></label>
    <label className="field"><span className="label">Instituição (opcional)</span><input name="institution" className="input" maxLength={100} defaultValue={investment?.institution ?? ""} placeholder="Ex.: Banco ou corretora" /></label></div>
    {!investment && <><div className="grid gap-4 sm:grid-cols-2"><MoneyInput name="amount" label="Aporte inicial" /><label className="field"><span className="label">Data da aplicação</span><input type="date" className="input" name="started_on" required min="1900-01-01" max={todayIn()} defaultValue={todayIn()} /></label></div><AccountField accounts={accounts} /></>}
    <p className="text-sm text-muted-foreground">{investment ? "Os saldos são ajustados por aportes, resgates ou atualização manual de valor. O histórico permanece preservado." : "O aporte será retirado do saldo disponível da conta e passará a compor esta reserva. Não é uma despesa. Valores atuais são informados manualmente."}</p>
  </ActionForm>;
}

export function MovementForm({ context, accounts, id, kind, type, requestId, latestDate, onSuccess }: {
  context: FinanceContext; accounts: Account[]; id: string; kind: "goal" | "investment";
  type: "contribution" | "withdrawal" | "valuation"; requestId: string; latestDate?: string; onSuccess: () => void;
}) {
  const valuation = type === "valuation";
  return <ActionForm action={submitWealthAction} onSuccess={onSuccess} label={valuation ? "Atualizar valor informado" : type === "contribution" ? "Confirmar aporte" : "Confirmar retirada"}>
    <input type="hidden" name="operation" value={kind === "goal" ? "goal-move" : "investment-move"} />
    <input type="hidden" name="id" value={id} /><input type="hidden" name="type" value={type} /><input type="hidden" name="request_id" value={requestId} />
    <ContextField context={context} />
    <div className="grid gap-4 sm:grid-cols-2"><MoneyInput name="amount" label={valuation ? "Saldo atual total" : "Valor da movimentação"} /><label className="field"><span className="label">Data</span><input className="input" type="date" name="occurred_on" required min={latestDate ?? "1900-01-01"} max={todayIn()} defaultValue={todayIn()} /></label></div>
    {valuation ? <input type="hidden" name="account_id" value="" /> : <AccountField accounts={accounts} label={type === "withdrawal" ? "Conta que receberá o valor" : "Conta de origem"} />}
    <label className="field"><span className="label">Observações (opcional)</span><textarea className="input min-h-20 resize-y" name="notes" maxLength={500} placeholder={valuation ? "Ex.: Valor informado no extrato da instituição" : "Detalhes desta movimentação"} /></label>
    <p className="text-sm text-muted-foreground">{valuation ? "Informe o valor total atual, e não apenas o rendimento. Esta atualização não movimenta a conta bancária e não representa uma cotação automática." : type === "contribution" ? "Este valor será separado da conta selecionada. A movimentação não altera as receitas ou despesas do período." : "O valor reservado retornará à conta selecionada. A movimentação não será tratada como receita."}</p>
  </ActionForm>;
}
