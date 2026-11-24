import { timingSafeEqual } from "node:crypto";
import { cronSecret } from "@/lib/env";
import { HttpError } from "@/lib/http";

export function requireCron(request: Request): void {
  const expected = `Bearer ${cronSecret()}`;
  const received = request.headers.get("authorization") ?? "";
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new HttpError(401, "Não autorizado.");
  }
}
