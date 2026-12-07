import "server-only";

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "./config";
import { getAppOrigin, sanitizeLocalRedirect } from "./redirect";

/** Keep session cookies on the exact redirect response returned to the browser. */
export function createRouteClient(request: NextRequest) {
  const { url, key } = getSupabaseConfig();
  const response = NextResponse.redirect(new URL("/visao-geral", getAppOrigin()));
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Referrer-Policy", "no-referrer");
  const supabase = createServerClient(url, key, {
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  function redirectTo(path: string) {
    response.headers.set("Location", new URL(sanitizeLocalRedirect(path), getAppOrigin()).toString());
    return response;
  }
  return { supabase, redirectTo };
}
