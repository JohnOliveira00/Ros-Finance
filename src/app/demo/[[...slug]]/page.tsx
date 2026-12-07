import { notFound } from "next/navigation";
import { FinanceContent } from "@/components/layout/finance-content";
import { getDemoData } from "@/lib/demo/data";
import { readFinanceFilters, type FinancePageProps } from "@/lib/finance/filters";
import { isFinancePage } from "@/lib/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Demonstração" };

export default async function DemoPage({ params, searchParams }: FinancePageProps & { params: Promise<{ slug?: string[] }> }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const page = slug?.[0] ?? "visao-geral";
  if ((slug?.length ?? 0) > 1 || !isFinancePage(page)) notFound();
  const { context, period, range, rangeError } = readFinanceFilters(query);
  const { finance, wealth } = getDemoData(context, period, range);
  return <FinanceContent page={page} context={context} period={period} data={finance} wealth={wealth} demo
    name="Amélie Rocha" email="" timezone="America/Fortaleza" rangeError={rangeError}
    initialCategory={typeof query.category === "string" ? query.category : undefined} />;
}
