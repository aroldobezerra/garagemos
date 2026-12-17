"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  Users,
  Wrench,
  Plus,
  Package,
  BarChart3,
  CreditCard,
  Settings,
  Shield,
  Truck,
  LogOut,
  KeyRound,
  Menu,
  X,
  Search,
  ChevronDown,
  ChevronUp,
  type LucideIcon,
} from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { useData } from "./data-provider";
import { Button } from "./ui/button";
import { ErrorBoundary } from "./ui/error-boundary";
import { PRODUCT_NAME } from "@/lib/brand";
import { cn, initials } from "@/lib/format";
import { canAccessModule, moduleForPath, type ModuleId } from "@/lib/modules";
import { roleLabel } from "@/lib/roles";
import { SCREENS } from "@/lib/screens";
import { TrialBanner } from "./TrialBanner";

type NavItem = {
  id: string;
  icon: LucideIcon;
  label: string;
  href: string;
  module: ModuleId;
};

type NavGroup = {
  label: string;
  tone: string;
  items: NavItem[];
};

// Ordem e agrupamento conforme definido:
// VISÃO GERAL -> CADASTROS -> ATENDIMENTO & PÁTIO -> FINANÇAS -> GESTÃO & SISTEMA
const ALL_GROUPS: NavGroup[] = [
  {
    label: "VISÃO GERAL",
    tone: "operacao",
    items: [
      { id: "D01", icon: LayoutDashboard, label: "Painel", href: "/dashboard", module: "dashboard" },
      { id: "S18", icon: CalendarDays, label: "Agenda", href: "/agenda", module: "operacao" },
    ],
  },
  {
    label: "CADASTROS",
    tone: "cadastros",
    items: [
      { id: "S04", icon: Users, label: "Clientes", href: "/clientes", module: "cadastros" },
      { id: "S06", icon: Wrench, label: "Veículos", href: "/veiculos", module: "cadastros" },
      { id: "S20", icon: Wrench, label: "Serviços", href: "/catalogo/servicos", module: "catalogo" },
      { id: "S21", icon: Package, label: "Produtos", href: "/catalogo/produtos", module: "catalogo" },
      { id: "S23", icon: Truck, label: "Fornecedores", href: "/fornecedores", module: "cadastros" },
    ],
  },
  {
    label: "ATENDIMENTO & PÁTIO",
    tone: "atendimento",
    items: [
      { id: "S09", icon: ClipboardList, label: "Ordens de Serviço", href: "/ordens-de-servico", module: "atendimento" },
      { id: "S17", icon: Truck, label: "Quadro", href: "/kanban", module: "atendimento" },
      { id: "S37", icon: Plus, label: "Orçamentos", href: "/orcamentos", module: "atendimento" },
    ],
  },
  {
    label: "FINANÇAS",
    tone: "financas",
    items: [
      { id: "S25", icon: CreditCard, label: "Caixa", href: "/financeiro/caixa", module: "caixa" },
      { id: "S24", icon: BarChart3, label: "Contas", href: "/financeiro/contas", module: "financeiro" },
      { id: "S23compras", icon: Truck, label: "Compras", href: "/compras", module: "financeiro" },
    ],
  },
  {
    label: "GESTÃO & SISTEMA",
    tone: "config",
    items: [
      { id: "S28", icon: BarChart3, label: "Relatórios", href: "/relatorios", module: "relatorios" },
      { id: "S32", icon: Users, label: "Relacionamento", href: "/relacionamento", module: "cadastros" },
      { id: "S29", icon: Settings, label: "Configurações", href: "/configuracoes", module: "configuracoes" },
      { id: "S30admin", icon: Shield, label: "Equipe e acessos", href: "/admin", module: "configuracoes" },
    ],
  },
];

