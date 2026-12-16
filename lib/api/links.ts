import { createHmac, timingSafeEqual } from "node:crypto";
import { orderLinkSecret, siteUrl } from "@/lib/env";
import { HttpError } from "@/lib/http";

interface Payload {
  org: string;
  order: string;
  exp: number;
}

function sign(data: string): string {
  return createHmac("sha256", orderLinkSecret()).update(data).digest("base64url");
}

export function createOrderLink(orgId: string, orderId: string): string {
  const payload: Payload = {
    org: orgId,
    order: orderId,
    exp: Date.now() + 7 * 86400000,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${siteUrl()}/api/public/order/${body}.${sign(body)}`;
}

export function verifyOrderToken(token: string): Payload {
  const [body, signature, ...extra] = token.split(".");
  if (!body || !signature || extra.length) throw new HttpError(400, "Link inválido.");

  const expected = Buffer.from(sign(body));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    throw new HttpError(400, "Link inválido.");
  }

  let payload: Payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Payload;
  } catch {
    throw new HttpError(400, "Link inválido.");
  }
  if (!payload.org || !payload.order || !payload.exp || payload.exp < Date.now()) {
    throw new HttpError(410, "Este link expirou.");
  }
  return payload;
}
