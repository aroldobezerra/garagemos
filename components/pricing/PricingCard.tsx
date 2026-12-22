"use client";

import Link from "next/link";
import { cn } from "@/lib/format";
import { Check, X, Crown, ExternalLink } from "lucide-react";
import { usePricingPeriod } from "./PricingToggle";
import { getCaktoCheckoutUrl } from "@/lib/billing/cakto";

interface PlanFeature {
  label: string;
  included: boolean;
  highlight?: boolean;
}

interface PricingPlan {
  id: "essential" | "growth" | "scale";
  name: string;
  description: string;
  monthlyPrice: number;
  annualPrice: number;
  seats: number | "unlimited";
  osLimit: number | "unlimited";
  catalogLimit: number | "unlimited";
  features: {
    nfe: boolean;
    barcode: boolean;
    advancedReports: boolean;
    api: boolean;
    sso: boolean;
    multifilial: boolean;
    whatsappSupport: boolean;
    mobileApp: boolean;
  };
  recommended?: boolean;
  ctaText: string;
  ctaHref: string;
  ctaVariant?: "primary" | "secondary" | "outline";
  overagePrice?: number;
  customPricing?: boolean;
}

const PLANS: PricingPlan[] = [
  {
    id: "essential",
    name: "Essential",
    description: "Para oficinas pequenas que querem organizar a operação",
    monthlyPrice: 199,
    annualPrice: 1910,
    seats: 3,
    osLimit: 100,
    catalogLimit: 500,
    features: {
      nfe: false,
      barcode: false,
      advancedReports: false,
      api: false,
      sso: false,
      multifilial: false,
      whatsappSupport: false,
      mobileApp: false,
    },
    recommended: false,
    ctaText: "Começar 14 dias grátis",
    ctaHref: "/comecar?plan=essential",
    ctaVariant: "primary",
    overagePrice: 1.5,
  },
  {
    id: "growth",
    name: "Growth",
    description: "Para oficinas em crescimento que precisam de mais recursos",
    monthlyPrice: 399,
    annualPrice: 3830,
    seats: 8,
    osLimit: 500,
    catalogLimit: "unlimited",
    features: {
      nfe: true,
      barcode: true,
      advancedReports: true,
      api: false,
      sso: false,
      multifilial: false,
      whatsappSupport: true,
      mobileApp: true,
    },
    recommended: true,
    ctaText: "Começar 14 dias grátis",
    ctaHref: "/comecar?plan=growth",
    ctaVariant: "primary",
    overagePrice: 1.0,
  },
  {
    id: "scale",
    name: "Scale",
    description: "Para redes de oficinas e operações enterprise",
    monthlyPrice: 999,
    annualPrice: 9590,
    seats: "unlimited",
    osLimit: "unlimited",
    catalogLimit: "unlimited",
    features: {
      nfe: true,
      barcode: true,
      advancedReports: true,
      api: true,
      sso: true,
      multifilial: true,
      whatsappSupport: true,
      mobileApp: true,
    },
    recommended: false,
    ctaText: "Falar com vendas",
    ctaHref: "https://wa.me/5585920144923?text=Ol%C3%A1!%20Quero%20conhecer%20o%20plano%20Scale%20do%20GaragemOS.",
    ctaVariant: "outline",
    customPricing: false,
  },
];

