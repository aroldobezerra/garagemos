"use client";

import { cn } from "@/lib/format";
import { Check, X, Minus } from "lucide-react";

interface ComparisonRow {
  feature: string;
  essential?: boolean | "partial" | "custom" | "addon" | "unlimited" | "q1-2027" | number | string;
  growth?: boolean | "partial" | "custom" | "addon" | "unlimited" | "q1-2027" | number | string;
  scale?: boolean | "partial" | "custom" | "addon" | "unlimited" | "q1-2027" | number | string;
  category?: string;
}

const COMPARISON_DATA: ComparisonRow[] = [
  // Cabeçalho de categoria: Usuários e Limites
  { feature: "Limites e Usuários", category: true } as unknown as ComparisonRow,
  { feature: "Usuários inclusos", essential: 3, growth: 8, scale: "unlimited" },
  { feature: "OS/mês inclusas", essential: 100, growth: 500, scale: "unlimited" },
  { feature: "Catálogo de itens", essential: 500, growth: "unlimited", scale: "unlimited" },
  { feature: "OS excedentes", essential: "R$ 1,50/OS", growth: "R$ 1,00/OS", scale: "N/A" },

  // Módulos Core
  { feature: "Módulos Core", category: true } as unknown as ComparisonRow,
  { feature: "Ordens de Serviço + Checklist + Fotos", essential: true, growth: true, scale: true },
  { feature: "Peças e Negociação", essential: true, growth: true, scale: true },
  { feature: "Agenda + Kanban", essential: true, growth: true, scale: true },
  { feature: "Clientes + Veículos 360°", essential: true, growth: true, scale: true },

  // Catálogo e Estoque
  { feature: "Catálogo e Estoque", category: true } as unknown as ComparisonRow,
  { feature: "Código de barras", essential: false, growth: true, scale: true },
  { feature: "Catálogo ilimitado", essential: false, growth: true, scale: true },

  // Financeiro
  { feature: "Financeiro e Relatórios", category: true } as unknown as ComparisonRow,
  { feature: "Financeiro / Caixa / DRE Básico", essential: true, growth: true, scale: true },
  { feature: "Relatórios avançados + DRE completo", essential: false, growth: true, scale: "custom" },
  { feature: "NF-e inclusa", essential: "addon", growth: true, scale: true },
  { feature: "Código de barras", essential: false, growth: true, scale: true },

  // Automação e Integração
  { feature: "Automação e Integração", category: true } as unknown as ComparisonRow,
  { feature: "API + Webhooks", essential: false, growth: false, scale: true },
  { feature: "SSO/SAML", essential: false, growth: false, scale: true },
  { feature: "Multi-filial nativo", essential: false, growth: false, scale: true },

  // Suporte e Mobile
  { feature: "Suporte e Mobile", category: true } as unknown as ComparisonRow,
  { feature: "Suporte por e-mail/chat no app", essential: true, growth: true, scale: true },
  { feature: "Suporte WhatsApp prioritário", essential: false, growth: true, scale: true },
  { feature: "App mobile em Q1 2027", essential: "q1-2027", growth: true, scale: true },
  { feature: "SLA + Suporte dedicado", essential: false, growth: false, scale: true },
];

type RenderValueInput = boolean | "partial" | "custom" | "addon" | "unlimited" | "q1-2027" | number | string | undefined;

function renderValue(value: boolean | "partial" | "custom" | "addon" | "unlimited" | "q1-2027" | number | string | undefined): React.ReactNode {
  if (value === true) return <Check className="w-5 h-5 text-success" aria-hidden="true" />;
  if (value === false) return <X className="w-5 h-5 text-text-muted" aria-hidden="true" />;
  if (value === "partial") return <span className="text-text-muted">Parcial</span>;
  if (value === "custom") return <span className="text-text-muted">Personalizado</span>;
  if (value === "addon") return <span className="text-warning">Add-on</span>;
  if (value === "unlimited") return <span className="text-success font-medium">Ilimitado</span>;
  if (value === "q1-2027") return <span className="text-text-muted">Q1 2027</span>;
  if (typeof value === "string") return <span className="text-text">{value}</span>;
  if (typeof value === "number") return <span className="text-text">{value}</span>;
  return <Minus className="w-5 h-5 text-text-muted" aria-hidden="true" />;
}

export function PricingComparisonTable() {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm" role="table">
        <thead>
          <tr className="border-b border-border bg-surface/50">
            <th className="text-left p-4 font-semibold text-text w-72">Recurso</th>
            <th className="text-center p-4 font-semibold text-text">
              <span className="inline-flex items-center gap-1">
                Essential
                <span className="text-xs text-text-muted">R$ 199/mês</span>
              </span>
            </th>
            <th className="text-center p-4 font-semibold text-text relative">
              <span className="inline-flex items-center gap-1">
                Growth
                <span className="text-xs text-text-muted">R$ 399/mês</span>
                <span className="ml-1 inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-accent text-on-accent">
                  ⭐ POPULAR
                </span>
              </span>
            </th>
            <th className="text-center p-4 font-semibold text-text">
              <span className="inline-flex items-center gap-1">
                Scale
                <span className="text-xs text-text-muted">R$ 999/mês</span>
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {COMPARISON_DATA.map((row, index) => {
            if (row.category) {
              return (
                <tr key={index} className="border-t border-border bg-accent/5">
                  <th colSpan={4} className="text-left p-4 font-semibold text-accent text-xs uppercase tracking-wider">
                    {row.feature}
                  </th>
                </tr>
              );
            }
            return (
              <tr key={index} className="border-b border-border/50 hover:bg-surface/50 transition-colors">
                <td className="p-4 font-medium text-text">{row.feature}</td>
                <td className="text-center p-4">{renderValue(row.essential)}</td>
                <td className="text-center p-4 font-medium">{renderValue(row.growth)}</td>
                <td className="text-center p-4">{renderValue(row.scale)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}