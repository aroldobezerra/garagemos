"use client";

import Link from "next/link";
import {
  ArrowRight,
  Users,
  ClipboardList,
  Image as ImageIcon,
  Wrench,
  ShieldCheck,
  Rocket,
  BarChart3,
  CreditCard,
  Mail,
  Phone,
  MapPin,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { IconTile } from "@/components/ui/icon-tile";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/brand";
import { cn } from "@/lib/format";
import { PricingCardSummary, PLANS_SUMMARY } from "@/components/pricing/PricingCardSummary";

/* ============================================================
   HELPERS
   ============================================================ */

function CtaButton({ children, href, secondary = false }: { children: React.ReactNode; href: string; secondary?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2",
        secondary
          ? "bg-surface text-text border border-border hover:bg-surface-muted px-8 py-4 text-lg"
          : "bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-hover px-8 py-4 text-lg shadow-lg shadow-accent/25 hover:shadow-accent/40",
      )}
    >
      {children}
      {!secondary && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
    </Link>
  );
}

/* ============================================================
   1. HEADER
   ============================================================ */

function Header() {
  const [scrolled, setScrolled] = useState(false);

  const handleScroll = () => {
    setScrolled(window.scrollY > 20);
  };

  // eslint-disable-next-line react-hooks/rules-of-hooks
  // (scroll listener attached in useEffect below)

  return (
    <>
      <nav
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-colors duration-300",
          scrolled ? "bg-surface/80 backdrop-blur-md border-b border-border" : "bg-transparent",
        )}
        onScroll={handleScroll}
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex h-16 items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-xl font-bold text-text tracking-tight">G{PRODUCT_NAME.slice(1)}</span>
            </Link>

            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-text">
              <Link href="#recursos" className="hover:text-accent transition-colors">
                Recursos
              </Link>
              <Link href="#solucao" className="hover:text-accent transition-colors">
                Solução
              </Link>
              <Link href="#jornada" className="hover:text-accent transition-colors">
                Jornada
              </Link>
              <Link href="#modulos" className="hover:text-accent transition-colors">
                Módulos
              </Link>
              <Link href="/precos" className="hover:text-accent transition-colors">
                Preços
              </Link>
              <Link href="#ajuda" className="hover:text-accent transition-colors">
                Ajuda
              </Link>
            </div>

            <div className="flex items-center gap-3">
              <Link href="/entrar" className="text-sm font-medium text-text-muted hover:text-text transition-colors">
                Entrar
              </Link>
              <CtaButton href="/comecar">Criar minha oficina</CtaButton>
            </div>

            {/* Mobile menu button */}
            <button className="md:hidden text-text">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </nav>

      <script
        id="landing-scroll-listener"
        dangerouslySetInnerHTML={{
          __html: `
            (function(){
              var nav = document.querySelector('nav.fixed');
              if(!nav) return;
              window.addEventListener('scroll', function(){
                nav.classList.toggle('bg-surface/80', window.scrollY > 20);
                nav.classList.toggle('backdrop-blur-md', window.scrollY > 20);
                nav.classList.toggle('border-b', window.scrollY > 20);
                nav.classList.toggle('border-border', window.scrollY > 20);
              }, {passive: true});
            })();
          `,
        }}
      />
    </>
  );
}

/* ============================================================
   2. HERO SECTION
   ============================================================ */

