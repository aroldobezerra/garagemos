import { handleDataApi } from "@/lib/api/router";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ segments: string[] }> };

async function handler(request: Request, context: Context) {
  const started = performance.now();
  const { segments } = await context.params;
  if (["POST", "PATCH", "PUT", "DELETE"].includes(request.method)) {
    const origin = request.headers.get("origin");
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
    const allowed = new Set([
      ...(siteUrl ? [siteUrl] : []),
      "http://localhost:3000",
      "http://localhost:3102",
    ]);
    if (origin && !allowed.has(origin)) {
      return Response.json({ error: "Origem não autorizada." }, { status: 403 });
    }
  }
  const response = await handleDataApi(request, segments);
  const totalMs = Math.round(performance.now() - started);
  console.log(`[api/route] ${request.method} /${segments.join("/")} ${response.status} routeTotal=${totalMs}ms`);
  return response;
}

export const GET = handler;
export const POST = handler;
export const PATCH = handler;
export const DELETE = handler;
