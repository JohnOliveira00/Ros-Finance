type SupabaseConfig = { url: string; key: string };

function readConfig(): SupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();

  if (!url || !key || key.startsWith("sb_secret_")) return null;
  try {
    const parsed = new URL(url);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
    if (
      (parsed.protocol !== "https:" && !(local && parsed.protocol === "http:")) ||
      parsed.username || parsed.password || parsed.search || parsed.hash ||
      (parsed.pathname !== "/" && parsed.pathname !== "")
    ) return null;
    return { url: parsed.origin, key };
  } catch {
    return null;
  }
}

export function isSupabaseConfigured(): boolean {
  return readConfig() !== null;
}

export function getSupabaseConfig(): SupabaseConfig {
  const config = readConfig();
  if (!config) throw new Error("Configure a URL e a chave pública do Supabase.");
  return config;
}
