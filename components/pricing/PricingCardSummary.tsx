"use client";

import Link from "next/link";
import { cn } from "@/lib/format";
import { Check, Crown } from "lucide-react";

interface PlanSummary {
  id: "essential" | "growth" | "scale";
  name: string;
  monthlyPrice: number;
  annualPrice: number;
  seats: number | "unlimited";
  osLimit: number | "unlimited";
  recommended?: boolean;
  ctaText: string;
  ctaHref: string;
  features: string[];
}

const PLANS_SUMMARY = [
  {
    id: "essential",
    name: "Essential",
    description: "Para oficinas pequenas que querem organizar a operacao",
    monthlyPrice: 199,
    annualPrice: 1910,
    seats: 3,
    osLimit: 100,
    recommended: false,
    ctaText: "Comecar gratis",
    ctaHref: "/comecar?plan=essential",
    features: ["3 usuarios", "100 OS/mes", "500 itens catalogo"],
  },
  {
    id: "growth",
    name: "Growth",
    description: "Para oficinas em crescimento que precisam de mais recursos",
    monthlyPrice: 399,
    annualPrice: 3830,
    seats: 8,
    osLimit: 500,
    recommended: true,
    ctaText: "Comecar gratis",
    ctaHref: "/comecar?plan=growth",
    features: ["8 usuarios", "500 OS/mes", "NF-e inclusa", "WhatsApp", "App mobile"],
  },
  {
    id: "scale",
    name: "Scale",
    description: "Para redes de oficinas e operacoes enterprise",
    monthlyPrice: 999,
    annualPrice: 9590,
    seats: "unlimited",
    osLimit: "unlimited",
    recommended: false,
    ctaText: "Falar com vendas",
    ctaHref: "https://wa.me/5585920144923?text=Ol%C3%A1!%20Quero%20conhecer%20o%20plano%20Scale%20do%20GaragemOS.",
    features: ["Usuarios ilimitados", "Multi-filial", "API", "SSO", "SLA"],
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

function getCardClassName(plan: typeof PLANS_SUMMARY[0]): string {
  const base = "relative flex flex-col rounded-2xl border border-border bg-surface p-6 sm:p-8 transition-all duration-300 flex-1 min-h-[480px]";
  const recommended = "border-accent/50 shadow-lg shadow-accent/10 ring-2 ring-accent/20";
  const notRecommended = "hover:border-accent/50 hover:shadow-lg hover:shadow-accent/10";
  return cn(base, plan.recommended ? recommended : notRecommended);
}

function getRecommendedBadge(): string {
  return "absolute -top-3 left-1/2 -translate-x-1/2";
}

function getBadgeClassName(): string {
  return "inline-flex items-center gap-1 rounded-full bg-accent text-on-accent px-3 py-1 text-xs font-semibold";
}

function getHeaderClassName(): string {
  return "mb-6";
}

function getCardTitleClassName(): string {
  return "text-xl font-bold text-text mb-2";
}

function getCardDescriptionClassName(): string {
  return "text-sm text-text-muted mb-4";
}

function getPriceContainerClassName(): string {
  return "flex items-baseline gap-2 mb-2";
}

function getPriceClassName(): string {
  return "text-4xl font-bold text-text";
}

function getPeriodClassName(): string {
  return "text-text-muted";
}

function getSavingsClassName(): string {
  return "text-xs text-success font-medium mb-4";
}

function getFeaturesListClassName(): string {
  return "flex-1 space-y-3 mb-6";
}

function getFeatureItemClassName(): string {
  return "flex items-start gap-3";
}

function getCheckIconClassName(): string {
  return "w-5 h-5 text-success shrink-0 mt-0.5";
}

function getFeatureLabelClassName(): string {
  return "text-sm text-text-muted";
}

function getSavingsText(plan: typeof PLANS_SUMMARY[0]): string {
  const savings = Math.round((plan.monthlyPrice * 12 - plan.annualPrice) / (plan.monthlyPrice * 12) * 100);
  return `Economize ${savings}% no plano anual`;
}

function getOSLimitText(plan: typeof PLANS_SUMMARY[0]): string {
  return plan.osLimit === "unlimited" ? "OS ilimitadas" : `${plan.osLimit} OS/mes incluidas`;
}

export function PricingCardSummary({ plan }: { plan: typeof PLANS_SUMMARY[0] }) {
  return (
    <article className={`relative flex flex-col rounded-2xl border border-border bg-surface p-6 sm:p-8 transition-all duration-300 ${plan.recommended ? "border-accent/50 shadow-lg shadow-accent/10 ring-2 ring-accent/20" : "hover:border-accent/50 hover:shadow-lg hover:shadow-accent/10"} flex-1 min-h-[480px]`}>
      {plan.recommended && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="inline-flex items-center gap-1 rounded-full bg-accent text-on-accent px-3 py-1 text-xs font-semibold">
            <span className="w-3 h-3" aria-hidden="true">★</span>
            MAIS POPULAR
          </span>
        </div>
      )}

      <header className="mb-6">
        <h3 className="text-xl font-bold text-text mb-2">{plan.name}</h3>
        <p className="text-sm text-text-muted mb-4">{plan.description}</p>

        <div className="flex items-baseline gap-2 mb-2">
          <span className="text-4xl font-bold text-text">{plan.monthlyPrice.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 })}</span>
          <span className="text-text-muted">/mes</span>
        </div>

        <p className="text-xs text-success font-medium mb-4">
          Economize {Math.round((plan.monthlyPrice * 12 - plan.annualPrice) / (plan.monthlyPrice * 12) * 100)}% no plano anual
        </p>
      </header>

      <ul className="flex-1 space-y-3 mb-6" role="list">
        {plan.features.map((feature, index) => (
          <li key={index} className="flex items-start gap-3">
            <svg className="w-5 h-5 text-success shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-sm text-text-muted">{feature}</span>
          </li>
        ))}
      </ul>

      <footer className="mt-auto pt-4 border-t border-border">
        <a
          href={plan.ctaHref}
          className={`inline-flex items-center justify-center w-full px-6 py-3 text-base font-semibold rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent focus:ring-offset-surface ${plan.recommended ? "bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-hover shadow-lg shadow-accent/25 hover:shadow-accent/40" : "bg-surface text-text border border-border hover:bg-surface-muted"}`}
        >
          {plan.ctaText}
        </a>
        <p className="text-center text-xs text-text-muted mt-3">
          14 dias gratis - Sem cartao - Cancele quando quiser
        </p>
      </footer>
    </article>
  );
}

export { PLANS_SUMMARY };