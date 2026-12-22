"use client";

import Link from "next/link";
import { useState } from "react";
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
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { IconTile } from "@/components/ui/icon-tile";
import { PRODUCT_NAME } from "@/lib/brand";
import { cn } from "@/lib/format";

/* ============================================================
   CORES FIXAS — TEMA ESCURO PREMIUM (valores literais Tailwind)
   ============================================================ */
const BG_DARK = "bg-[#020617]";
const SURFACE_DARK = "bg-[#0b1120]";
const SURFACE_DARK_2 = "bg-[#0f172a]";
const BORDER_DARK = "border-[#1e293b]";
const TEXT_MAIN = "text-[#f8fafc]";
const TEXT_MUTED = "text-slate-300";
const GOLD = "text-amber-500";
const BG_GOLD = "bg-amber-500";
const BG_GOLD_HOVER = "hover:bg-[#eab308]";
const DARK_TEXT_ON_GOLD = "text-[#020617]";
const BG_GOLD_10 = "bg-amber-500/10";
const BG_GOLD_20 = "bg-amber-500/20";
const BORDER_GOLD_20 = "border-[#f59e0b]/20";
const BORDER_WHITE_5 = "border-[#ffffff]/5";
const BORDER_WHITE_10 = "border-[#ffffff]/10";
const SHADOW_GOLD_25 = "shadow-[0_0_20px_color-mix(in_srgb,_#f59e0b_25%_,transparent)]";

/* ============================================================
   HELPERS
   ============================================================ */

