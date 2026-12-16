import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createRecoveryToken, recoveryCookie } from "@/lib/recovery";
import { getSupabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const allowedNext = new Set(["/redefinir-senha"]);

function safeNext(value: string | null): string {
  if (!value || !allowedNext.has(value)) return "/redefinir-senha";
  return value;
}

function loginError(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/entrar";
  url.search = "?erro=recuperacao";
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const code = searchParams.get("code");
  const flowId = searchParams.get("sb_flow_id") ?? searchParams.get("flow_id") ?? undefined;
  const next = safeNext(searchParams.get("next"));

  // Este endpoint é exclusivo da recuperação de senha. Templates com TokenHash
  // podem não repetir o parâmetro, então só recusamos um tipo diferente.
  if (type && type !== "recovery") return loginError(request);

  const supabase = await getSupabaseServer();
  let userId: string | undefined;

  if (tokenHash) {
    const { data, error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
    if (error) return loginError(request);
    userId = data.user?.id;
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
    if (error) return loginError(request);
    userId = data.user?.id;
  } else {
    return loginError(request);
  }

  if (!userId) return loginError(request);

  const cookieStore = await cookies();
  cookieStore.set(recoveryCookie.name, createRecoveryToken(userId), recoveryCookie.options);

  const url = request.nextUrl.clone();
  url.pathname = next;
  url.search = "";
  return NextResponse.redirect(url);
}
