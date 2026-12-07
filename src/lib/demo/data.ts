import { addDays, calculateFinanceData, todayInBrazil } from "@/lib/finance/calculations";
import type { Account, Budget, Category, DateRange, FinanceContext, Goal, Period, Transaction } from "@/types/finance";
import type { WealthData } from "@/lib/wealth/types";

// Fixtures exclusivas da demonstração; nunca são enviadas a serviços de persistência.
export function getDemoData(context: FinanceContext, period: Period, range?: DateRange, today = todayInBrazil()) {
  const salon = context === "salon";
  const id = (value: number) => `${salon ? "22222222" : "11111111"}-0000-4000-8000-${String(value).padStart(12, "0")}`;
  const owned = { user_id: id(0), context, created_at: `${addDays(today, -120)}T12:00:00Z` };
  const accounts: Omit<Account, "balance_cents">[] = [
    { ...owned, id: id(1), name: salon ? "Conta do salão" : "Conta principal", kind: "checking", opening_balance_cents: salon ? 2800000 : 1600000 },
    { ...owned, id: id(2), name: salon ? "Caixa de atendimentos" : "Reserva pessoal", kind: salon ? "cash" : "savings", opening_balance_cents: salon ? 250000 : 520000 },
  ];
  const names = salon ? ["Atendimentos", "Venda de produtos", "Aluguel", "Produtos e materiais", "Equipe", "Marketing", "Água e energia"] : ["Salário", "Trabalhos extras", "Moradia", "Alimentação", "Transporte", "Lazer", "Saúde"];
  const colors = ["#167a61", "#398a78", "#9f2158", "#db4d86", "#b67fa1", "#c49b70", "#9673aa"];
  const categories: Category[] = names.map((name, index) => ({
    ...owned, id: id(10 + index), name, type: index < 2 ? "income" : "expense", color: colors[index], expense_kind: index === 2 || (salon && index === 4) ? "fixed" : "variable",
  }));
  const transactions: Transaction[] = [];
  function transaction(daysAgo: number, categoryIndex: number, amount: number, title: string, status: "paid" | "pending" = "paid") {
    const occurred_on = addDays(today, -daysAgo);
    transactions.push({
      ...owned, id: id(100 + transactions.length), created_at: `${occurred_on}T12:00:00Z`,
      type: categories[categoryIndex].type, title, amount_cents: amount, occurred_on, account_id: id(1),
      to_account_id: null, category_id: categories[categoryIndex].id, status, payment_method: "Pix",
      notes: "Registro fictício da demonstração.", recurrence: "none", recurrence_id: null,
      occurrence_date: null, financial_class: "operational", owner_movement_id: null,
    });
  }
  for (let month = 0; month < 4; month++) {
    transaction(5 + month * 30, 0, salon ? 780000 + month * 12000 : 820000, salon ? "Serviços de cabelo e estética" : "Salário mensal");
    transaction(14 + month * 30, 1, salon ? 168000 : 185000, salon ? "Venda de produtos" : "Projeto freelance");
    transaction(3 + month * 30, 2, salon ? 245000 : 185000, salon ? "Aluguel do espaço" : "Aluguel da residência");
    transaction(12 + month * 30, 4, salon ? 285000 : 32000, salon ? "Pagamento da equipe" : "Transporte do mês");
    transaction(18 + month * 30, 6, salon ? 32000 : 28000, salon ? "Água e energia" : "Consulta e cuidados");
  }
  for (let week = 0; week < 17; week++) {
    transaction(1 + week * 7, 3, salon ? 32000 + week * 200 : 19500 + week * 150, salon ? "Reposição de cosméticos" : "Compras do mercado");
    transaction(4 + week * 7, 5, salon ? 12500 : 8500, salon ? "Campanha nas redes sociais" : "Passeio de fim de semana");
    if (salon) transaction(2 + week * 7, 0, 115000 + week * 1200, "Atendimentos da semana");
  }
  transaction(0, 3, salon ? 48500 : 28000, salon ? "Pedido de produtos a pagar" : "Compra a pagar", "pending");
  transactions.push({ ...transactions[0], id: id(500), type: "transfer", title: salon ? "Reforço do caixa" : "Transferência para reserva", amount_cents: 50000, occurred_on: today, created_at: `${today}T13:00:00Z`, category_id: null, to_account_id: id(2) });

  const goals: Goal[] = [
    { ...owned, id: id(600), name: salon ? "Renovação do espaço" : "Reserva de emergência", target_cents: salon ? 1800000 : 1200000, saved_cents: 780000, target_date: addDays(today, 180) },
    { ...owned, id: id(601), name: salon ? "Novos equipamentos" : "Próxima viagem", target_cents: 800000, saved_cents: 320000, target_date: addDays(today, 240) },
  ];
  const wealth: WealthData = {
    investments: [{ ...owned, id: id(700), name: salon ? "Reserva de capital de giro" : "Reserva em renda fixa", investment_type: salon ? "working_capital" : "fixed_income", institution: "Instituição demonstrativa", started_on: addDays(today, -90), current_balance_cents: 558000, updated_at: `${today}T12:00:00Z` }],
    goalContributions: goals.flatMap(goal => [
      { ...owned, id: `${goal.id.slice(0, -3)}${goal.id.endsWith("600") ? "810" : "820"}`, goal_id: goal.id, account_id: id(1), type: "contribution" as const, amount_cents: goal.saved_cents / 2, balance_after_cents: goal.saved_cents / 2, occurred_on: addDays(today, -60), notes: "Aporte demonstrativo", created_at: `${addDays(today, -60)}T12:00:00Z` },
      { ...owned, id: `${goal.id.slice(0, -3)}${goal.id.endsWith("600") ? "811" : "821"}`, goal_id: goal.id, account_id: id(1), type: "contribution" as const, amount_cents: goal.saved_cents / 2, balance_after_cents: goal.saved_cents, occurred_on: addDays(today, -15), notes: "Aporte demonstrativo", created_at: `${addDays(today, -15)}T12:00:00Z` },
    ]),
    investmentMovements: [
      { ...owned, id: id(900), investment_id: id(700), account_id: id(1), type: "contribution", amount_cents: 540000, balance_after_cents: 540000, occurred_on: addDays(today, -90), notes: null },
      { ...owned, id: id(901), investment_id: id(700), account_id: null, type: "valuation", amount_cents: 0, balance_after_cents: 549000, occurred_on: addDays(today, -30), notes: "Avaliação fictícia" },
      { ...owned, id: id(902), investment_id: id(700), account_id: null, type: "valuation", amount_cents: 0, balance_after_cents: 558000, occurred_on: today, notes: "Avaliação fictícia" },
    ],
  };
  const months = [...new Set([today.slice(0, 7), addDays(`${today.slice(0, 7)}-01`, -1).slice(0, 7)])];
  const budgets: Omit<Budget, "spent_cents">[] = months.flatMap((month, monthIndex) => [2, 3, 5].map((categoryIndex, index) => ({ ...owned, id: id(1000 + monthIndex * 10 + index), category_id: id(10 + categoryIndex), month: `${month}-01`, limit_cents: [salon ? 260000 : 200000, salon ? 180000 : 100000, salon ? 60000 : 40000][index] })));
  const accountMovements = [
    ...wealth.goalContributions.map(movement => ({ account_id: movement.account_id, amount_cents: -movement.amount_cents })),
    { account_id: id(1), amount_cents: -540000 },
  ];
  const finance = calculateFinanceData({ accounts, categories, transactions, budgets, goals, period, range, today, accountMovements, investmentBalanceCents: 558000 });
  return { finance, wealth };
}
