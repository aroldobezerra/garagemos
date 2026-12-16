import { HttpError } from "@/lib/http";

type Bucket = { count: number; resetAt: number };

// Limite por instância. Em produção, complementar com rate limiting da Vercel/WAF.
// Não guarda dados do corpo da requisição, apenas uma chave opaca por IP e rota.
const buckets = new Map<string, Bucket>();

export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (current.count >= limit) throw new HttpError(429, "Muitas tentativas. Aguarde um momento.");
  current.count += 1;
}

export function clientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return `${scope}:${forwarded ?? "local"}`;
}

export function cleanExpiredRateLimits(): void {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}
