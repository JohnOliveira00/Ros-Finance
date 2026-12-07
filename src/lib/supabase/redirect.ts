/** Only application-local paths may be used as authentication destinations. */
export function sanitizeLocalRedirect(
  value: unknown,
  fallback = "/visao-geral",
): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  let decoded = value;
  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      if (
        decoded.startsWith("//") || decoded.includes("\\") ||
        /[\u0000-\u001f\u007f]/.test(decoded)
      ) return fallback;
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      if (attempt === 4) return fallback;
      decoded = next;
    }
    const base = "https://application.invalid";
    const parsed = new URL(value, base);
    if (parsed.origin !== base) return fallback;
    // Resolve dot segments before checking, including encoded dot segments.
    const decodedUrl = new URL(decoded, base);
    if (decodedUrl.origin !== base || decodedUrl.pathname.startsWith("//")) return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/** Never derive email destinations from untrusted Host / forwarded headers. */
export function getAppOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!configured && process.env.NODE_ENV === "production") {
    throw new Error("Configure NEXT_PUBLIC_APP_URL para enviar emails em produção.");
  }
  const parsed = new URL(configured || "http://localhost:3000");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
  if (
    (parsed.protocol !== "https:" && !(local && parsed.protocol === "http:")) ||
    parsed.username || parsed.password || parsed.search || parsed.hash ||
    parsed.pathname !== "/"
  ) {
    throw new Error("NEXT_PUBLIC_APP_URL deve conter a origem pública da aplicação.");
  }
  return parsed.origin;
}
