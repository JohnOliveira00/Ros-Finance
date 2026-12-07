import { afterEach, describe, expect, it, vi } from "vitest";
import { getAppOrigin, sanitizeLocalRedirect } from "../src/lib/supabase/redirect";
import { getSupabaseConfig, isSupabaseConfigured } from "../src/lib/supabase/config";
import { profileSchema, signInSchema, signUpSchema } from "../src/lib/supabase/auth-validation";

afterEach(() => vi.unstubAllEnvs());

describe("authentication redirect destinations", () => {
  it.each([
    "https://evil.example", "//evil.example", "/\\evil.example", "/%2fevil.example",
    "/%252fevil.example", "/%255cevil.example", "/path\nLocation: https://evil.example",
    "/%00evil", "/%0d%0aevil", "/..//evil.example", "/%2e%2e//evil.example",
    "javascript:alert(1)", "", null, undefined, "/%invalid",
  ])("rejects an unsafe destination: %s", (destination) => {
    expect(sanitizeLocalRedirect(destination)).toBe("/visao-geral");
  });

  it("preserves application paths, filters, and anchors", () => {
    expect(sanitizeLocalRedirect("/transacoes?context=salon#recentes"))
      .toBe("/transacoes?context=salon#recentes");
    expect(sanitizeLocalRedirect("/redefinir-senha")).toBe("/redefinir-senha");
  });

  it("does not invent a production origin for password emails", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(() => getAppOrigin()).toThrow("NEXT_PUBLIC_APP_URL");
  });

  it("uses a local default only during development", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(getAppOrigin()).toBe("http://localhost:3000");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://finance.example/");
    expect(getAppOrigin()).toBe("https://finance.example");
  });

  it.each(["javascript:alert(1)", "https://user:password@finance.example", "http://finance.example", "https://finance.example/extra"])(
    "rejects an unsafe application origin: %s", (origin) => {
      vi.stubEnv("NEXT_PUBLIC_APP_URL", origin);
      expect(() => getAppOrigin()).toThrow();
    },
  );
});

describe("authentication form validation", () => {
  it("accepts a real registration and trims identity fields without changing passwords", () => {
    const result = signUpSchema.parse({ name: "  Amélie Rocha  ", email: " amelie@example.com ", password: " passphrase " });
    expect(result).toEqual({ name: "Amélie Rocha", email: "amelie@example.com", password: " passphrase " });
  });

  it.each(["short", "x".repeat(129), null, undefined])("rejects invalid passwords", (password) => {
    expect(signInSchema.safeParse({ email: "amelie@example.com", password }).success).toBe(false);
  });

  it("validates the profile timezone against supported IANA timezones", () => {
    expect(profileSchema.safeParse({ name: "Amélie", timezone: "America/Fortaleza" }).success).toBe(true);
    expect(profileSchema.safeParse({ name: "Amélie", timezone: "America/Sao_Paulo" }).success).toBe(true);
    expect(profileSchema.safeParse({ name: "Amélie", timezone: "invalid/timezone" }).success).toBe(false);
  });
});

describe("Supabase public configuration", () => {
  it("allows the legacy anonymous key as a fallback", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "legacy-public-key");
    expect(getSupabaseConfig()).toEqual({ url: "https://project.supabase.co", key: "legacy-public-key" });
  });

  it("does not accept a secret Supabase key in public configuration", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_secret_never_publish");
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("allows a local Supabase instance", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "local-public-key");
    expect(isSupabaseConfigured()).toBe(true);
  });
});