function hrefFor(id: string): string {
  const item = ALL_GROUPS.flatMap((g) => g.items).find((i) => i.id === id);
  return item?.href ?? SCREENS.find((screen) => screen.id === id)?.path ?? "#";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, session, setSession, store, refresh } = useData();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const role = session?.member.role;
  const moduleAccess = session?.member.moduleAccess;
  const canSee = (item: NavItem) => canAccessModule(role, moduleAccess, item.module);

  // A matriz do papel vale para o menu e para a URL; moduleAccess só restringe.
  const groups: NavGroup[] = ALL_GROUPS
    .map((group) => ({ ...group, items: group.items.filter(canSee) }))
    .filter((group) => group.items.length > 0);

  useEffect(() => {
    if (ready && !session) router.replace("/entrar");
  }, [ready, session, router]);

  useEffect(() => {
    if (!ready || !session) return;
    if (session.member.mustChangePassword && pathname !== "/alterar-senha") {
      router.replace("/alterar-senha");
      return;
    }
    if (pathname === "/alterar-senha") return;
    const module = moduleForPath(pathname);
    if (!canAccessModule(role, moduleAccess, module)) router.replace("/dashboard");
  }, [ready, session, pathname, role, moduleAccess, router]);

  if (!ready || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-accent-surface flex items-center justify-center">
            <span className="text-accent font-bold text-xl">{PRODUCT_NAME.charAt(0)}</span>
          </div>
          <p role="status" className="text-sm text-text-muted">Preparando a oficina…</p>
        </div>
      </div>
    );
  }

  async function signOut() {
    await store.logout();
    setSession(null);
    refresh();
    router.replace("/entrar");
  }

  return (
    <div className="min-h-screen bg-bg overflow-x-hidden">
      {/* Skip link */}
      <a
        href="#conteudo"
        className="no-print sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-accent focus:border-accent border-2 border-transparent"
      >
        Ir para o conteúdo
      </a>

      {/* Header */}
      <header className="no-print fixed inset-x-0 top-0 z-30 flex h-header items-center gap-4 border-b border-border bg-bg-surface/95 backdrop-blur px-4">
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-text lg:hidden hover:bg-surface-muted"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          aria-expanded={open}
          aria-controls="menu-principal"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X aria-hidden="true" className="w-5 h-5" /> : <Menu aria-hidden="true" className="w-5 h-5" />}
        </button>

        <Link href="/dashboard" className="flex items-center gap-3 rounded-lg px-3 py-2 text-lg font-bold text-text hover:bg-surface-muted lg:hidden">
          <span className="w-8 h-8 rounded-lg bg-accent-surface flex items-center justify-center text-accent font-bold text-xl">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
          </span>
          <span className="font-bold">{PRODUCT_NAME}</span>
        </Link>

        <form
          className="relative ml-auto hidden w-search sm:block"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            router.push(`/ordens-de-servico?q=${encodeURIComponent(query)}`);
            setOpen(false);
          }}
        >
          <label htmlFor="busca-global" className="sr-only">Buscar ordens</label>
          <Search aria-hidden="true" className="absolute left-4 top-3/4 -translate-y-3/4 text-text-muted" />
          <input
            id="busca-global"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar ordens, placas ou clientes"
            className="h-10 w-full rounded-lg border border-border-input bg-surface pl-11 pr-4 text-sm text-text placeholder:text-text-muted focus:border-accent focus:ring-2 focus:ring-accent-surface focus:outline-none"
          />
        </form>

        <Button size="sm" className="hidden sm:inline-flex" onClick={() => router.push("/ordens-de-servico/novo")}>
          <Plus aria-hidden="true" className="w-4 h-4" />
          Nova ordem
        </Button>

        <ThemeToggle />

        <div className="hidden items-center gap-3 border-l border-border pl-4 sm:flex">
          <div className="relative group">
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-lg bg-accent-surface flex items-center justify-center text-accent font-bold"
            >
              {initials(session.member.name)}
            </span>
          </div>
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-sm font-medium text-text">{session.member.name}</span>
            <span className="text-xs text-text-muted">{session.org.name}</span>
          </div>
        </div>
      </header>

      {/* Mobile overlay */}
      {open && (
        <button
          type="button"
          aria-label="Fechar menu"
          className="no-print fixed inset-0 z-30 bg-overlay lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        id="menu-principal"
        role="navigation"
        aria-label="Menu principal"
        className={cn(
          "no-print fixed bottom-0 left-0 top-[60px] z-40 flex flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar text-sidebar-text transition-transform duration-base ease-brand",
          open ? "translate-x-0" : "-translate-x-full",
          "lg:translate-x-0",
          // No mobile, limita a largura para não estourar a tela (375px-430px)
          "w-[260px] max-w-[85vw]",
          "lg:w-sidebar",
        )}
      >
        <div className="flex items-center gap-3 px-4 py-3 mb-6 border-b border-sidebar-border">
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
            <span className="text-on-accent font-bold">{PRODUCT_NAME.charAt(0)}</span>
          </div>
          <span className="text-sm font-bold text-sidebar-text">{PRODUCT_NAME}</span>
        </div>

        <nav aria-label="Principal" className="grid gap-1 px-3 py-4">
          {groups.map((group) => {
            const groupHasActive = group.items.some((i) => {
              const target = hrefFor(i.id);
              return pathname === target || (target !== "/dashboard" && pathname.startsWith(`${target}/`));
            });

            const isExpanded = expandedGroups.has(group.label) || groupHasActive;

            return (
              <div key={group.label} className="grid gap-0.5">
                <button
                  onClick={() => {
                    setExpandedGroups((prev) => {
                      const next = new Set(prev);
                      if (next.has(group.label)) {
                        next.delete(group.label);
                      } else {
                        next.add(group.label);
                      }
                      return next;
                    });
                  }}
                  className="flex items-center justify-between px-3 py-2 mb-2"
                >
                  <p className="truncate text-[10px] font-bold uppercase tracking-wider text-sidebar-muted">
                    {group.label}
                  </p>
                  {isExpanded ? (
                    <ChevronUp className="w-3 h-3 text-sidebar-muted" />
                  ) : (
                    <ChevronDown className="w-3 h-3 text-sidebar-muted" />
                  )}
                </button>
                {isExpanded && (
                  <div className="grid gap-0.5 pl-2">
                    {group.items.map(({ id, icon: Icon, label }) => {
                      const target = hrefFor(id);
                      const active = pathname === target || (target !== "/dashboard" && pathname.startsWith(`${target}/`));
                      return (
                        <Link
                          key={id}
                          href={target}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
                            active
                              ? "bg-accent text-on-accent shadow-sm"
                              : "text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-text",
                          )}
                        >
                          <Icon className={cn("w-4 h-4", active ? "text-on-accent" : "text-sidebar-muted")} />
                          <span className="truncate">{label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="mt-auto px-4 py-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 rounded-lg p-2 hover:bg-sidebar-hover transition-colors">
            <span className="w-8 h-8 rounded-lg bg-sidebar-hover text-sidebar-text flex items-center justify-center text-xs font-semibold">
              {initials(session.member.name)}
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium text-sidebar-text">{session.member.name}</span>
              <span className="truncate text-xs text-sidebar-muted">{roleLabel(role)}</span>
            </div>
            <Link
              href="/alterar-senha"
              className="ml-auto w-7 h-7 rounded-lg text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-text flex items-center justify-center"
              aria-label="Alterar senha"
              title="Alterar senha"
            >
              <KeyRound aria-hidden="true" className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="w-7 h-7 rounded-lg text-sidebar-muted hover:bg-sidebar-hover hover:text-danger flex items-center justify-center"
              aria-label="Sair da conta"
              title="Sair da conta"
            >
              <LogOut aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      <main id="conteudo" className="pb-12 pt-[60px] lg:pl-[calc(var(--layout-sidebar)_+_var(--space-8))] min-w-0">
        <ErrorBoundary>
          <div className="mx-auto w-full max-w-[calc(var(--layout-content-max))] py-6 px-4 sm:px-6 lg:px-8 min-w-0">
            {session.org.planStatus === "trial" && (session.org.trialEndsAt || session.org.createdAt) && (
              <TrialBanner
                trialEndsAt={session.org.trialEndsAt ?? new Date(new Date(session.org.createdAt).getTime() + 14 * 86400000).toISOString()}
                plan={session.org.plan}
              />
            )}
            {children}
          </div>
        </ErrorBoundary>
      </main>
    </div>
  );
}