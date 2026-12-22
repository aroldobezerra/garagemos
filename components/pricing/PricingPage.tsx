"use client";

import Link from "next/link";
import { ChevronRight, Sparkles, Zap, ShieldCheck, Users, BarChart3, CreditCard, Smartphone, Globe, Lock, RotateCcw, ArrowRight } from "lucide-react";
import { PricingPeriodProvider, PricingToggle } from "./PricingToggle";
import { PricingCards } from "./PricingCard";
import { PricingComparisonTable } from "./PricingComparisonTable";
import { PricingFAQ } from "./PricingFAQ";
import { PricingFooter } from "./PricingFooter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PRODUCT_NAME } from "@/lib/brand";
import { cn } from "@/lib/format";

const NAV_LINKS = [
  { href: "/#recursos", label: "Recursos" },
  { href: "/#solucao", label: "Solução" },
  { href: "/#jornada", label: "Jornada" },
  { href: "/#modulos", label: "Módulos" },
  { href: "#precos", label: "Preços" },
  { href: "/ajuda", label: "Ajuda" },
];

function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface/80 backdrop-blur-md border-b border-border transition-colors duration-300">
      <nav className="mx-auto max-w-7xl px-6">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-text tracking-tight">G{PRODUCT_NAME.slice(1)}</span>
          </Link>

          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-text-muted">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="hover:text-accent transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Link href="/entrar" className="text-sm font-medium text-text-muted hover:text-text transition-colors whitespace-nowrap hidden sm:block">
              Entrar
            </Link>
            <Link href="/comecar" className="hidden sm:inline-flex">
              <Button size="lg" className="px-6 py-3 text-base">
                Criar minha oficina
                <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative pt-32 pb-20 px-6 sm:pt-40 sm:pb-28 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-accent/5 via-transparent to-transparent pointer-events-none" aria-hidden="true" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-accent/10 rounded-full blur-[120px] pointer-events-none" aria-hidden="true" />

      <div className="mx-auto max-w-7xl text-center relative z-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-accent/10 text-accent px-3 py-1 text-xs font-semibold mb-6 uppercase tracking-wider">
          <Sparkles className="w-3 h-3" aria-hidden="true" />
          Novo Pricing — Mais valor, mais simples
        </div>

        <h1 className="text-5xl md:text-6xl font-bold leading-tight text-text mb-6">
          Preços transparentes para <br />
          <span className="text-accent">sua oficina crescer</span>
        </h1>

        <p className="text-lg md:text-xl text-text-muted max-w-2xl mx-auto mb-10 leading-relaxed">
          Escolha o plano ideal para o tamanho da sua oficina. Todos com trial de 14 dias grátis,
          sem cartão, cancelamento em 1 clique.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
          <Link href="/comecar?plan=growth" className="w-full sm:w-auto">
            <button className="w-full inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent focus:ring-offset-surface bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-hover px-8 py-4 text-lg shadow-lg shadow-accent/25 hover:shadow-accent/40">
              Começar Growth 14 dias grátis
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </Link>
          <Link href="/comecar?plan=essential" className="w-full sm:w-auto">
            <button className="w-full inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent focus:ring-offset-surface bg-surface text-text hover:bg-surface-muted px-8 py-4 text-lg border border-border">
              Começar Essential 14 dias grátis
            </button>
          </Link>
        </div>

        <div className="flex flex-wrap justify-center gap-6 text-xs text-text-muted">
          <span className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-success" /> Teste sem cartão</span>
          <span>·</span>
          <span className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-success" /> Ative em minutos</span>
          <span>·</span>
          <span className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-success" /> Cancelamento 1 clique</span>
        </div>
      </div>
    </section>
  );
}

function PricingSection() {
  return (
    <section id="precos" className="py-20 px-6" aria-labelledby="pricing-heading">
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-12">
          <h2 id="pricing-heading" className="sr-only">Planos e Preços</h2>
          <span className="text-xs font-semibold uppercase tracking-wider text-accent mb-3 block">Escolha seu plano</span>
          <h2 className="text-3xl md:text-4xl font-bold text-text mb-4">
            Planos que crescem com sua oficina
          </h2>
          <p className="text-lg text-text-muted max-w-xl mx-auto">
            Todos os planos incluem trial de 14 dias grátis, sem cartão, suporte incluso e cancelamento em 1 clique.
          </p>
        </div>

        <PricingPeriodProvider>
          <div className="flex justify-center mb-10">
            <PricingToggle />
          </div>

          <PricingCards />
        </PricingPeriodProvider>
      </div>
    </section>
  );
}

function ComparisonSection() {
  return (
    <section className="py-20 px-6 border-y border-border/50" aria-labelledby="comparison-heading">
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-12">
          <h2 id="comparison-heading" className="sr-only">Comparação detalhada</h2>
          <span className="text-xs font-semibold uppercase tracking-wider text-accent mb-3 block">Comparação completa</span>
          <h2 className="text-3xl md:text-4xl font-bold text-text mb-4">
            Compare todos os recursos lado a lado
          </h2>
          <p className="text-lg text-text-muted max-w-xl mx-auto">
            Veja exatamente o que cada plano oferece. O Growth é o plano mais completo para a maioria das oficinas.
          </p>
        </div>

        <PricingComparisonTable />
      </div>
    </section>
  );
}

