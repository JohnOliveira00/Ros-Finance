"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { wealthCommandSchema } from "@/lib/wealth/validation";
import type { ActionResult } from "@/types/finance";

const knownErrors = [
  "Sessão inválida.", "Meta não encontrada.", "Investimento não encontrado.",
  "Escolha uma conta do mesmo contexto.", "Saldo insuficiente na conta de origem.",
  "A retirada supera o valor reservado na meta.", "O resgate supera o saldo atual informado.",
  "A data deve ser igual ou posterior à última movimentação da meta.",
  "A data deve ser igual ou posterior à última movimentação do investimento.",
  "O saldo da meta ultrapassa o limite permitido.", "O saldo ultrapassa o limite permitido.",
  "Dados da movimentação inválidos.", "Informe valor e data válidos para o aporte inicial.",
];

export async function submitWealthAction(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = wealthCommandSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "Confira os campos do formulário." };
  const command = parsed.data;
  const timeZone = typeof user.user_metadata?.timezone === "string" ? user.user_metadata.timezone : "America/Fortaleza";
  let today: string;
  try {
    today = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  }
  const movementDate = "occurred_on" in command ? command.occurred_on : "started_on" in command ? command.started_on : null;
  if (movementDate && movementDate > today) return { success: false, message: "Aportes, resgates e avaliações devem usar uma data até hoje." };

  try {
    const supabase = await createClient();
    let error: { message: string } | null = null;
    if (command.operation === "investment-create") {
      ({ error } = await supabase.rpc("wealth_create_investment", {
        p_context: command.context, p_name: command.name, p_investment_type: command.investment_type,
        p_institution: command.institution, p_started_on: command.started_on, p_account_id: command.account_id,
        p_amount_cents: command.amount, p_request_id: command.request_id,
      }));
    } else if (command.operation === "investment-update") {
      ({ error } = await supabase.rpc("wealth_update_investment", {
        p_id: command.id, p_name: command.name, p_investment_type: command.investment_type, p_institution: command.institution,
      }));
    } else if (command.operation === "goal-move") {
      ({ error } = await supabase.rpc("wealth_move_goal", {
        p_goal_id: command.id, p_account_id: command.account_id, p_type: command.type,
        p_amount_cents: command.amount, p_occurred_on: command.occurred_on,
        p_notes: command.notes, p_request_id: command.request_id,
      }));
    } else {
      ({ error } = await supabase.rpc("wealth_move_investment", {
        p_investment_id: command.id, p_account_id: command.type === "valuation" ? null : command.account_id,
        p_type: command.type, p_amount_cents: command.amount, p_occurred_on: command.occurred_on,
        p_notes: command.notes, p_request_id: command.request_id,
      }));
    }
    if (error) return {
      success: false,
      message: knownErrors.find((message) => error!.message.includes(message))
        ?? "Não foi possível salvar. Confira os dados e a conexão antes de tentar novamente.",
    };
    revalidatePath("/", "layout");
    return { success: true, message: command.operation === "investment-update" ? "Dados atualizados." : "Movimentação registrada com sucesso." };
  } catch {
    return { success: false, message: "A conexão foi interrompida. Confira o histórico antes de tentar novamente; o formulário mantém o identificador da operação para evitar duplicações." };
  }
}
