// lib/billing/cakto.ts
// Configuração de URLs de checkout do Cakto para GaragemOS

import { siteUrl as getSiteUrl } from "@/lib/env";

type PlanId = "essential" | "growth" | "scale";
type Period = "monthly" | "annual";

/**
 * URLs de checkout do Cakto para cada plano e periodicidade.
 * 
 * Para obter os links:
 * 1. No painel da Cakto > Produtos > clique no produto
> 2. Copie o link de checkout (ex: https://pay.cakto.com.br/xxxxxx?sck=pagina-de-vendas)
> 3. Cole na URL correspondente abaixo
*/
const CAKTO_URLS: Record<PlanId, { monthly: string; annual: string }> = {
  essential: {
    monthly: "https://pay.cakto.com.br/jw7ioo4_1475569?sck=pagina-de-vendas",
    annual: "https://pay.cakto.com.br/32d4mb2_1476808?sck=pagina-de-vendas",
  },
  growth: {
    monthly: "https://pay.cakto.com.br/3ezg3ai_1475686?sck=pagina-de-vendas",
    annual: "https://pay.cakto.com.br/3asn4j9_1476882?sck=pagina-de-vendas",
  },
  scale: {
    monthly: "/contato?plan=scale",
    annual: "/contato?plan=scale",
  },
};

/**
 * Retorna a URL de checkout do Cakto para o plano e periodicidade informados.
 * Adiciona parâmetros de rastreamento (utm_source, utm_medium, utm_campaign).
 */
export function getCaktoCheckoutUrl(planId: PlanId, period: "monthly" | "annual"): string {
  const urls = CAKTO_URLS[planId];
  if (!urls) return getSiteUrl() + "/contato?plan=scale";

  const baseUrl = period === "monthly" ? urls.monthly : urls.annual;

  // Para o plano Scale, retorna URL relativa (não é URL do Cakto)
  if (planId === "scale") {
    return `${getSiteUrl()}/contato?plan=scale&utm_source=pricing_page&utm_medium=checkout_button&utm_campaign=garagemos_scale_${period}&plan=scale&period=${period}`;
  }

  // Para planos Cakto, adiciona parâmetros UTM
  const urlObj = new URL(baseUrl);
  urlObj.searchParams.set("utm_source", "pricing_page");
  urlObj.searchParams.set("utm_medium", "checkout_button");
  urlObj.searchParams.set("utm_campaign", `garagemos_${planId}_${period}`);
  urlObj.searchParams.set("plan", planId);
  urlObj.searchParams.set("period", period);

  return urlObj.toString();
}

export { CAKTO_URLS };