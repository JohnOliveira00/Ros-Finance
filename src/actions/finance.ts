"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayInBrazil } from "@/lib/finance/calculations";
import {
  accountSchema, budgetSchema, categorySchema, contextSchema, entitySchema, goalSchema,
  ownerMovementSchema, transactionSchema, uuidSchema,
} from "@/lib/validation/finance";
import type { ActionResult } from "@/types/finance";

type DataError = { code?: string; message?: string } | null;

function failure(error: DataError): ActionResult {
  const known = [
    "Uma categoria em uso não pode mudar de tipo.",
    "Altere a movimentação entre contextos como um todo.",
    "A categoria não corresponde ao tipo do lançamento.",
    "Orçamentos exigem uma categoria de despesa.",
    "Selecione duas contas suas em contextos diferentes.",
  ];
  if (error?.message && known.includes(error.message)) return { success: false, message: error.message };
  if (error?.code === "23505") return { success: false, message: "Já existe um registro com esses dados neste contexto." };
  if (error?.code === "23503") return { success: false, message: "Este registro possui movimentações vinculadas ou uma referência inválida. Preserve o histórico e confira as contas e categorias." };
  if (error?.code === "23514") return { success: false, message: "Confira os dados informados. Metas com saldo precisam ser resgatadas antes da exclusão." };
  if (error?.code === "42501") return { success: false, message: "Você não tem permissão para alterar este registro." };
  return { success: false, message: "Não foi possível salvar a alteração. Verifique a conexão e tente novamente." };
}

function done(message = "Alteração salva com sucesso."): ActionResult {
  revalidatePath("/", "layout");
  return { success: true, message };
}

export async function saveFinanceRecord(_previous: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const raw = Object.fromEntries(formData.entries());
  const entity = entitySchema.safeParse(raw.entity);
  if (!entity.success) return { success: false, message: "Tipo de registro inválido." };
  const client = await createClient();

  try {
    if (entity.data === "owner_movement") {
      if (raw.id) return { success: false, message: "Exclua a movimentação entre contextos e registre novamente para corrigir os valores." };
      const parsed = ownerMovementSchema.safeParse(raw);
      if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
      const input = parsed.data;
      const { error } = await client.rpc("create_owner_movement", {
        p_source_account_id: input.source_account_id, p_target_account_id: input.target_account_id,
        p_amount_cents: input.amount, p_occurred_on: input.occurred_on, p_title: input.title,
      });
      return error ? failure(error) : done("Movimentação registrada nas duas contas.");
    }

    if (entity.data === "transaction") {
      const parsed = transactionSchema.safeParse(raw);
      if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
      const input = parsed.data;
      const payload = {
        user_id: user.id, context: input.context, type: input.type, title: input.title,
        amount_cents: input.amount, occurred_on: input.occurred_on, account_id: input.account_id,
        to_account_id: input.type === "transfer" ? input.to_account_id! : null,
        category_id: input.type === "transfer" ? null : input.category_id ?? null,
        status: input.status, payment_method: input.payment_method ?? null, notes: input.notes ?? null,
        recurrence: input.recurrence, financial_class: input.financial_class,
      };
      const result = input.id
        ? await client.from("transactions").update(payload).eq("id", input.id).eq("user_id", user.id).eq("context", input.context).select("id").maybeSingle()
        : await client.from("transactions").insert(payload).select("id").single();
      if (result.error) return failure(result.error);
      return result.data ? done("Lançamento salvo.") : { success: false, message: "Lançamento não encontrado neste contexto." };
    }

    if (entity.data === "account") {
      const parsed = accountSchema.safeParse(raw);
      if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
      const input = parsed.data;
      const payload = { user_id: user.id, context: input.context, name: input.name, kind: input.kind, opening_balance_cents: input.opening_balance };
      const result = input.id
        ? await client.from("accounts").update(payload).eq("id", input.id).eq("user_id", user.id).eq("context", input.context).select("id").maybeSingle()
        : await client.from("accounts").insert(payload).select("id").single();
      if (result.error) return failure(result.error);
      return result.data ? done("Conta salva.") : { success: false, message: "Conta não encontrada neste contexto." };
    }

    if (entity.data === "category") {
      const parsed = categorySchema.safeParse(raw);
      if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
      const { id, ...input } = parsed.data;
      const payload = { ...input, user_id: user.id };
      const result = id
        ? await client.from("categories").update(payload).eq("id", id).eq("user_id", user.id).eq("context", input.context).select("id").maybeSingle()
        : await client.from("categories").insert(payload).select("id").single();
      if (result.error) return failure(result.error);
      return result.data ? done("Categoria salva.") : { success: false, message: "Categoria não encontrada neste contexto." };
    }

    if (entity.data === "budget") {
      const parsed = budgetSchema.safeParse(raw);
      if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
      const input = parsed.data;
      const payload = { user_id: user.id, context: input.context, category_id: input.category_id, month: input.month, limit_cents: input.limit };
      const result = input.id
        ? await client.from("budgets").update(payload).eq("id", input.id).eq("user_id", user.id).eq("context", input.context).select("id").maybeSingle()
        : await client.from("budgets").insert(payload).select("id").single();
      if (result.error) return failure(result.error);
      return result.data ? done("Orçamento salvo.") : { success: false, message: "Orçamento não encontrado neste contexto." };
    }

    const parsed = goalSchema.safeParse(raw);
    if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
    const input = parsed.data;
    const fields = { name: input.name, target_cents: input.target, target_date: input.target_date ?? null };
    const result = input.id
      ? await client.from("goals").update(fields).eq("id", input.id).eq("user_id", user.id).eq("context", input.context).select("id").maybeSingle()
      : await client.from("goals").insert({ ...fields, user_id: user.id, context: input.context }).select("id").single();
    if (result.error) return failure(result.error);
    return result.data ? done("Meta salva. Os valores reservados são alterados pelos aportes e resgates.") : { success: false, message: "Meta não encontrada neste contexto." };
  } catch {
    return failure(null);
  }
}

