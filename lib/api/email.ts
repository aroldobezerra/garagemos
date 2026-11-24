import { Resend } from "resend";
import { requireEnv } from "@/lib/env";

export async function sendTransactional(input: {
  to: string;
  subject: string;
  html: string;
}): Promise<string | null> {
  const resend = new Resend(requireEnv("RESEND_API_KEY"));
  const { data, error } = await resend.emails.send({
    from: requireEnv("EMAIL_FROM"),
    to: [input.to],
    subject: input.subject,
    html: input.html,
  });
  if (error) throw new Error(error.message);
  return data?.id ?? null;
}

export function orderEmailHtml(link: string, orderNumber: string): string {
  return [
    `<p>Olá!</p>`,
    `<p>A ordem <strong>${orderNumber}</strong> foi atualizada pela oficina.</p>`,
    `<p><a href="${link}">Acompanhar o atendimento</a></p>`,
    `<p>Este link expira em 7 dias e não pede login.</p>`,
  ].join("");
}
