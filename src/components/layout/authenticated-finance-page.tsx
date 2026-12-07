import "server-only";
import { cookies } from "next/headers";
import { requireUser } from "@/lib/auth";
import { readFinanceFilters, type FinancePageProps } from "@/lib/finance/filters";
import type { FinancePageName } from "@/lib/navigation";
import { getFinanceData, getOwnerMovementAccounts } from "@/services/finance";
import { getWealthData } from "@/services/wealth";
import { FinanceContent } from "@/components/layout/finance-content";
import type { WealthData } from "@/lib/wealth/types";

export async function AuthenticatedFinancePage({ page, searchParams }: FinancePageProps & { page: FinancePageName }) {
  const user = await requireUser();
  const [params, cookieStore] = await Promise.all([searchParams, cookies()]);
  const { context, period, range, rangeError } = readFinanceFilters(params, {
    context: cookieStore.get("rose-context")?.value,
    period: cookieStore.get("rose-period")?.value,
  });
  const [data, wealth, ownerAccounts] = await Promise.all([
    getFinanceData(context, period, range),
    page === "metas" ? getWealthData(context) : Promise.resolve<WealthData>({ investments: [], goalContributions: [], investmentMovements: [] }),
    page === "contas" ? getOwnerMovementAccounts() : Promise.resolve([]),
  ]);
  return <FinanceContent page={page} context={context} period={period} data={data} wealth={wealth} ownerAccounts={ownerAccounts} rangeError={rangeError}
    name={typeof user.user_metadata.full_name === "string" ? user.user_metadata.full_name : "Você"}
    timezone={typeof user.user_metadata.timezone === "string" ? user.user_metadata.timezone : "America/Fortaleza"}
    email={user.email ?? ""} initialCategory={typeof params.category === "string" ? params.category : undefined} />;
}
