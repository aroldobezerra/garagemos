/**
 * Administradores da plataforma são definidos fora da oficina, por e-mail.
 * Nenhum papel de membro pode conceder este acesso.
 */
export function isPlatformAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const allowed = (process.env.PLATFORM_ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}
