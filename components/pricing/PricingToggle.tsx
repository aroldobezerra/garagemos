"use client";

import { useState, createContext, useContext, ReactNode } from "react";
import { cn } from "@/lib/format";

interface PricingPeriodContextValue {
  period: "monthly" | "annual";
  setPeriod: (period: "monthly" | "annual") => void;
}

const PricingPeriodContext = createContext<PricingPeriodContextValue | null>(null);

export function PricingPeriodProvider({ children }: { children: ReactNode }) {
  const [period, setPeriod] = useState<"monthly" | "annual">("monthly");
  return (
    <PricingPeriodContext.Provider value={{ period, setPeriod }}>
      {children}
    </PricingPeriodContext.Provider>
  );
}

export function usePricingPeriod() {
  const context = useContext(PricingPeriodContext);
  if (!context) {
    throw new Error("usePricingPeriod must be used within a PricingPeriodProvider");
  }
  return context;
}

export function PricingToggle() {
  const { period, setPeriod } = usePricingPeriod();

  return (
    <div className="flex items-center gap-4 p-1 rounded-xl bg-surface border border-border inline-flex" role="radiogroup" aria-label="Período de cobrança">
      <button
        role="radio"
        aria-checked={period === "monthly"}
        onClick={() => setPeriod("monthly")}
        className={cn(
          "px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
          period === "monthly"
            ? "bg-accent text-on-accent shadow-sm"
            : "text-text-muted hover:text-text hover:bg-surface-muted"
        )}
      >
        Mensal
      </button>
      <button
        role="radio"
        aria-checked={period === "annual"}
        onClick={() => setPeriod("annual")}
        className={cn(
          "px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 relative",
          period === "annual"
            ? "bg-accent text-on-accent shadow-sm"
            : "text-text-muted hover:text-text hover:bg-surface-muted"
        )}
      >
        <span className="flex items-center gap-1">
          Anual
          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-semibold bg-accent/20 text-accent">
            20% OFF
          </span>
        </span>
      </button>
    </div>
  );
}