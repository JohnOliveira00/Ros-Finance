import { AuthenticatedFinancePage } from "@/components/layout/authenticated-finance-page";
import type { FinancePageProps } from "@/lib/finance/filters";
export const metadata = { title: "Relatórios" };
export default function Page(props: FinancePageProps) { return <AuthenticatedFinancePage {...props} page="relatorios" />; }