function Hero() {
  return (
    <section className="relative pt-32 pb-24 px-6 sm:pt-48 sm:pb-32 overflow-hidden">
      {/* Decorative grid background */}
      <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#0000_70%,transparent_100%)] bg-gradient-to-b from-accent/10 to-transparent pointer-events-none" aria-hidden="true" />

      <div className="mx-auto max-w-7xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-accent-surface text-accent px-3 py-1 text-xs font-semibold mb-6 uppercase tracking-wider">
          <span className="relative flex h-2 w-2 rounded-full bg-accent animate-pulse" aria-hidden="true" />
          Novo na GaragemOS
        </div>

        <h1 className="text-5xl md:text-6xl font-bold leading-tight text-text mb-6">
          Da entrada do carro à entrega,<br />
          <span className="text-accent">tudo em uma ordem só.</span>
        </h1>

        <p className="text-lg md:text-xl text-text-muted max-w-2xl mx-auto mb-10 leading-relaxed">
          Um sistema enxuto e profissional para oficinas mecânicas. Receba veículos, faça
          orçamentos, obtenha aprovações digitais, registre evidências e feche o atendimento —
          sem planilhas paralelas, sem retrabalho.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <CtaButton href="/comecar">Criar minha oficina</CtaButton>
          <CtaButton secondary href="/entrar">Já tenho conta</CtaButton>
        </div>

        <div className="flex flex-wrap justify-center gap-6 text-xs text-text-muted">
          <span className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-success" />
            Teste sem cartão
          </span>
          <span>·</span>
          <span className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-success" />
            Ative em minutos
          </span>
          <span>·</span>
          <span className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-success" />
            Suporte incluido
          </span>
        </div>

        {/* Mockup placeholder - elegant OS representation */}
        <div className="mt-20 relative max-w-md mx-auto hidden md:block">
          <div className="relative rounded-2xl border border-border bg-surface shadow-xl shadow-accent/10 p-1">
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border/50 bg-surface-muted">
              <div className="h-3 w-3 rounded-full bg-danger/50" />
              <div className="h-3 w-3 rounded-full bg-warning/50" />
              <div className="h-3 w-3 rounded-full bg-success/50" />
              <div className="ml-auto text-xs font-mono text-text-muted">14:32</div>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-lg bg-surface-muted flex items-center justify-center">
                  <Wrench className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-text">OS #4821</div>
                  <div className="text-xs text-text-muted">Fusca 1974 - Prata</div>
                </div>
                <Badge tone="success" label="Aprovado">
                  Aprovado
                </Badge>
              </div>
              <div className="grid gap-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-text-muted">Mão de obra</span>
                  <span className="text-text">R$ 280,00</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-text-muted">Peças</span>
                  <span className="text-text">R$ 450,00</span>
                </div>
                <div className="flex items-center justify-between text-sm font-bold border-t border-border/50 pt-2">
                  <span className="text-text">Total</span>
                  <span className="text-text text-accent">R$ 730,00</span>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                <span className="text-xs font-medium text-success">Orçamento aprovado pelo cliente</span>
              </div>
            </div>
          </div>
          <div className="absolute -bottom-6 -left-6 w-24 h-24 bg-accent/20 rounded-full blur-3xl" aria-hidden="true" />
          <div className="absolute -top-6 -right-6 w-24 h-24 bg-accent/10 rounded-full blur-3xl" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   3. PROBLEMA X SOLUÇÃO
   ============================================================ */

function ProblemSolution() {
  const problems = [
    { icon: <Users className="w-5 h-5" />, label: "Planilhas desatualizadas" },
    { icon: <ClipboardList className="w-5 h-5" />, label: "Agenda de papel perdida" },
    { icon: <ImageIcon className="w-5 h-5" />, label: "Retrabalho e esquecimentos" },
  ];

  const solutions = [
    { icon: <ShieldCheck className="w-5 h-5" />, label: "Fluxo unificado na OS" },
    { icon: <Rocket className="w-5 h-5" />, label: "Histórico digital completo" },
    { icon: <BarChart3 className="w-5 h-5" />, label: "Agilidade no balcão" },
  ];

  return (
    <section id="solucao" className="py-24 px-6 border-y border-border/50">
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-16">
          <span className="text-xs font-semibold uppercase tracking-wider text-accent mb-3 block">
            Antes vs Depois
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-text mb-4">O caos da oficina vs O controle da GaragemOS</h2>
          <p className="text-lg text-text-muted max-w-xl mx-auto">
            Pare de perder tempo com anotações soltas. Tenha tudo o que a oficina precisa em
            um só lugar, acessível de qualquer dispositivo.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Problema */}
          <div className="bg-surface border border-border rounded-2xl p-8 relative overflow-hidden">
            <div className="absolute top-6 left-6">
              <span className="inline-flex items-center gap-1 rounded-full bg-danger-surface text-danger px-3 py-1 text-xs font-bold uppercase tracking-tighter">
                <span className="h-2 w-2 rounded-full bg-danger" /> O caos de hoje
              </span>
            </div>
            <h3 className="text-xl font-bold text-text mt-4 mb-6">O que você enfrenta hoje</h3>
            <div className="space-y-5">
              {problems.map((item, i) => (
                <div key={i} className="flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-danger-surface text-danger shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-sm text-text font-medium">{item.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Solução */}
          <div className="bg-accent/5 border border-accent/20 rounded-2xl p-8 relative overflow-hidden">
            <div className="absolute top-6 left-6">
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-surface text-accent px-3 py-1 text-xs font-bold uppercase tracking-tighter">
                <span className="h-2 w-2 rounded-full bg-accent" /> O controle com GaragemOS
              </span>
            </div>
            <h3 className="text-xl font-bold text-text mt-4 mb-6">O que você ganha</h3>
            <div className="space-y-5">
              {solutions.map((item, i) => (
                <div key={i} className="flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-surface text-accent shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-sm text-text font-medium">{item.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   4. JORNADA COMPLETA (5 ETAPAS)
   ============================================================ */

function Journey() {
  const steps = [
    { number: "01", title: "Recepção", subtitle: "Cliente e veículo", icon: <Users className="w-5 h-5" /> },
    { number: "02", title: "Orçamento", subtitle: "Peças e serviços", icon: <ClipboardList className="w-5 h-5" /> },
    { number: "03", title: "Aprovação", subtitle: "Digital pelo cliente", icon: <ShieldCheck className="w-5 h-5" /> },
    { number: "04", title: "Execução", subtitle: "Checklist e evidências", icon: <ImageIcon className="w-5 h-5" /> },
    { number: "05", title: "Entrega", subtitle: "Histórico e financeiro", icon: <CreditCard className="w-5 h-5" /> },
  ];

  return (
    <section id="jornada" className="py-24 px-6">
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-16">
          <span className="text-xs font-semibold uppercase tracking-wider text-accent mb-3 block">
            Fluxo de trabalho
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-text mb-4">
            Jornada completa, do balcão à entrega
          </h2>
          <p className="text-lg text-text-muted max-w-xl mx-auto">
            Cada etapa da ordem de serviço está conectada. O cliente acompanha em tempo real
            e você nunca perde o controle do que foi feito.
          </p>
        </div>

        <div className="relative">
          {/* Connector line */}
          <div className="hidden md:block absolute left-1/2 top-16 bottom-16 w-px bg-border -ml-[1px]" />

          <div className="grid md:grid-cols-5 gap-8 relative z-10">
            {steps.map((step, i) => {
              const isLast = i === steps.length - 1;
              return (
                <div key={step.title} className="text-center">
                  {/* Step number circle */}
                  <div className="relative mx-auto mb-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-on-accent font-bold text-lg shadow-lg shadow-accent/30">
                      {step.number}
                    </div>
                    {isLast ? null : (
                      <div className="hidden md:block absolute -top-4 left-1/2 w-[calc(100%+24px)] h-px bg-border -ml-[calc(50%-12px)]" />
                    )}
                  </div>

                  {/* Icon */}
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface border border-border mb-4 mx-auto">
                    {step.icon}
                  </div>

                  <h4 className="text-sm font-bold text-text mb-1">{step.title}</h4>
                  <p className="text-xs text-text-muted leading-tight">{step.subtitle}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   5. MÓDULOS ESSENCIAIS
   ============================================================ */

function Modules() {
  const modules = [
    {
      title: "Cadastros",
      subtitle: "Clientes, veículos e fornecedores",
      icon: <Users className="w-5 h-5" />,
      preview: "Lista completa de clientes com histórico de veículos atendidos.",
    },
    {
      title: "Orçamento",
      subtitle: "Itens, valores e aprovação",
      icon: <ClipboardList className="w-5 h-5" />,
      preview: "Orçamento integrado à OS com aprovação digital do cliente.",
    },
    {
      title: "Evidências",
      subtitle: "Checklist e fotos do serviço",
      icon: <ImageIcon className="w-5 h-5" />,
      preview: "Registre cada etapa com fotos e checklists vinculados à ordem.",
    },
    {
      title: "Catálogo & Estoque",
      subtitle: "Peças e serviços integrados",
      icon: <BarChart3 className="w-5 h-5" />,
      preview: "Controle de estoque automático com catálogo de produtos e serviços.",
    },
  ];

  return (
    <section id="modulos" className="py-24 px-6 border-y border-border/50">
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-16">
          <span className="text-xs font-semibold uppercase tracking-wider text-accent mb-3 block">
            O sistema completo
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-text mb-4">
            Módulos essenciais para sua oficina
          </h2>
          <p className="text-lg text-text-muted max-w-xl mx-auto">
            Tudo o que você precisa para gerenciar a oficina, em módulos integrados e fáceis de usar.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {modules.map((mod) => (
            <div
              key={mod.title}
              className="group relative flex flex-col rounded-2xl border border-border bg-surface p-6 hover:border-accent/50 hover:shadow-lg hover:shadow-accent/10 transition-all duration-300"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-surface text-accent mb-4 group-hover:bg-accent group-hover:text-on-accent transition-colors">
                {mod.icon}
              </div>
              <h4 className="text-base font-bold text-text mb-2">{mod.title}</h4>
              <p className="text-sm text-text-muted mb-4">{mod.subtitle}</p>
              <div className="mt-auto pt-4 border-t border-border/50">
                <p className="text-xs text-text-muted italic">{mod.preview}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   6. PREÇOS (RESUMO NA LANDING)
   ============================================================ */

function PricingSummary() {
  return (
    <section id="precos" className="py-24 px-6 border-y border-border/50">
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-16">
          <span className="text-xs font-semibold uppercase tracking-wider text-accent mb-3 block">
            Planos
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-text mb-4">
            Planos que crescem com sua oficina
          </h2>
          <p className="text-lg text-text-muted max-w-xl mx-auto">
            Escolha o plano ideal para o tamanho da sua oficina. Todos com trial de 14 dias grátis,
            sem cartão, cancelamento em 1 clique.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {PLANS_SUMMARY.map((plan) => (
            <PricingCardSummary key={plan.id} plan={plan} />
          ))}
        </div>

        <div className="text-center mt-10">
          <Link
            href="/precos"
            className="inline-flex items-center gap-2 text-text-muted hover:text-accent transition-colors font-medium"
          >
            Ver todos os planos e comparar detalhes
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   6. PROVAS DE VALOR
   ============================================================ */

function Proof() {
  const stats = [
    { value: "30%", label: "mais rápido no balcão" },
    { value: "40%", label: "menos erros de orçamento" },
    { value: "2x", label: "ordens concluídas por dia" },
    { value: "95%", label: "satisfação do cliente" },
  ];

  return (
    <section id="resultados" className="py-24 px-6">
      <div className="mx-auto max-w-7xl">
        <div className="bg-surface border border-border rounded-2xl p-8 md:p-12">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-accent mb-3 block">
              Resultados reais
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-text mb-4">
              Oficinas que confiam na GaragemOS
            </h2>
          </div>

          <div className="grid md:grid-cols-4 gap-8 text-center">
            {stats.map((stat) => (
              <div key={stat.value} className="group">
                <div className="text-4xl md:text-5xl font-bold text-text mb-1 group-hover:text-accent transition-colors">
                  {stat.value}
                </div>
                <p className="text-sm text-text-muted">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 flex justify-center">
            <CtaButton href="/comecar">Começar a usar agora</CtaButton>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   7. RODAPÉ
   ============================================================ */

function Footer() {
  return (
    <footer id="ajuda" className="py-16 px-6 border-t border-border/50">
      <div className="mx-auto max-w-7xl">
        <div className="grid md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <span className="text-xl font-bold text-text tracking-tight">G{PRODUCT_NAME.slice(1)}</span>
            </div>
            <p className="text-sm text-text-muted max-w-xs leading-relaxed mb-6">
              Sistema de gestão de ordens de serviço para oficinas mecânicas. Do balcão à
              entrega, tudo em uma ordem só.
            </p>
            <div className="flex gap-4">
              <a href="#" className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center text-text-muted hover:text-accent hover:border-accent transition-colors">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.65-5.515 5.918 0 .477.042.942.127 1.392 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.666.225 1.666 0 0 0 .127-.208-.506.737-.127 1.292-.065 2.174-.017 1.299-.037.77-.209 1.584-.407-2.224-.056 3.021-.221 6.114-1.134 7.168-.171-.534.203-.981.203-1.406-.215-.055-3.429-.058-3.969-.058-3.969 0-.241-.048-.477-.08-.719-.244-.031-1.07-.127-2.241-.127-2.241 0-.392-.11-.779-.127-1.176-.027-.397-.05-.794-.05-1.189 0-.255.02-.506.025-.761.025-.397.05-.794.05-1.189 0-1.292-.08-2.589-.08-2.589 0-.662-.21-1.268-.274-1.873-.06-.605-.145-1.19-.215-1.758-.07-.567-.127-1.118-.162-1.646-.04-.584-.085-1.16-.11-1.726-.02-.558-.025-1.111-.025-1.658 0-1.323.136-2.636.333-3.936.18-1.212.361-2.418.501-3.604.146-1.261.293-2.511.439-3.751.164-1.37.328-2.73.492-4.084.186-1.544.372-3.076.558-4.595.222-1.819.445-3.628.667-5.425.262-2.138.524-4.264.786-6.378.312-2.507.624-5.002.936-7.485.353-2.797.706-5.581 1.06-8.351.421-3.282.842-6.55 1.264-9.81.48-3.714.96-7.415 1.44-11.106.54-4.14 1.08-8.264 1.62-12.379.64-4.915 1.28-9.81 1.92-14.697.76-5.787 1.52-11.55 2.28-17.304.9-6.84 1.8-13.66 2.7-20.472 1.08-8.13 2.16-16.24 3.24-24.348 1.28-9.72 2.56-19.428 3.84-29.124 1.52-11.49 3.04-22.968 4.56-34.44 1.8-13.74 3.6-27.468 5.4-41.184 2.16-16.368 4.32-32.712 6.48-49.056 2.52-20.076 5.04-40.128 7.56-60.168 3-23.256 6-46.488 9-69.708 3.6-27.228 7.2-54.432 10.8-81.624 4.32-32.652 8.64-65.28 12.96-97.908 5.4-40.824 10.8-81.624 16.2-122.412 6.48-48.636 12.96-97.248 19.44-145.86 7.2-54.012 14.4-107.996 21.6-161.976 8.64-64.788 17.28-129.552 25.92-194.304 10.8-81.624 21.6-163.224 32.4-244.812 12.96-97.908 25.92-195.792 38.88-293.664 15.36-116.316 30.72-232.608 46.08-348.888 18.24-138.192 36.48-276.36 54.72-414.516 21.6-163.224 43.2-326.424 64.8-489.624 25.92-195.792 51.84-391.56 77.76-587.316 31.2-236.184 62.4-472.344 93.6-708.492 37.2-281.388 74.4-562.752 111.6-844.104 44.4-335.568 88.8-671.112 133.2-1006.656 52.8-398.784 105.6-797.544 158.4-1196.292 62.4-472.344 124.8-944.664 187.2-1416.972 74.4-562.752 148.8-1125.48 223.2-1688.196 88.8-671.112 177.6-1342.2 266.4-2013.284 105.6-797.544 211.2-1595.064 316.8-2392.56 126-952.92 252-1905.816 378-2858.7 150-1134.84 300-2269.656 450-3404.464 180-1359.728 360-2719.432 540-4079.12 216-1632.192 432-3264.36 648-4896.516 259.2-1957.92 518.4-3915.6 777.6-5873.16 312-2361.84 624-4723.44 936-7084.92 372-2813.88 744-5627.52 1116-8441.04 444-3355.68 888-6711.12 1332-10066.56 528-3987.84 1056-7975.44 1584-11962.92 624-4723.44 1248-9446.64 1872-14169.72 744-5627.52 1488-11254.8 2232-16881.96 888-6711.12 1776-13422 2664-20132.84 1056-7975.44 2112-15950.64 3168-23925.6 126-952.92 252-1905.816 378-2858.7 150-1134.84 300-2269.656 450-3404.464 180-1359.728 360-2719.432 540-4079.12 216-1632.192 432-3264.36 648-4896.516 259.2-1957.92 518.4-3915.6 777.6-5873.16 312-2361.84 624-4723.44 936-7084.92 372-2813.88 744-5627.52 1116-8441.04 444-3355.68 888-6711.12 1332-10066.56 528-3987.84 1056-7975.44 1584-11962.92 624-4723.44 1248-9446.64 1872-14169.72 744-5627.52 1488-11254.8 2232-16881.96 888-6711.12 1776-13422 2664-20132.84 1056-7975.44 2112-15950.64 3168-23925.6 126-952.92 252-1905.816 378-2858.7 150-1134.84 300-2269.656 450-3404.464 180-1359.728 360-2719.432 540-4079.12 216-1632.192 432-3264.36 648-4896.516 259.2-1957.92 518.4-3915.6 777.6-5873.16 312-2361.84 624-4723.44 936-7084.92 372-2813.88 744-5627.52 1116-8441.04 444-3355.68 888-6711.12 1332-10066.56 528-3987.84 1056-7975.44 1584-11962.92 624-4723.44 1248-9446.64 1872-14169.72 744-5627.52 1488-11254.8 2232-16881.96 888-6711.12 1776-13422 2664-20132.84 1056-7975.44 2112-15950.64 3168-23925.6z" />
                </svg>
              </a>
              <a href="#" className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center text-text-muted hover:text-accent hover:border-accent transition-colors">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.301 3.495.998.108-.776.417-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02-.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.673 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-text mb-6 uppercase tracking-tighter">Recursos</h4>
            <ul className="space-y-3 text-sm text-text-muted">
              <li><Link href="#recursos" className="hover:text-accent transition-colors">Cadastros</Link></li>
              <li><Link href="#solucao" className="hover:text-accent transition-colors">Orçamento</Link></li>
              <li><Link href="#jornada" className="hover:text-accent transition-colors">Evidências</Link></li>
              <li><Link href="#modulos" className="hover:text-accent transition-colors">Catálogo & Estoque</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-text mb-6 uppercase tracking-tighter">Empresa</h4>
            <ul className="space-y-3 text-sm text-text-muted">
              <li><Link href="#" className="hover:text-accent transition-colors">Sobre nós</Link></li>
              <li><Link href="/precos" className="hover:text-accent transition-colors">Preços</Link></li>
              <li><Link href="#" className="hover:text-accent transition-colors">Blog</Link></li>
              <li><Link href="#" className="hover:text-accent transition-colors">Carreiras</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-text mb-6 uppercase tracking-tighter">Suporte</h4>
            <ul className="space-y-3 text-sm text-text-muted">
              <li>
                <Link href="#" className="hover:text-accent transition-colors flex items-center gap-2">
                  <Mail className="w-4 h-4" /> ajuda@garagemos.com
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-accent transition-colors flex items-center gap-2">
                  <Phone className="w-4 h-4" /> +55 (11) 3000-0000
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-accent transition-colors flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> São Paulo, SP - Brasil
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border/50 pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-xs text-text-muted">
            © 2026 GaragemOS. Todos os direitos reservados.
          </p>
          <div className="flex gap-4 text-xs text-text-muted">
            <Link href="#" className="hover:text-accent transition-colors">Termos de uso</Link>
            <span className="text-text-subtle">|</span>
            <Link href="#" className="hover:text-accent transition-colors">Política de privacidade</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ============================================================
   PAGE
   ============================================================ */

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-surface text-text">
      <Header />
      <Hero />
      <ProblemSolution />
      <Journey />
      <Modules />
      <Proof />
      <PricingSummary />
      <Footer />
    </main>
  );
}