function formatPrice(price: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

function formatLimit(limit: number | "unlimited"): string {
  if (limit === "unlimited") return "Ilimitado";
  return new Intl.NumberFormat("pt-BR").format(limit);
}

export function PricingCard({ plan }: { plan: PricingPlan }) {
  const { period } = usePricingPeriod();
  const price = period === "monthly" ? plan.monthlyPrice : plan.annualPrice;
  const periodLabel = period === "monthly" ? "/mês" : "/ano";
  const savings = period === "annual"
    ? Math.round((plan.monthlyPrice * 12 - plan.annualPrice) / (plan.monthlyPrice * 12) * 100)
    : 0;

  const features: PlanFeature[] = [
    { label: `${plan.seats === "unlimited" ? "Ilimitados" : `${plan.seats} usuários`}`, included: true },
    { label: `${formatLimit(plan.osLimit)} OS/mês`, included: true },
    { label: `${formatLimit(plan.catalogLimit)} itens no catálogo`, included: true },
    { label: plan.id === "essential" ? "NF-e como add-on de R$ 49/mês" : "NF-e inclusa", included: plan.features.nfe, highlight: plan.features.nfe },
    { label: "Código de barras", included: plan.features.barcode },
    { label: "Relatórios avançados + DRE", included: plan.features.advancedReports },
    ...(plan.id !== "essential" && plan.id !== "growth" ? [
      { label: "API + Webhooks", included: plan.features.api },
      { label: "Multi-filial nativo", included: plan.features.multifilial },
    ] : []),
    { label: plan.id === "essential" ? "Suporte por e-mail/chat no app" : "Suporte WhatsApp prioritário", included: plan.features.whatsappSupport },
    { label: plan.id === "essential" ? "App mobile em Q1 2027" : "App mobile nativo", included: plan.features.mobileApp },
  ];

  return (
    <article
      className={cn(
        "relative flex flex-col rounded-2xl border border-border bg-surface p-6 sm:p-8 transition-all duration-300",
        plan.recommended
          ? "border-accent/50 shadow-lg shadow-accent/10 ring-2 ring-accent/20"
          : "hover:border-accent/50 hover:shadow-lg hover:shadow-accent/10",
        "flex-1 min-h-[580px]"
      )}
    >
      {plan.recommended && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="inline-flex items-center gap-1 rounded-full bg-accent text-on-accent px-3 py-1 text-xs font-semibold">
            <Crown className="w-3 h-3" aria-hidden="true" />
            MAIS POPULAR
          </span>
        </div>
      )}

      <header className="mb-6">
        <h3 className="text-xl font-bold text-text mb-2">{plan.name}</h3>
        <p className="text-sm text-text-muted mb-4">{plan.description}</p>

        <div className="flex items-baseline gap-2 mb-2">
          {plan.customPricing ? (
            <span className="text-4xl font-bold text-text">Sob consulta</span>
          ) : (
            <span className="text-4xl font-bold text-text">{formatPrice(price)}</span>
          )}
          <span className="text-text-muted">{period === "monthly" ? "/mês" : "/ano"}</span>
        </div>

        {period === "annual" && (
          <p className="text-xs text-success font-medium mb-4">
            Economize {savings}% no plano anual — {formatPrice(plan.monthlyPrice * 12 - plan.annualPrice)}/ano de desconto
          </p>
        )}

        <p className="text-xs text-text-muted">
          {plan.osLimit === "unlimited" ? "OS ilimitadas" : `${plan.osLimit} OS/mês incluídas`}{plan.overagePrice != null ? ` · Excedente: R$ ${plan.overagePrice.toFixed(2).replace(".", ",")}/OS` : ""}
        </p>
      </header>

      <ul className="flex-1 space-y-3 mb-6" role="list">
        {features.map((feature, index) => (
          <li key={index} className="flex items-start gap-3">
            {feature.included ? (
              <Check className="w-5 h-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <X className="w-5 h-5 text-text-muted shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span className={cn("text-sm", feature.highlight ? "font-medium text-text" : "text-text-muted")}>
              {feature.label}
            </span>
          </li>
        ))}
      </ul>

      <footer className="mt-auto pt-4 border-t border-border">
        <Link
          href={getCaktoCheckoutUrl(plan.id, period)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "inline-flex items-center justify-center gap-2 w-full px-6 py-3 text-base font-semibold rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent focus:ring-offset-surface",
            plan.ctaVariant === "outline"
              ? "border border-border text-text hover:bg-surface-muted"
              : plan.ctaVariant === "secondary"
              ? "bg-surface text-text border border-border hover:bg-surface-muted"
              : "bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-hover shadow-lg shadow-accent/25 hover:shadow-accent/40"
          )}
        >
          {plan.ctaText}
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </Link>
        <p className="text-center text-xs text-text-muted mt-3">
          14 dias grátis • Sem cartão • Cancele quando quiser
        </p>
      </footer>
    </article>
  );
}

export function PricingCards() {
  return (
    <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
      {PLANS.map((plan) => (
        <PricingCard key={plan.id} plan={plan} />
      ))}
    </div>
  );
}