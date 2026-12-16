/**
 * Administradores da plataforma são definidos fora da oficina, por e-mail.
 * Nenhum papel de membro pode conceder este acesso.
 */
const allowedEmails = (process.env.PLATFORM_ADMIN_EMAILS ?? "")
  .split(",")
  .map((item) => item.trim().toLowerCase())
  .filter(Boolean);

/** Avisa no boot quando a whitelist esta vazia em producao (fail fast). */
export function assertPlatformAdminConfigured(): void {
  if (allowedEmails.length === 0 && process.env.NODE_ENV === "production" && typeof window === "undefined") {
    console.error(
      "[platform-admin] PLATFORM_ADMIN_EMAILS nao configurado: /platform-admin ficara inacessivel.",
    );
  }
}

assertPlatformAdminConfigured();

export function isPlatformAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return allowedEmails.includes(email.trim().toLowerCase());
}
