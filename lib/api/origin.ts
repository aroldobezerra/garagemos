import { HttpError } from "@/lib/http";

const ALLOWED_ORIGINS = new Set([
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, ""),
  "http://localhost:3000",
  "http://localhost:3102",
].filter(Boolean) as string[]);

/**
 * Valida se a origem da requisição é permitida.
 * Deve ser chamado em endpoints de mutação (POST/PATCH/PUT/DELETE) que usam cookies de sessão.
 */
export function requireAllowedOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin || !ALLOWED_ORIGINS.has(origin)) {
    throw new HttpError(403, "Origem não autorizada.");
  }
}

/**
 * Valida origem apenas se o header estiver presente (para compatibilidade com clients não-browser).
 * Use `requireAllowedOrigin` para proteção estrita.
 */
export function requireAllowedOriginIfPresent(request: Request): void {
  const origin = request.headers.get("origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    throw new HttpError(403, "Origem não autorizada.");
  }
}