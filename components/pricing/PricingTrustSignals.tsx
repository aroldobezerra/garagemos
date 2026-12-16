"use client";

import { cn } from "@/lib/format";
import { ShieldCheck, Users, Clock, Award, Lock } from "lucide-react";

const TRUST_SIGNALS = [
  { icon: Users, label: "45+ oficinas ativas", description: "Crescendo toda semana" },
  { icon: Award, label: "85% retenção 90 dias", description: "Acima da média do mercado" },
  { icon: Clock, label: "14 dias grátis", description: "Sem cartão de crédito" },
  { icon: ShieldCheck, label: "Cancelamento 1 clique", description: "Sem fidelidade, sem multa" },
  { icon: Lock, label: "LGPD compliant", description: "Dados seguros no Brasil" },
  { icon: Clock, label: "99.9% uptime", description: "Infraestrutura AWS" },
];

export function PricingTrustSignals({ className }: { className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 md:grid-cols-3 gap-4 max-w-4xl mx-auto", className)} role="list" aria-label="Sinais de confiança">
      {TRUST_SIGNALS.map((signal, index) => (
        <div
          key={signal.label}
          className="group flex items-center gap-3 rounded-xl border border-border/50 bg-surface/50 p-4 transition-all duration-300 hover:border-accent/50 hover:bg-surface hover:shadow-lg hover:shadow-accent/10"
          role="listitem"
        >
          <div className="flex-shrink-0 flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10 text-accent group-hover:bg-accent group-hover:text-on-accent transition-colors">
            <signal.icon className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-text truncate">{signal.label}</p>
            <p className="text-xs text-text-muted truncate">{signal.description}</p>
          </div>
        </div>
      ))}
    </div>
  );
}