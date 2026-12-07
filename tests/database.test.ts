import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { describe, expectTypeOf, it } from "vitest";
import type { createClient as createServerClient } from "../src/lib/supabase/server";
import type { createClient as createBrowserClient } from "../src/lib/supabase/client";
import type { Database } from "../src/types/database";

type Tables = Database["public"]["Tables"];
type RequiredColumns<Row> = {
  [Key in keyof Row]-?: Record<never, never> extends Pick<Row, Key> ? never : Key;
}[keyof Row];
type InsertRequirements = { [Name in keyof Tables]: RequiredColumns<Tables[Name]["Insert"]> };
type TableContracts = { [Name in keyof Tables]: Pick<Tables[Name], "Row" | "Insert" | "Update"> };

// Os builders não são aguardados: o teste verifica o contrato TypeScript sem acessar um banco.
const client = createClient<Database>("http://127.0.0.1:54321", "chave-publica-de-teste", {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: { fetch: async () => { throw new Error("Este teste não deve realizar requisições."); } },
});

describe("contrato TypeScript do Supabase", () => {
  it("preserva o schema nos clientes SSR e no navegador sem ampliar as colunas", () => {
    expectTypeOf<Awaited<ReturnType<typeof createServerClient>>>().toEqualTypeOf<SupabaseClient<Database>>();
    expectTypeOf<ReturnType<typeof createBrowserClient>>().toEqualTypeOf<SupabaseClient<Database>>();
    expectTypeOf<TableContracts>().toExtend<Record<string, {
      Row: Record<string, unknown>;
      Insert: Record<string, unknown>;
      Update: Record<string, unknown>;
    }>>();
    expectTypeOf<string>().not.toExtend<keyof Tables["transactions"]["Row"]>();
    expectTypeOf<Tables["transactions"]["Row"]["context"]>().toEqualTypeOf<"personal" | "salon">();
    expectTypeOf<Tables["transactions"]["Insert"]["context"]>().toEqualTypeOf<"personal" | "salon">();
    expectTypeOf<Tables["transactions"]["Update"]["context"]>().toEqualTypeOf<"personal" | "salon" | undefined>();
    expectTypeOf<Tables["transactions"]["Row"]["category_id"]>().toEqualTypeOf<string | null>();
    expectTypeOf<Tables["transactions"]["Insert"]["category_id"]>().toEqualTypeOf<string | null | undefined>();
    expectTypeOf<"balance_cents">().not.toExtend<keyof Tables["accounts"]["Row"]>();
    expectTypeOf<"spent_cents">().not.toExtend<keyof Tables["budgets"]["Row"]>();
    expectTypeOf<Tables["investments"]["Row"]["request_id"]>().toEqualTypeOf<string>();
  });

  it("exige apenas as colunas sem default e não nulas das duas migrações", () => {
    expectTypeOf<InsertRequirements>().toEqualTypeOf<{
      accounts: "context" | "name" | "kind";
      categories: "context" | "name" | "type";
      transactions: "context" | "type" | "title" | "amount_cents" | "occurred_on" | "account_id";
      budgets: "context" | "category_id" | "month" | "limit_cents";
      goals: "context" | "name" | "target_cents";
      recurring_transactions: "context" | "source_transaction_id" | "type" | "title" | "amount_cents" | "account_id" | "frequency" | "start_on";
      owner_movements: "source_account_id" | "target_account_id" | "amount_cents" | "occurred_on" | "title";
      investments: "user_id" | "context" | "name" | "investment_type" | "started_on" | "request_id";
      goal_contributions: "user_id" | "context" | "goal_id" | "account_id" | "type" | "amount_cents" | "balance_after_cents" | "occurred_on" | "request_id";
      investment_movements: "user_id" | "context" | "investment_id" | "type" | "amount_cents" | "balance_after_cents" | "occurred_on" | "request_id";
    }>();
    expectTypeOf<Tables["accounts"]["Insert"]["id"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Tables["accounts"]["Insert"]["user_id"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Tables["investments"]["Insert"]["user_id"]>().toEqualTypeOf<string>();
    expectTypeOf<Tables["investments"]["Insert"]["updated_at"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Tables["goals"]["Insert"]["saved_cents"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<Tables["goals"]["Row"]["saved_cents"]>().toEqualTypeOf<number>();
  });

  it("infere insert, update e select com os tipos reais das tabelas", () => {
    const transaction = client.from("transactions").insert({
      context: "personal", type: "income", title: "Receita", amount_cents: 100,
      occurred_on: "2026-11-21", account_id: "00000000-0000-4000-8000-000000000001",
    }).select("*");
    const update = client.from("transactions").update({ status: "paid", notes: null }).select("*");
    const account = client.from("accounts").insert({ context: "salon", name: "Caixa", kind: "cash" }).select("*");
    const category = client.from("categories").insert({ context: "personal", name: "Receita", type: "income" }).select("*");
    const budget = client.from("budgets").insert({ context: "salon", category_id: "categoria", month: "2026-11-01", limit_cents: 100 }).select("*");
    const goal = client.from("goals").insert({ context: "personal", name: "Reserva", target_cents: 100 }).select("*");

    expectTypeOf(transaction).resolves.toHaveProperty("data").toEqualTypeOf<Tables["transactions"]["Row"][] | null>();
    expectTypeOf(update).resolves.toHaveProperty("data").toEqualTypeOf<Tables["transactions"]["Row"][] | null>();
    expectTypeOf(account).resolves.toHaveProperty("data").toEqualTypeOf<Tables["accounts"]["Row"][] | null>();
    expectTypeOf(category).resolves.toHaveProperty("data").toEqualTypeOf<Tables["categories"]["Row"][] | null>();
    expectTypeOf(budget).resolves.toHaveProperty("data").toEqualTypeOf<Tables["budgets"]["Row"][] | null>();
    expectTypeOf(goal).resolves.toHaveProperty("data").toEqualTypeOf<Tables["goals"]["Row"][] | null>();
    expectTypeOf<{ context: "outro" }>().not.toExtend<Tables["transactions"]["Update"]>();
    expectTypeOf<{ amount_cents: string }>().not.toExtend<Tables["transactions"]["Update"]>();
    expectTypeOf<{ status: "desconhecido" }>().not.toExtend<Tables["transactions"]["Update"]>();
  });

  it("preserva os argumentos e retornos das sete RPCs usadas pelas ações", () => {
    const owner = client.rpc("create_owner_movement", {
      p_source_account_id: "origem", p_target_account_id: "destino", p_amount_cents: 100,
      p_occurred_on: "2026-11-21", p_title: "Aporte",
    });
    const deletion = client.rpc("delete_owner_movement", { p_id: "movimentacao" });
    const recurring = client.rpc("generate_recurring_transactions", { p_context: "salon", p_until: "2026-11-21" });
    const investment = client.rpc("wealth_create_investment", {
      p_context: "personal", p_name: "Reserva", p_investment_type: "fixed_income", p_institution: "",
      p_started_on: "2026-11-21", p_account_id: "conta", p_amount_cents: 100, p_request_id: "requisicao",
    });
    const editInvestment = client.rpc("wealth_update_investment", {
      p_id: "investimento", p_name: "Reserva", p_investment_type: "fixed_income", p_institution: "",
    });
    const goal = client.rpc("wealth_move_goal", {
      p_goal_id: "meta", p_account_id: "conta", p_type: "contribution", p_amount_cents: 100,
      p_occurred_on: "2026-11-21", p_notes: "", p_request_id: "requisicao",
    });
    const valuation = client.rpc("wealth_move_investment", {
      p_investment_id: "investimento", p_account_id: null, p_type: "valuation", p_amount_cents: 100,
      p_occurred_on: "2026-11-21", p_notes: "", p_request_id: "requisicao",
    });

    expectTypeOf(owner).resolves.toHaveProperty("data").toEqualTypeOf<string | null>();
    expectTypeOf(deletion).resolves.toHaveProperty("data").toEqualTypeOf<undefined | null>();
    expectTypeOf(recurring).resolves.toHaveProperty("data").toEqualTypeOf<number | null>();
    expectTypeOf(investment).resolves.toHaveProperty("data").toEqualTypeOf<string | null>();
    expectTypeOf(editInvestment).resolves.toHaveProperty("data").toEqualTypeOf<undefined | null>();
    expectTypeOf(goal).resolves.toHaveProperty("data").toEqualTypeOf<undefined | null>();
    expectTypeOf(valuation).resolves.toHaveProperty("data").toEqualTypeOf<undefined | null>();
    expectTypeOf<{ p_id: number }>().not.toExtend<Database["public"]["Functions"]["delete_owner_movement"]["Args"]>();
    expectTypeOf<{ p_context: "personal" }>().not.toExtend<Database["public"]["Functions"]["generate_recurring_transactions"]["Args"]>();
  });
});
