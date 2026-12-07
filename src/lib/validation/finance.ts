import { z } from "zod";
import { parseMoney } from "../finance/calculations";

export const contextSchema = z.enum(["personal", "salon"]);
export const periodSchema = z.enum(["week", "month", "quarter", "year"]);
export const entitySchema = z.enum(["transaction", "account", "category", "budget", "goal", "owner_movement"]);
export const uuidSchema = z.uuid({ error: "Selecione um registro válido." });
const optionalUuid = z.preprocess((value) => value === "" || value === null ? undefined : value, uuidSchema.optional());
const text = (max: number) => z.string().trim().min(1, "Preencha este campo.").max(max, `Use no máximo ${max} caracteres.`);
const optionalText = (max: number) => z.preprocess((value) => value === "" || value === null ? undefined : value, z.string().trim().max(max).optional());

export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida.")
  .refine((value) => {
    const parsed = new Date(`${value}T12:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value >= "1900-01-01" && value <= "2200-12-31";
  }, "Informe uma data válida entre 1900 e 2200.");

function moneySchema(positive = true, allowNegative = false) {
  return z.string().transform((value, ctx) => {
    const cents = parseMoney(value, allowNegative);
    if (cents === null || (positive && cents <= 0)) {
      ctx.addIssue({ code: "custom", message: positive ? "Informe um valor positivo, com até duas casas decimais." : "Informe um valor válido, com até duas casas decimais." });
      return z.NEVER;
    }
    return cents;
  });
}

const identity = { id: optionalUuid, context: contextSchema };

export const transactionSchema = z.object({
  ...identity,
  type: z.enum(["income", "expense", "transfer"]),
  title: text(120),
  amount: moneySchema(),
  occurred_on: dateSchema,
  account_id: uuidSchema,
  to_account_id: optionalUuid,
  category_id: optionalUuid,
  status: z.enum(["paid", "pending"]).default("paid"),
  payment_method: optionalText(60),
  notes: optionalText(2000),
  recurrence: z.enum(["none", "weekly", "monthly", "yearly"]).default("none"),
  financial_class: z.enum(["operational", "owner_contribution", "owner_withdrawal"]).default("operational"),
}).superRefine((value, ctx) => {
  if (value.type === "transfer") {
    if (!value.to_account_id || value.to_account_id === value.account_id) ctx.addIssue({ code: "custom", path: ["to_account_id"], message: "Escolha uma conta de destino diferente da origem." });
    if (value.recurrence !== "none") ctx.addIssue({ code: "custom", path: ["recurrence"], message: "Transferências não podem ser recorrentes." });
    if (value.financial_class !== "operational") ctx.addIssue({ code: "custom", path: ["financial_class"], message: "Use a movimentação entre contextos para aportes e retiradas." });
  } else {
    if (value.financial_class === "operational" && !value.category_id) ctx.addIssue({ code: "custom", path: ["category_id"], message: "Selecione uma categoria." });
    if (value.financial_class === "owner_contribution" && value.type !== "income") ctx.addIssue({ code: "custom", message: "Aporte precisa ser uma entrada." });
    if (value.financial_class === "owner_withdrawal" && value.type !== "expense") ctx.addIssue({ code: "custom", message: "Retirada precisa ser uma saída." });
  }
});

export const accountSchema = z.object({
  ...identity, name: text(80), kind: z.enum(["checking", "savings", "investment", "cash"]),
  opening_balance: moneySchema(false, true),
});
export const categorySchema = z.object({
  ...identity, name: text(60), type: z.enum(["income", "expense"]),
  color: z.string().regex(/^#[\da-fA-F]{6}$/, "Escolha uma cor válida.").default("#db4d86"),
  expense_kind: z.enum(["fixed", "variable"]).default("variable"),
});
export const budgetSchema = z.object({
  ...identity, category_id: uuidSchema,
  month: z.string().transform((value) => /^\d{4}-\d{2}$/.test(value) ? `${value}-01` : value)
    .pipe(dateSchema.refine((value) => value.endsWith("-01"), "Informe o mês do orçamento.")),
  limit: moneySchema(),
});
export const goalSchema = z.object({
  ...identity, name: text(100), target: moneySchema(),
  target_date: z.preprocess((value) => value === "" || value === null ? undefined : value, dateSchema.optional()),
});
export const ownerMovementSchema = z.object({
  context: contextSchema, source_account_id: uuidSchema, target_account_id: uuidSchema,
  amount: moneySchema(), occurred_on: dateSchema, title: text(120),
}).refine((value) => value.source_account_id !== value.target_account_id, "Escolha contas diferentes.");

export const customRangeSchema = z.object({ start: dateSchema, end: dateSchema })
  .refine((value) => value.start <= value.end, "A data inicial deve vir antes da final.")
  .refine((value) => new Date(value.end).getTime() - new Date(value.start).getTime() <= 366 * 5 * 86_400_000, "Selecione um intervalo de até cinco anos.");
