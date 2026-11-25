"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  Settings,
  Shield,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { useData } from "./data-provider";
import { Button } from "./ui/button";
import { PRODUCT_NAME } from "@/lib/brand";
import { cn, initials } from "@/lib/format";
import { SCREENS } from "@/lib/screens";

type NavTone = "operacao" | "cadastros" | "atendimento" | "catalogo" | "financas" | "relatorios" | "config";

/** Classes estáticas para o Tailwind encontrar os tons sem hex nos componentes. */
const navToneClass: Record<NavTone, string> = {
  operacao: "bg-nav-operacao-surface text-nav-operacao",
  cadastros: "bg-nav-cadastros-surface text-nav-cadastros",
  atendimento: "bg-nav-atendimento-surface text-nav-atendimento",
  catalogo: "bg-nav-catalogo-surface text-nav-catalogo",
  financas: "bg-nav-financas-surface text-nav-financas",
  relatorios: "bg-nav-relatorios-surface text-nav-relatorios",
  config: "bg-nav-config-surface text-nav-config",
};

const nav: Array<{ label: string; tone: NavTone; items: Array<{ id: string; icon: LucideIcon }> }> = [
  {
    label: "Operação",
    tone: "operacao",
    items: [
      { id: "D01", icon: LayoutDashboard },
      { id: "S18", icon: CalendarDays },
      { id: "S17", icon: ClipboardList },
    ],
  },
  {
    label: "Cadastros",
    tone: "cadastros",
    items: [
      { id: "S04", icon: Users },
      { id: "S06", icon: Wrench },
    ],
  },
  {
    label: "Atendimento",
    tone: "atendimento",
    items: [
      { id: "S09", icon: ClipboardList },
      { id: "S10", icon: Plus },
    ],
  },
  {
    label: "Catálogo",
    tone: "catalogo",
    items: [
      { id: "S20", icon: Wrench },
      { id: "S21", icon: Package },
    ],
  },
  {
    label: "Finanças",
    tone: "financas",
    items: [
      { id: "S24", icon: BarChart3 },
      { id: "S25", icon: BarChart3 },
    ],
  },
  {
    label: "Relatórios",
    tone: "relatorios",
    items: [{ id: "S28", icon: BarChart3 }],
  },
  {
    label: "Configurações",
    tone: "config",
    items: [{ id: "S29", icon: Settings }],
  },
];

const navLabels: Record<string, string> = {
  D01: "Painel",
  S18: "Agenda",
  S17: "Quadro",
  S04: "Clientes",
  S06: "Veículos",
  S09: "Ordens",
  S10: "Nova OS",
  S20: "Serviços",
  S21: "Produtos",
  S24: "Contas",
  S25: "Caixa",
  S28: "Relatórios",
  S29: "Ajustes",
  ADM: "Admin",
};

function href(id: string, fallback = "#"): string {
  if (id === "ADM") return "/admin";
  return SCREENS.find((screen) => screen.id === id)?.path ?? fallback;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, session, setSession, store, refresh } = useData();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const isOwner = session?.member.role === "owner";
  const navGroups = nav.map((group) =>
    group.label === "Configurações" && isOwner
      ? { ...group, items: [...group.items, { id: "ADM", icon: Shield }] }
      : group,
  );

  useEffect(() => {
    if (ready && !session) router.replace("/entrar");
  }, [ready, session, router]);

  if (!ready || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <p role="status" className="text-sm text-muted">Preparando a oficina…</p>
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
    <div className="min-h-screen bg-bg">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-accent"
      >
        Ir para o conteúdo
      </a>

      <header className="fixed inset-x-0 top-0 z-30 flex h-header items-center gap-4 border-b border-border bg-surface px-4">
        <button
          type="button"
          className="inline-flex h-input-sm w-input-sm items-center justify-center rounded-sm text-text lg:hidden"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          aria-expanded={open}
          aria-controls="menu-principal"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>

        <Link href="/dashboard" className="text-base font-bold text-text lg:hidden">
          {PRODUCT_NAME}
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
          <Search aria-hidden="true" className="absolute left-3 top-2 text-muted" />
          <input
            id="busca-global"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar ordens, placas ou clientes"
            className="h-input-md w-full rounded-sm border border-border-input bg-surface pl-8 pr-3 text-sm"
          />
        </form>

        <Button size="sm" className="hidden sm:inline-flex" onClick={() => router.push("/ordens-de-servico/novo")}>
          <Plus aria-hidden="true" />
          Nova ordem
        </Button>

        <ThemeToggle />

        <div className="hidden items-center gap-2 border-l border-border pl-4 sm:flex">
          <span
            aria-hidden="true"
            className="flex h-input-sm w-input-sm items-center justify-center rounded-pill bg-accent-surface text-xs font-semibold text-accent"
          >
            {initials(session.member.name)}
          </span>
          <span className="text-sm text-text">{session.member.name}</span>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex h-input-sm w-input-sm items-center justify-center rounded-sm text-muted hover:bg-surface-muted hover:text-danger"
            aria-label="Sair da conta"
            title="Sair da conta"
          >
            <LogOut aria-hidden="true" />
          </button>
        </div>
      </header>

      {open && (
        <button
          type="button"
          aria-label="Fechar menu"
          className="fixed inset-0 z-30 bg-overlay lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        id="menu-principal"
        className={cn(
          "fixed bottom-0 left-0 top-header z-40 flex w-sidebar flex-col overflow-y-auto border-r border-border bg-surface py-4 transition-transform duration-base ease-brand",
          open ? "translate-x-0" : "-translate-x-full",
          "lg:translate-x-0",
        )}
      >
        <Link
          href="/dashboard"
          onClick={() => setOpen(false)}
          className="hidden h-header shrink-0 items-center border-b border-border px-3 text-sm font-bold text-text lg:flex"
        >
          {PRODUCT_NAME}
        </Link>
        <nav aria-label="Principal" className="grid gap-4 px-2 py-4">
          {navGroups.map((group) => (
            <div key={group.label} className="grid gap-1">
              <p className="truncate px-2 text-xs font-semibold uppercase tracking-wide text-muted">
                {group.label}
              </p>
              {group.items.map(({ id, icon: Icon }) => {
                const target = href(id);
                const toneClass = navToneClass[group.tone];
                const active = pathname === target || (target !== "/dashboard" && pathname.startsWith(`${target}/`));
                const label = navLabels[id] ?? SCREENS.find((screen) => screen.id === id)?.title ?? id;
                return (
                  <Link
                    key={id}
                    href={target}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex h-row items-center gap-2 rounded-sm border-l-2 border-transparent px-2 text-xs",
                      active
                        ? "border-accent bg-accent-surface font-semibold text-accent"
                        : "text-muted hover:bg-surface-muted hover:text-text",
                    )}
                  >
                    <span aria-hidden="true" className={cn("inline-flex h-input-sm w-input-sm shrink-0 items-center justify-center rounded-sm p-1", toneClass)}>
                      <Icon className="h-3 w-3" />
                    </span>
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <p className="mt-auto truncate border-t border-border px-4 py-4 text-xs text-muted">{session.org.name}</p>
      </aside>

      <main id="conteudo" className="px-4 pb-12 pt-header lg:pl-sidebar">
        <div className="mx-auto w-full max-w-content py-6">{children}</div>
      </main>
    </div>
  );
}
