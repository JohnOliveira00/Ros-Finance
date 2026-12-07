import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createRouteClient } from "@/lib/supabase/route-client";
import { sanitizeLocalRedirect } from "@/lib/supabase/redirect";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return new NextResponse("Configure o Supabase para continuar.", {
      status: 503, headers: { "Cache-Control": "private, no-store" },
    });
  }
  const { supabase, redirectTo } = createRouteClient(request);
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const destination = request.nextUrl.searchParams.get("type") === "recovery"
        ? "/redefinir-senha"
        : sanitizeLocalRedirect(request.nextUrl.searchParams.get("next"));
      return redirectTo(destination);
    }
  }
  return redirectTo("/entrar?erro=link-invalido");
}
