import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE_NAME = "garagemos-recovery";
const MAX_AGE_SECONDS = 15 * 60;

function recoverySecret(): string {
  const value =
    process.env.RECOVERY_COOKIE_SECRET ??
    process.env.ORDER_LINK_SECRET ??
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!value) throw new Error("Segredo de recuperação de senha não configurado.");
  return value;
}

function sign(payload: string): string {
  return createHmac("sha256", recoverySecret()).update(payload).digest("base64url");
}

export function createRecoveryToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS,
    }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyRecoveryToken(token: string | undefined, userId: string): boolean {
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;

  const expected = sign(payload);
  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (receivedBuffer.length !== expectedBuffer.length) return false;
  if (!timingSafeEqual(receivedBuffer, expectedBuffer)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sub?: string;
      exp?: number;
    };
    return parsed.sub === userId && typeof parsed.exp === "number" && parsed.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export const recoveryCookie = {
  name: COOKIE_NAME,
  options: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  },
};
