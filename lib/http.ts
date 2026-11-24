import { NextResponse } from "next/server";
import { z } from "zod";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

export function problem(error: unknown) {
  if (error instanceof HttpError) {
    return NextResponse.json(
      { error: error.message, ...(error.details ? { details: error.details } : {}) },
      { status: error.status },
    );
  }
  // Não devolver stack nem mensagem interna para o cliente.
  return NextResponse.json({ error: "Não foi possível concluir a solicitação." }, { status: 500 });
}

export async function parseBody<S extends z.ZodTypeAny>(request: Request, schema: S): Promise<z.infer<S>> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    throw new HttpError(400, "Corpo da solicitação inválido.");
  }
  const result = schema.safeParse(payload);
  if (!result.success) {
    throw new HttpError(400, "Campos inválidos.", result.error.flatten());
  }
  return result.data;
}

export function parseQuery<S extends z.ZodTypeAny>(source: string | Request, schema: S): z.infer<S> {
  const url = typeof source === "string" ? source : source.url;
  const params = new URL(url).searchParams;
  const raw = Object.fromEntries(params.entries());
  const result = schema.safeParse(raw);
  if (!result.success) throw new HttpError(400, "Parâmetros inválidos.", result.error.flatten());
  return result.data;
}

export function assertFound<T>(value: T | null | undefined, message = "Registro não encontrado."): T {
  if (value === null || value === undefined) throw new HttpError(404, message);
  return value;
}

export function assertAllowed(condition: boolean, message = "Sem permissão para esta ação."): void {
  if (!condition) throw new HttpError(403, message);
}
