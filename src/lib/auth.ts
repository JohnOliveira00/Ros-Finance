import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function getCurrentUser() {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  return error ? null : data.user;
}

/** Revalidate identity at every protected data/action boundary, beyond proxy. */
export async function requireUser() {
  if (!isSupabaseConfigured()) redirect("/configurar");
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");
  return user;
}