function CtaButton({ children, href, secondary = false, className }: { children: React.ReactNode; href: string; secondary?: boolean; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2",
        secondary
          ? `${BORDER_WHITE_5} text-white hover:bg-[#ffffff]/5 px-8 py-4 text-lg backdrop-blur-sm`
          : `${BG_GOLD} ${DARK_TEXT_ON_GOLD} ${BG_GOLD_HOVER} px-8 py-4 text-lg shadow-lg ${SHADOW_GOLD_25} hover:shadow-[0_0_25px_color-mix(in_srgb,_#f59e0b_40%_,transparent)]`,
        className,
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
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const closeMenu = () => setIsMenuOpen(false);

  const navLinks = [
    { href: "#recursos", label: "Recursos" },
    { href: "#solucao", label: "Solução" },
    { href: "#jornada", label: "Jornada" },
    { href: "#modulos", label: "Módulos" },
    { href: "#precos", label: "Preços" },
    { href: "/ajuda", label: "Ajuda" },
  ];

  return (
    <>
      <nav
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-colors duration-300",
          "bg-black/40 backdrop-blur-md border-b border-[#ffffff]/5",
        )}
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex h-16 items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-xl font-bold text-white tracking-tight">G{PRODUCT_NAME.slice(1)}</span>
            </Link>

            {/* Desktop navigation */}
            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-[#94a3b8]">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="hover:text-amber-500 transition-colors"
                  onClick={closeMenu}
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Desktop buttons */}
            <div className="hidden sm:flex items-center gap-3 sm:gap-4">
              <Link
                href="/entrar"
                className="text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap"
              >
                Entrar
              </Link>
              <CtaButton
                href="/comecar"
                className="px-4 py-2.5 text-sm sm:px-6 sm:py-4 sm:text-base"
              >
                Criar minha oficina
              </CtaButton>
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 text-white"
              onClick={() => setIsMenuOpen((prev: boolean) => !prev)}
              aria-label={isMenuOpen ? "Fechar menu" : "Abrir menu"}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? (
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile drawer */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-sm flex flex-col"
          onClick={closeMenu}
          aria-hidden="true"
        >
          <div className="absolute top-4 right-4 z-10">
            <button
              onClick={closeMenu}
              className="p-2 text-white hover:text-amber-500 transition-colors"
              aria-label="Fechar menu"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="flex-1 pt-24 px-6 space-y-8 overflow-y-auto">
            <div className="text-center">
              <Link
                href="/"
                className="flex items-center justify-center gap-2 mb-6"
                onClick={closeMenu}
              >
                <span className="text-xl font-bold text-white tracking-tight">
                  G{PRODUCT_NAME.slice(1)}
                </span>
              </Link>
            </div>

            <nav className="space-y-4">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={closeMenu}
                  className="block px-4 py-3 text-lg font-medium text-white hover:text-amber-500 transition-colors rounded-lg hover:bg-white/5"
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="pt-8 flex flex-col items-center gap-4 border-t border-white/10">
              <Link
                href="/entrar"
                className="text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap"
                onClick={closeMenu}
              >
                Entrar
              </Link>
              <CtaButton
                href="/comecar"
                className="px-6 py-3 text-base"
              >
                Criar minha oficina
              </CtaButton>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ============================================================
   2. HERO SECTION
   ============================================================ */

function Hero() {
  return (
    <section id="recursos" className={`relative pt-32 pb-24 px-6 sm:pt-48 sm:pb-32 overflow-hidden ${BG_DARK}`}>
      {/* Decorative ambient glow */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#f59e0b]/5 to-transparent pointer-events-none" aria-hidden="true" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none" aria-hidden="true" />
      <div className="absolute bottom-0 right-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-[#0f172a]/80 rounded-full blur-[120px] pointer-events-none" aria-hidden="true" />

      <div className="mx-auto max-w-7xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 text-amber-500 px-3 py-1 text-xs font-semibold mb-6 uppercase tracking-wider">
          <span className="relative flex h-2 w-2 rounded-full bg-amber-500 animate-pulse" aria-hidden="true" />
          Novo na GaragemOS
        </div>

        <h1 className="text-5xl md:text-6xl font-bold leading-tight text-white mb-6">
          Da entrada do carro à entrega,<br />
          <span className="text-amber-500">tudo em uma ordem só.</span>
        </h1>

        <p className="text-lg md:text-xl text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed">
          Um sistema enxuto e profissional para oficinas mecânicas. Receba veículos, faça
          orçamentos, obtenha aprovações digitais, registre evidências e feche o atendimento —
          sem planilhas paralelas, sem retrabalho.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <CtaButton href="/comecar">Criar minha oficina</CtaButton>
          <CtaButton secondary href="/entrar">Já tenho conta</CtaButton>
        </div>

        <div className="flex flex-wrap justify-center gap-6 text-xs text-slate-300">
          <span className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-amber-500" />
            Teste sem cartão
          </span>
          <span>-</span>
          <span className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-amber-500" />
            Ative em minutos
          </span>
          <span>-</span>
          <span className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-amber-500" />
            Suporte incluido
          </span>
        </div>

        {/* Mockup da OS na Hero */}
        <div className="mt-20 relative max-w-md mx-auto">
          <div className={`relative rounded-2xl border border-[#ffffff]/10 ${SURFACE_DARK} shadow-2xl shadow-black/60 p-1`}>
            {/* Header do mockup */}
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#ffffff]/10 bg-[#0f172a]">
              <div className="h-2.5 w-2.5 rounded-full bg-red-500/60" />
              <div className="h-2.5 w-2.5 rounded-full bg-yellow-500/60" />
              <div className="h-2.5 w-2.5 rounded-full bg-green-500/60" />
              <div className="ml-auto text-xs font-mono text-[#94a3b8]">14:32</div>
            </div>

            <div className="p-5">
              <div className="flex items-center gap-3 mb-5">
                <div className="h-10 w-10 rounded-xl bg-[#0f172a] flex items-center justify-center border border-[#ffffff]/10">
                  <Wrench className="h-5 w-5 text-amber-500" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">OS #4821</div>
                  <div className="text-xs text-slate-300">Fusca 1974 - Prata</div>
                </div>
                <Badge tone="success" label="Aprovado">
                  Aprovado
                </Badge>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-300">Mão de obra</span>
                  <span className="text-white font-medium">R$ 280,00</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-300">Peças</span>
                  <span className="text-white font-medium">R$ 450,00</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#ffffff]/10">
                  <span className="text-sm font-semibold text-white">Total</span>
                  <span className="text-sm font-bold text-amber-500">R$ 730,00</span>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500" aria-hidden="true" />
                <span className="text-xs font-medium text-amber-500">Orçamento aprovado pelo cliente</span>
              </div>
            </div>
          </div>
          <div className="absolute -bottom-4 -left-4 w-20 h-20 bg-amber-500/10 rounded-full blur-[64px]" aria-hidden="true" />
          <div className="absolute -top-4 -right-4 w-20 h-20 bg-[#0f172a]/40 rounded-full blur-[64px]" aria-hidden="true" />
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
    <section id="solucao" className={`py-24 px-6 border-y border-[#ffffff]/5 ${BG_DARK}`}>
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-16">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-500 mb-3 block">
            Antes vs Depois
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            O caos da oficina vs O controle da GaragemOS
          </h2>
          <p className="text-lg text-slate-300 max-w-xl mx-auto">
            Pare de perder tempo com anotações soltas. Tenha tudo o que a oficina precisa em
            um só lugar, acessível de qualquer dispositivo.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {/* Problema */}
          <div className={`${SURFACE_DARK} border border-[#ffffff]/10 rounded-2xl p-8 relative overflow-hidden`}>
            <div className="absolute top-6 left-6">
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 text-red-500 px-3 py-1 text-xs font-bold uppercase tracking-tighter">
                <span className="h-2 w-2 rounded-full bg-red-500" /> O caos de hoje
              </span>
            </div>
            <h3 className="text-xl font-bold text-white mt-4 mb-6">O que você enfrenta hoje</h3>
            <div className="space-y-5">
              {problems.map((item, i) => (
                <div key={i} className="flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-500 shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-sm text-white font-medium">{item.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Solução */}
          <div className={`${SURFACE_DARK} border border-[#f59e0b]/20 rounded-2xl p-8 relative overflow-hidden`}>
            <div className="absolute top-6 left-6">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 text-amber-500 px-3 py-1 text-xs font-bold uppercase tracking-tighter">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> O controle com GaragemOS
              </span>
            </div>
            <h3 className="text-xl font-bold text-white mt-4 mb-6">O que você ganha</h3>
            <div className="space-y-5">
              {solutions.map((item, i) => (
                <div key={i} className="flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-sm text-white font-medium">{item.label}</p>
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
    <section id="jornada" className={`py-24 px-6 ${BG_DARK}`}>
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-16">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-500 mb-3 block">
            Fluxo de trabalho
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Jornada completa, do balcão à entrega
          </h2>
          <p className="text-lg text-slate-300 max-w-xl mx-auto">
            Cada etapa da ordem de serviço está conectada. O cliente acompanha em tempo real
            e você nunca perde o controle do que foi feito.
          </p>
        </div>

        <div className="relative max-w-5xl mx-auto">
          {/* Connector line (desktop only) */}
          <div className="hidden md:block absolute left-1/2 top-8 bottom-8 w-[1px] bg-[#ffffff]/10 -ml-[0.5px]" />

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6 relative z-10">
            {steps.map((step, i) => {
              const isLast = i === steps.length - 1;
              return (
                <div key={step.title} className="text-center">
                  {/* Step number circle */}
                  <div className="relative mx-auto mb-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-[#020617] font-bold text-lg shadow-lg ${SHADOW_GOLD_25}">
                      {step.number}
                    </div>
                    {isLast ? null : (
                      <div className="hidden md:block absolute -top-3 left-1/2 w-[calc(100%+24px)] h-[1px] bg-[#ffffff]/10 -ml-[calc(50%-12px)]" />
                    )}
                  </div>

                  {/* Icon */}
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-[#0f172a] border border-[#ffffff]/10 mb-4 mx-auto`}>
                    {step.icon}
                  </div>

                  <h4 className="text-sm font-bold text-white mb-1">{step.title}</h4>
                  <p className={`text-xs text-slate-300 leading-tight`}>{step.subtitle}</p>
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
    <section id="modulos" className={`py-24 px-6 border-y border-[#ffffff]/5 ${BG_DARK}`}>
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-16">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-500 mb-3 block">
            O sistema completo
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Módulos essenciais para sua oficina
          </h2>
          <p className="text-lg text-slate-300 max-w-xl mx-auto">
            Tudo o que você precisa para gerenciar a oficina, em módulos integrados e fáceis de usar.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {modules.map((mod) => (
            <div
              key={mod.title}
              className={`group relative flex flex-col rounded-2xl border border-[#ffffff]/10 bg-[#0f172a] p-6 hover:border-[#f59e0b]/50 hover:bg-[#0b1120]/80 hover:shadow-lg hover:shadow-black/30 transition-all duration-300`}
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${BG_GOLD_10} text-amber-500 mb-4 group-hover:${BG_GOLD} group-hover:${DARK_TEXT_ON_GOLD} transition-colors`}>
                {mod.icon}
              </div>
              <h4 className="text-base font-bold text-white mb-2">{mod.title}</h4>
              <p className={`text-sm text-slate-300 mb-4`}>{mod.subtitle}</p>
              <div className="mt-auto pt-4 border-t border-[#ffffff]/10">
                <p className={`text-xs text-slate-300 italic`}>{mod.preview}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   6. PROVAS DE VALOR (IMPACTO NA OPERAÇÃO)
   ============================================================ */

function Proof() {
  const stats = [
    { value: "30%", label: "mais rápido no balcão" },
    { value: "40%", label: "menos erros de orçamento" },
    { value: "2x", label: "ordens concluídas por dia" },
    { value: "95%", label: "satisfação do cliente" },
  ];

  return (
    <section id="resultados" className={`py-24 px-6 ${BG_DARK}`}>
      <div className="mx-auto max-w-7xl">
        <div className={`${SURFACE_DARK} border border-[#ffffff]/10 rounded-2xl p-8 md:p-12`}>
          <div className="text-center mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-500 mb-3 block">
              Impacto na operação
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Resultados que sua oficina sente no dia a dia
            </h2>
          </div>

          <div className="grid md:grid-cols-4 gap-8 text-center">
            {stats.map((stat) => (
              <div key={stat.value} className="group">
                <div className={`text-4xl md:text-5xl font-bold text-amber-500 mb-1 group-hover:text-amber-500 transition-colors`}>
                  {stat.value}
                </div>
                <p className={`text-sm text-slate-300`}>{stat.label}</p>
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
    <footer id="ajuda" className={`py-16 px-6 border-t border-[#ffffff]/5 ${BG_DARK}`}>
      <div className="mx-auto max-w-7xl">
        <div className="grid md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <span className="text-xl font-bold text-white tracking-tight">G{PRODUCT_NAME.slice(1)}</span>
            </div>
            <p className={`text-sm text-slate-300 max-w-xs leading-relaxed mb-6`}>
              Sistema de gestão de ordens de serviço para oficinas mecânicas. Do balcão à entrega,
              tudo em uma ordem só.
            </p>
            <div className="flex gap-4">
              <a
                href="#"
                className={`w-8 h-8 rounded-lg bg-[#0f172a] border border-[#ffffff]/10 text-slate-300 hover:text-amber-500 hover:border-[#f59e0b] transition-colors`}
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 9.24H16.17l-5.214-6.373L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="#"
                className={`w-8 h-8 rounded-lg bg-[#0f172a] border border-[#ffffff]/10 text-slate-300 hover:text-amber-500 hover:border-[#f59e0b] transition-colors`}
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.301 3.495.998.108-.776.417-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02-.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.673 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white mb-6 uppercase tracking-tighter">Recursos</h4>
            <ul className="space-y-3 text-sm text-slate-300">
              <li>
                <Link href="#recursos" className="hover:text-amber-500 transition-colors">
                  Cadastros
                </Link>
              </li>
              <li>
                <Link href="#solucao" className="hover:text-amber-500 transition-colors">
                  Orçamento
                </Link>
              </li>
              <li>
                <Link href="#jornada" className="hover:text-amber-500 transition-colors">
                  Evidências
                </Link>
              </li>
              <li>
                <Link href="#modulos" className="hover:text-amber-500 transition-colors">
                  Catálogo & Estoque
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white mb-6 uppercase tracking-tighter">Empresa</h4>
            <ul className="space-y-3 text-sm text-slate-300">
              <li>
                <a href="#" className="hover:text-amber-500 transition-colors">
                  Sobre nós
                </a>
              </li>
              <li>
                <a href="#precos" className="hover:text-amber-500 transition-colors">
                  Preços
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-amber-500 transition-colors">
                  Blog
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-amber-500 transition-colors">
                  Carreiras
                </a>
              </li>
            </ul>
          </div>

          <div className="hidden md:block">
            <h4 className="text-sm font-bold text-white mb-6 uppercase tracking-tighter">Suporte</h4>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-2">
                <Mail className={`w-4 h-4 text-slate-300`} />
                <a href="mailto:aroldo.brodrigues@gmail.com" className="hover:text-amber-500 transition-colors">aroldo.brodrigues@gmail.com</a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className={`w-4 h-4 text-slate-300`} />
                <a href="tel:+5585920144923" className="hover:text-amber-500 transition-colors">+55 (85) 92014-4923</a>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className={`w-4 h-4 text-slate-300`} />
                <span className={TEXT_MUTED}>Caucaia, CE - Brasil</span>
              </li>
            </ul>
          </div>
        </div>

        <div className={`border-t border-[#ffffff]/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-6`}>
          <p className={`text-xs text-slate-300`}>
            © 2026 GaragemOS. Todos os direitos reservados.
          </p>
          <div className="flex flex-wrap gap-4 text-xs text-slate-300">
            <Link href="/termos" className="hover:text-amber-500 transition-colors">Termos de uso</Link>
            <span className="text-[#64748b]">|</span>
            <Link href="/privacidade" className="hover:text-amber-500 transition-colors">Política de privacidade</Link>
            <span className="text-[#64748b]">|</span>
            <Link href="/privacidade#lgpd" className="hover:text-amber-500 transition-colors">LGPD</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ============================================================
   6. PREÇOS (RESUMO NA LANDING)
   ============================================================ */

const PLANS_SUMMARY = [
  {
    id: "essential",
    name: "Essential",
    description: "Para oficinas pequenas que querem organizar a operação",
    monthlyPrice: 199,
    annualPrice: 1910,
    features: ["3 usuários", "100 OS/mês", "500 itens no catálogo"],
    ctaHref: "/comecar?plan=essential",
    ctaText: "Começar grátis",
    recommended: false,
  },
  {
    id: "growth",
    name: "Growth",
    description: "Para oficinas em crescimento que precisam de mais recursos",
    monthlyPrice: 399,
    annualPrice: 3830,
    features: ["8 usuários", "500 OS/mês", "NF-e inclusa", "WhatsApp", "App mobile"],
    ctaHref: "/comecar?plan=growth",
    ctaText: "Começar grátis",
    recommended: true,
  },
  {
    id: "scale",
    name: "Scale",
    description: "Para redes de oficinas e operações enterprise",
    monthlyPrice: 999,
    annualPrice: 9590,
    features: ["Usuários ilimitados", "Multi-filial", "API", "SSO", "SLA"],
    ctaHref: "https://wa.me/5585920144923?text=Ol%C3%A1!%20Quero%20conhecer%20o%20plano%20Scale%20do%20GaragemOS.",
    ctaText: "Falar com vendas",
    recommended: false,
  },
] as const;

function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

function PricingSummary() {
  return (
    <section id="precos" className={`py-24 px-6 border-y border-[#ffffff]/5 ${BG_DARK}`}>
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-16">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-500 mb-3 block">
            Planos
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Planos que crescem com sua oficina
          </h2>
          <p className="text-lg text-slate-300 max-w-xl mx-auto">
            Escolha o plano ideal para o tamanho da sua oficina. Todos com trial de 14 dias grátis,
            sem cartão e cancelamento em 1 clique.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {PLANS_SUMMARY.map((plan) => (
            <article
              key={plan.id}
              className={`relative flex flex-col rounded-2xl border bg-[#0f172a] p-6 sm:p-8 min-h-[460px] transition-all duration-300 ${
                plan.recommended
                  ? "border-amber-500/50 shadow-lg shadow-black/40 ring-2 ring-amber-500/20"
                  : "border-[#ffffff]/10 hover:border-amber-500/50 hover:shadow-lg hover:shadow-black/30"
              }`}
            >
              {plan.recommended && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 text-[#020617] px-3 py-1 text-xs font-semibold">
                    <span aria-hidden="true">★</span> MAIS POPULAR
                  </span>
                </div>
              )}

              <header className="mb-6">
                <h3 className="text-xl font-bold text-white mb-2">{plan.name}</h3>
                <p className="text-sm text-slate-300 mb-4">{plan.description}</p>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-4xl font-bold text-white">{formatBRL(plan.monthlyPrice)}</span>
                  <span className="text-slate-300">/mês</span>
                </div>
                <p className="text-xs text-amber-500 font-medium mb-4">
                  Economize {Math.round(((plan.monthlyPrice * 12 - plan.annualPrice) / (plan.monthlyPrice * 12)) * 100)}% no plano anual
                </p>
              </header>

              <ul className="flex-1 space-y-3 mb-6" role="list">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-sm text-slate-300">{feature}</span>
                  </li>
                ))}
              </ul>

              <footer className="mt-auto pt-4 border-t border-[#ffffff]/10">
                <Link
                  href={plan.ctaHref}
                  className={`inline-flex items-center justify-center w-full px-6 py-3 text-base font-semibold rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 focus:ring-offset-[#020617] ${
                    plan.recommended
                      ? "bg-amber-500 text-[#020617] hover:bg-[#eab308]"
                      : "bg-[#0f172a] text-white border border-[#ffffff]/10 hover:bg-[#ffffff]/5"
                  }`}
                >
                  {plan.ctaText}
                </Link>
                <p className="text-center text-xs text-slate-300 mt-3">
                  14 dias grátis · Sem cartão · Cancele quando quiser
                </p>
              </footer>
            </article>
          ))}
        </div>

        <div className="text-center mt-10">
          <Link
            href="/precos"
            className="inline-flex items-center gap-2 text-slate-300 hover:text-amber-500 transition-colors font-medium"
          >
            Ver detalhes completos
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   PAGE
   ============================================================ */

export default function LandingPage() {
  return (
    <main className={`min-h-screen ${BG_DARK} text-white antialiased`}>
      <Header />
      <Hero />
      <ProblemSolution />
      <Journey />
      <Modules />
      <PricingSummary />
      <Proof />
      <Footer />
    </main>
  );
}
