export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variável de ambiente ${name} não configurada.`);
  return value;
}

export const supabaseUrl = () => requireEnv("NEXT_PUBLIC_SUPABASE_URL");
export const supabaseAnonKey = () => requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
export const supabaseServiceKey = () => requireEnv("SUPABASE_SERVICE_ROLE_KEY");
export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const orderLinkSecret = () => requireEnv("ORDER_LINK_SECRET");
export const cronSecret = () => requireEnv("CRON_SECRET");
export const caktoWebhookSecret = () => requireEnv("CAKTO_WEBHOOK_SECRET");
