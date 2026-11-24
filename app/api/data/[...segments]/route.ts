import { handleDataApi } from "@/lib/api/router";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ segments: string[] }> };

async function handler(request: Request, context: Context) {
  const { segments } = await context.params;
  return handleDataApi(request, segments);
}

export const GET = handler;
export const POST = handler;
export const PATCH = handler;
export const DELETE = handler;