export async function deleteFinanceRecord(_previous: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const entity = entitySchema.safeParse(formData.get("entity"));
  const id = uuidSchema.safeParse(formData.get("id"));
  const context = contextSchema.safeParse(formData.get("context"));
  if (!entity.success || !id.success || !context.success) return { success: false, message: "Registro inválido." };
  const client = await createClient();
  try {
    if (entity.data === "owner_movement") {
      const { error } = await client.rpc("delete_owner_movement", { p_id: id.data });
      return error ? failure(error) : done("Movimentação removida das duas contas.");
    }
    const tables = { transaction: "transactions", account: "accounts", category: "categories", budget: "budgets", goal: "goals" } as const;
    const { data, error } = await client.from(tables[entity.data]).delete().eq("id", id.data).eq("user_id", user.id).eq("context", context.data).select("id").maybeSingle();
    if (error) return failure(error);
    return data ? done("Registro excluído.") : { success: false, message: "Registro não encontrado neste contexto." };
  } catch {
    return failure(null);
  }
}

export async function generateRecurringTransactions(_previous: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const context = contextSchema.safeParse(formData.get("context"));
  if (!context.success) return { success: false, message: "Contexto inválido." };
  const client = await createClient();
  let today: string;
  try { today = todayInBrazil(new Date(), String(user.user_metadata.timezone || "America/Fortaleza")); }
  catch { today = todayInBrazil(); }
  try {
    const { data, error } = await client.rpc("generate_recurring_transactions", { p_context: context.data, p_until: today });
    return error ? failure(error) : done(`${data ?? 0} lançamento(s) pendente(s) gerado(s). Marque como pago após confirmar cada pagamento.`);
  } catch {
    return failure(null);
  }
}
