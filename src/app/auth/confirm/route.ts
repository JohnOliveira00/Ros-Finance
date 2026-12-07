import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createRouteClient } from "@/lib/supabase/route-client";
import { sanitizeLocalRedirect } from "@/lib/supabase/redirect";

export const dynamic = "force-dynamic";

const allowedTypes = new Set(["email", "signup", "recovery", "email_change", "invite", "magiclink"]);

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return new NextResponse("Configure o Supabase para continuar.", {
      status: 503, headers: { "Cache-Control": "private, no-store" },
    });
  }
  const { supabase, redirectTo } = createRouteClient(request);
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  if (tokenHash && type && allowedTypes.has(type)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as EmailOtpType });
    if (!error) {
      return redirectTo(type === "recovery"
        ? "/redefinir-senha"
        : sanitizeLocalRedirect(request.nextUrl.searchParams.get("next")));
    }
  }
  return redirectTo("/entrar?erro=link-invalido");
}
