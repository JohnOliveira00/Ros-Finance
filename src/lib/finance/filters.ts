import { contextSchema, customRangeSchema, periodSchema } from "@/lib/validation/finance";
import type { DateRange, FinanceContext, Period } from "@/types/finance";

export type PageSearchParams = Record<string, string | string[] | undefined>;
export type FinancePageProps = { searchParams: Promise<PageSearchParams> };

export function readFinanceFilters(params: PageSearchParams, preferences: { context?: string; period?: string } = {}): {
  context: FinanceContext;
  period: Period;
  range?: DateRange;
  rangeError?: string;
} {
  const context = contextSchema.safeParse(params.context ?? preferences.context);
  const period = periodSchema.safeParse(params.period ?? preferences.period);
  const result = { context: context.success ? context.data : "personal" as const, period: period.success ? period.data : "month" as const };
  if (!params.start && !params.end) return result;
  const range = customRangeSchema.safeParse({ start: params.start, end: params.end });
  return range.success ? { ...result, range: range.data } : { ...result, rangeError: "Intervalo inválido. Informe duas datas válidas, em ordem, com até cinco anos de diferença. O período do cabeçalho foi utilizado." };
}
