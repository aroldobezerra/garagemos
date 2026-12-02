import { handleDataApi } from "@/lib/api/router";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ segments: string[] }> };

async function handler(request: Request, context: Context) {
  const started = performance.now();
  const { segments } = await context.params;
  const response = await handleDataApi(request, segments);
  const totalMs = Math.round(performance.now() - started);
  console.log(`[api/route] ${request.method} /${segments.join("/")} ${response.status} routeTotal=${totalMs}ms`);
  return response;
}

export const GET = handler;
export const POST = handler;
export const PATCH = handler;
export const DELETE = handler;