function FAQSection() {
  return (
    <section className="py-20 px-6" aria-labelledby="faq-heading">
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-12">
          <h2 id="faq-heading" className="sr-only">Perguntas frequentes</h2>
          <span className="text-xs font-semibold uppercase tracking-wider text-accent mb-3 block">Dúvidas frequentes</span>
          <h2 className="text-3xl md:text-4xl font-bold text-text mb-4">
            Ainda com dúvidas?
          </h2>
          <p className="text-lg text-text-muted max-w-xl mx-auto">
            Selecione uma pergunta abaixo. Se não encontrar sua resposta, <a href="https://wa.me/5585920144923?text=Ol%C3%A1!%20Preciso%20de%20ajuda%20com%20os%20planos%20do%20GaragemOS." target="_blank" rel="noopener noreferrer" className="text-accent hover:underline font-medium">fale com a gente</a>.
          </p>
        </div>

        <PricingFAQ />
      </div>
    </section>
  );
}

function FoundersSection() {
  return (
    <section className="py-20 px-6 border-t border-border/50" aria-labelledby="founders-heading">
      <div className="mx-auto max-w-7xl">
        <div className="bg-surface border border-[#ffffff]/10 rounded-2xl p-8 md:p-12">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-accent mb-3 block">
              Lançamento
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-text mb-4" id="founders-heading">
              Oficinas fundadoras — seja uma das primeiras
            </h2>
            <p className="text-lg text-text-muted max-w-xl mx-auto">
              Estamos abrindo as primeiras vagas para oficinas que querem ajudar a moldar o futuro do GaragemOS.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="flex items-start gap-4">
              <span className="text-[#f59e0b]">✓</span>
              <div>
                <p className="font-semibold text-text">Trial de 14 dias grátis</p>
                <p className="text-sm text-text-muted">Sem cartão de crédito, sem compromisso</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <span className="text-[#f59e0b]">✓</span>
              <div>
                <p className="font-semibold text-text">Cancelamento em 1 clique</p>
                <p className="text-sm text-text-muted">Sem fidelidade, sem multa, sem burocracia</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <span className="text-[#f59e0b]">✓</span>
              <div>
                <p className="font-semibold text-text">Implantação acompanhada</p>
                <p className="text-sm text-text-muted">Nosso time ajuda você a configurar sua oficina do zero</p>
              </div>
            </div>
          </div>

          <div className="mt-16 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/comecar?plan=growth">
              <button className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent focus:ring-offset-surface bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-hover px-8 py-4 text-lg shadow-lg shadow-accent/25 hover:shadow-accent/40">
                Começar Growth 14 dias grátis
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </Link>
            <Link href="/comecar?plan=essential">
              <button className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent focus:ring-offset-surface bg-surface text-text hover:bg-surface-muted px-8 py-4 text-lg border border-border">
                Começar Essential 14 dias grátis
              </button>
            </Link>
          </div>

          <p className="mt-8 text-sm text-text-muted text-center">
            14 dias grátis • Sem cartão • Cancelamento 1 clique • Implantação acompanhada
          </p>
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="py-20 px-6" aria-labelledby="cta-heading">
      <div className="mx-auto max-w-3xl text-center">
        <h2 id="cta-heading" className="sr-only">Comece agora</h2>
        <h2 className="text-3xl md:text-4xl font-bold text-text mb-4">
          Pronto para colocar sua oficina no lucro?
        </h2>
        <p className="text-lg text-text-muted mb-8 max-w-xl mx-auto">
          Comece seu trial de 14 dias grátis hoje. Sem cartão, sem compromisso, cancele quando quiser.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/comecar?plan=growth">
            <button className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent focus:ring-offset-surface bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-hover px-8 py-4 text-lg shadow-lg shadow-accent/25 hover:shadow-accent/40">
              Começar Growth 14 dias grátis
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </Link>
          <Link href="/comecar?plan=essential">
            <button className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent focus:ring-offset-surface bg-surface text-text hover:bg-surface-muted px-8 py-4 text-lg border border-border">
              Começar Essential 14 dias grátis
            </button>
          </Link>
        </div>

        <p className="mt-6 text-sm text-text-muted">
          14 dias grátis • Sem cartão • Cancelamento 1 clique • LGPD compliant
        </p>
      </div>
    </section>
  );
}



export default function PricingPage() {
  return (
    <main className="min-h-screen bg-surface text-text antialiased">
      <Header />
      <Hero />
      <PricingSection />
      <ComparisonSection />
      <FAQSection />
      <FoundersSection />
      <CTASection />
      <PricingFooter />
    </main>
  );
}