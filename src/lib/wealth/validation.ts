import { z } from "zod";
import { parseMoney } from "@/lib/finance/calculations";
import { INVESTMENT_TYPES } from "./types";

const uuid = z.string().uuid("Identificador inválido. Atualize a página e tente novamente.");
const context = z.enum(["personal", "salon"]);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida.")
  .refine((value) => {
    const parsed = new Date(`${value}T12:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value >= "1900-01-01";
  }, "Informe uma data válida.");
const amount = z.string().transform((value, ctx) => {
  const cents = parseMoney(value);
  if (cents === null || cents < 0) {
    ctx.addIssue({ code: "custom", message: "Informe um valor em reais válido, com até dois centavos." });
    return z.NEVER;
  }
  return cents;
});
const metadata = {
  context,
  name: z.string().trim().min(1, "Informe o nome.").max(100, "Use até 100 caracteres."),
  investment_type: z.string(),
  institution: z.string().trim().max(100, "Use até 100 caracteres para a instituição."),
};

export const wealthCommandSchema = z.discriminatedUnion("operation", [
  z.object({
    operation: z.literal("investment-create"), ...metadata,
    started_on: date, account_id: uuid, amount, request_id: uuid,
  }),
  z.object({ operation: z.literal("investment-update"), ...metadata, id: uuid }),
  z.object({
    operation: z.literal("goal-move"), context, id: uuid, account_id: uuid,
    type: z.enum(["contribution", "withdrawal"]), amount, occurred_on: date,
    notes: z.string().trim().max(500, "Use até 500 caracteres para as observações."), request_id: uuid,
  }),
  z.object({
    operation: z.literal("investment-move"), context, id: uuid,
    account_id: z.union([uuid, z.literal("")]), type: z.enum(["contribution", "withdrawal", "valuation"]),
    amount, occurred_on: date, notes: z.string().trim().max(500, "Use até 500 caracteres para as observações."), request_id: uuid,
  }),
]).superRefine((command, ctx) => {
  if ((command.operation === "investment-create" || command.operation === "investment-update")
    && !INVESTMENT_TYPES[command.context].some((type) => type.value === command.investment_type)) {
    ctx.addIssue({ code: "custom", path: ["investment_type"], message: "Escolha um tipo compatível com o contexto." });
  }
  if ("amount" in command && command.amount === 0
    && !(command.operation === "investment-move" && command.type === "valuation")) {
    ctx.addIssue({ code: "custom", path: ["amount"], message: "O valor do aporte ou resgate deve ser maior que zero." });
  }
  if (command.operation === "investment-move" && command.type !== "valuation" && !command.account_id) {
    ctx.addIssue({ code: "custom", path: ["account_id"], message: "Escolha a conta da movimentação." });
  }
});
