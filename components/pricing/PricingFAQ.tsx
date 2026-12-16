"use client";

import { cn } from "@/lib/format";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

interface FAQItem {
  question: string;
  answer: React.ReactNode;
}

const FAQ_ITEMS: FAQItem[] = [
  {
    question: "Posso mudar de plano depois de assinar?",
    answer: (
      <p className="text-text-muted">
        Sim! Você pode fazer upgrade ou downgrade a qualquer momento. A mudança é instantânea e o valor é cobrado proporcionalmente (prorata) até o fim do ciclo atual. Se fizer upgrade, o novo valor vale imediatamente. Se fizer downgrade, o novo valor passa a valer no próximo ciclo.
      </p>
    ),
  },
  {
    question: "O trial de 14 dias exige cartão de crédito?",
    answer: (
      <p className="text-text-muted">
        Não. O trial é 100% gratuito, sem necessidade de cartão de crédito. Você tem acesso completo a todos os recursos do plano escolhido por 14 dias. Se gostar, assina no final. Se não gostar, apenas cancela — sem custos, sem burocracia.
      </p>
    ),
  },
  {
    question: "O que acontece se eu passar do limite de OS do meu plano?",
    answer: (
      <div className="space-y-2 text-text-muted">
        <p>Nós avisamos quando você atinge 80% e 100% do limite. Se ultrapassar, cobramos o valor excedente de forma suave no próximo ciclo:</p>
        <ul className="list-disc list-inside space-y-1 ml-4">
          <li><strong>Essential:</strong> R$ 1,50 por OS excedente</li>
          <li><strong>Growth:</strong> R$ 1,00 por OS excedente</li>
          <li><strong>Scale:</strong> OS ilimitadas — sem custo extra</li>
        </ul>
        <p>Você nunca fica bloqueado — a oficina continua funcionando normalmente.</p>
      </div>
    ),
  },
  {
    question: "Preciso de NF-e. Em qual plano ela está inclusa?",
    answer: (
      <p className="text-text-muted">
        No plano <strong>Growth</strong> a NF-e é ilimitada e já vem inclusa no preço. No <strong>Essential</strong>, você pode adicionar como add-on por <strong>R$ 49/mês</strong>. No <strong>Scale</strong>, a NF-e é ilimitada e já incluída. Se a sua oficina emite mais de 50 NF-es por mês, o Growth já compensa.
      </p>
    ),
  },
  {
    question: "Tenho 2 filiais. Qual plano atende?",
    answer: (
      <p className="text-text-muted">
        Para múltiplas filiais com gestão centralizada (estoque compartilhado, relatórios consolidados, usuários por filial), você precisa do plano <strong>Scale</strong> que tem multi-filial nativo. Agende uma demo com nosso time de vendas para ver a configuração ideal para sua rede.
      </p>
    ),
  },
  {
    question: "Posso cancelar a qualquer momento?",
    answer: (
      <p className="text-text-muted">
        Sim. O cancelamento é imediato e feito em um clique nas configurações da conta. Você mantém o acesso até o fim do período já pago. Não há multa, fidelidade mínima nem burocracia. Se quiser voltar, seus dados ficam salvos por 12 meses.
      </p>
    ),
  },
  {
    question: "Vocês têm integração com contador/contabilidade?",
    answer: (
      <p className="text-text-muted">
        Sim. Exportamos relatórios completos (DRE, contas a pagar/receber, fluxo de caixa, estoque) em CSV/PDF prontos para o contador importar. No plano <strong>Scale</strong>, oferecemos API REST + webhooks para integração direta com o sistema contábil do seu escritório. Também geramos arquivos compatíveis com os principais ERPs contábeis do mercado.
      </p>
    ),
  },
  {
    question: "Como funciona o suporte WhatsApp no plano Growth?",
    answer: (
      <p className="text-text-muted">
        No plano Growth, você tem acesso ao nosso grupo de suporte prioritário no WhatsApp (horário comercial: seg-sex 8h-18h). Tempo médio de primeira resposta: <strong>15 minutos</strong>. Inclui ajuda com configuração, dúvidas de uso, troubleshooting e orientação de melhores práticas. No Essential, o suporte é via email/chat no app (resposta em até 4h úteis).
      </p>
    ),
  },
  {
    question: "O app mobile funciona offline?",
    answer: (
      <p className="text-text-muted">
        Sim! O app mobile nativo (disponível nos planos Growth e Scale) foi desenhado para funcionar offline-first. O mecânico pode abrir OS, preencher checklist, tirar fotos e registrar peças mesmo sem internet. Quando a conexão volta, tudo sincroniza automaticamente. No Essential, o app mobile chega no Q1 2027.
      </p>
    ),
  },
];

interface FAQProps {
  className?: string;
}

export function PricingFAQ({ className }: FAQProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section aria-labelledby="faq-heading" className={cn("mt-16", className)}>
      <h2 id="faq-heading" className="sr-only">Perguntas frequentes</h2>

      <div className="space-y-4 max-w-3xl mx-auto">
        {FAQ_ITEMS.map((item, index) => (
          <details
            key={index}
            className="group rounded-xl border border-border bg-surface/50 overflow-hidden transition-all duration-200"
            open={openIndex === index}
            onToggle={() => setOpenIndex(openIndex === index ? null : index)}
          >
            <summary className="flex items-center justify-between p-5 cursor-pointer list-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface">
              <h3 className="text-base font-semibold text-text pr-10">{item.question}</h3>
              <span className="flex-shrink-0 text-text-muted transition-transform duration-200 group-open:rotate-180">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </span>
            </summary>
            <div className="px-5 pb-5 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="prose prose-text-muted max-w-none">{item.answer}</div>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}