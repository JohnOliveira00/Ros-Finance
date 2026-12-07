import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default function Home() {
  redirect(isSupabaseConfigured() ? "/visao-geral" : "/demo");
}
