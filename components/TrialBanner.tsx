"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Clock, X, AlertCircle, Sparkles } from "lucide-react";
import { cn } from "@/lib/format";
import { getCaktoCheckoutUrl } from "@/lib/billing/cakto";

interface TrialBannerProps {
  trialEndsAt: string;
  plan: "essential" | "growth" | "starter" | "professional" | "enterprise";
  onDismiss?: () => void;
}

export function TrialBanner({ trialEndsAt, plan, onDismiss }: TrialBannerProps) {
  const [daysLeft, setDaysLeft] = useState(0);
  const [hoursLeft, setHoursLeft] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const updateCountdown = () => {
      const end = new Date(trialEndsAt).getTime();
      const now = Date.now();
      const diff = end - now;

      if (diff <= 0) {
        setDaysLeft(0);
        setHoursLeft(0);
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      
      setDaysLeft(days);
      setHoursLeft(hours);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 60 * 60 * 1000); // atualiza a cada hora
    return () => clearInterval(interval);
  }, [trialEndsAt]);

  // Não mostrar se já foi dispensado ou trial acabou
  if (dismissed || daysLeft < 0) return null;

  // Mapear plano interno para plano Cakto
  const planMap: Record<string, "essential" | "growth"> = {
    starter: "essential",
    professional: "growth",
    enterprise: "growth",
    essential: "essential",
    growth: "growth",
  };

  const caktoPlan = planMap[plan] || "essential";
  const checkoutUrl = getCaktoCheckoutUrl(caktoPlan, "monthly");

  const isUrgent = daysLeft <= 3;
  const isWarning = daysLeft <= 7;

  return (
    <div
      className={cn(
        "relative no-print mb-6 rounded-xl border p-4 transition-all duration-300",
        isUrgent
          ? "border-warning/50 bg-warning/5 text-warning-fg"
          : isWarning
          ? "border-amber-500/50 bg-amber-50/80 text-amber-900"
          : "border-blue-500/50 bg-blue-50/80 text-blue-900"
      )}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start gap-4">
        <div
          className={cn(
            "flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center",
            isUrgent
              ? "bg-warning/20 text-warning"
              : isWarning
              ? "bg-amber-100 text-amber-600"
              : "bg-blue-100 text-blue-600"
          )}
        >
          {isUrgent ? <AlertCircle className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-base">
                {isUrgent ? "⚠️ Trial acabando em breve!" : "🎁 Período de teste ativo"}
              </h3>
              <p className="mt-1 text-sm">
                {daysLeft > 0
                  ? `Faltam <strong>${daysLeft} dia${daysLeft !== 1 ? "s" : ""}</strong> ${hoursLeft > 0 ? `e ${hoursLeft}h` : ""} para o trial terminar.`
                  : hoursLeft > 0
                  ? `Menos de 1 dia! Faltam <strong>${hoursLeft}h</strong> para o trial terminar.`
                  : "Seu período de teste terminou."}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 shrink-0">
              <Link
                href={checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all",
                  isUrgent
                    ? "bg-warning text-warning-fg hover:bg-warning/90"
                    : "bg-accent text-on-accent hover:bg-accent/90"
                )}
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                Assinar {plan === "growth" || plan === "professional" || plan === "enterprise" ? "Growth" : "Essential"}
              </Link>

              {onDismiss && (
                <button
                  type="button"
                  onClick={() => {
                    setDismissed(true);
                    onDismiss?.();
                  }}
                  className={cn(
                    "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm transition-colors",
                    isUrgent
                      ? "text-warning-fg/70 hover:bg-warning/10"
                      : isWarning
                      ? "text-amber-700 hover:bg-amber-100"
                      : "text-blue-700 hover:bg-blue-100"
                  )}
                  aria-label="Dispensar aviso"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Barra de progresso visual */}
          <div className="mt-3 h-1.5 bg-black/10 rounded-full overflow-hidden" aria-hidden="true">
            <div
              className={cn(
                "h-full transition-all duration-500",
                isUrgent ? "bg-warning" : isWarning ? "bg-amber-500" : "bg-blue-500"
              )}
              style={{ width: `${Math.max(0, Math.min(100, (daysLeft / 14) * 100))}%` }}
            />
          </div>
          <p className="mt-1 text-xs opacity-70 text-center">
            Trial de 14 dias • Sem cartão • Cancele quando quiser
          </p>
        </div>
      </div>
    </div>
  );
}