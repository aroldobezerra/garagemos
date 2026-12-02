"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Building2, LogOut, Shield } from "lucide-react";
import { useData } from "./data-provider";
import { Button } from "./ui/button";
import { Card } from "./ui/layout";
import { cn, initials } from "@/lib/format";
import { PRODUCT_NAME } from "@/lib/brand";

const nav = [{ href: "/platform-admin", label: "Organizações", icon: Building2 }] as const;

export function PlatformShell({ children }: { children: React.ReactNode }) {
  const { ready, session, setSession, store, refresh } = useData();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const isPlatformAdmin = session?.member.platformAdmin === true;

  useEffect(() => {
    if (ready && session?.member.mustChangePassword && pathname !== "/alterar-senha") {
      router.replace("/alterar-senha");
      return;
    }
    if (ready && !session) router.replace("/entrar");
  }, [ready, session, pathname, router]);

  if (!ready || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <p role="status" className="text-sm text-muted">Carregando painel da plataforma…</p>
      </div>
    );
  }

  if (!isPlatformAdmin) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center p-4">
        <Card className="w-full max-w-md grid gap-4 text-center">
          <div className="flex justify-center">
            <Shield className="h-12 w-12 text-warning" />
          </div>
          <div className="grid gap-2">
            <h2 className="text-lg font-semibold text-text">Acesso restrito</h2>
            <p className="text-sm text-muted">Esta área é exclusiva para administradores da plataforma.</p>
          </div>
          <Link href="/dashboard" className="inline-flex h-input-md w-fit items-center rounded-sm border border-border-input bg-surface px-4 text-sm font-semibold text-text hover:bg-surface-muted mx-auto">
            Ir para o painel da oficina
          </Link>
        </Card>
      </div>
    );
  }

  async function signOut() {
    await store.logout();
    setSession(null);
    refresh();
    window.location.href = "/entrar";
  }

  return (
    <div className="min-h-screen bg-bg">
      <header className="fixed inset-x-0 top-0 z-30 flex h-header items-center gap-4 border-b border-border bg-surface px-4">
        <Link href="/platform-admin" className="text-base font-bold text-text">
          {PRODUCT_NAME} Platform
        </Link>

        <nav className="ml-auto hidden md:flex items-center gap-1">
          {nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-input-sm items-center gap-2 rounded-sm px-3 text-xs font-semibold transition-colors",
                  active
                    ? "bg-accent-surface text-accent"
                    : "text-muted hover:bg-surface-muted hover:text-text",
                )}
              >
                <item.icon aria-hidden="true" className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 border-l border-border pl-4 md:flex">
          <span className="flex h-input-sm w-input-sm items-center justify-center rounded-pill bg-accent-surface text-xs font-semibold text-accent">
            {initials(session.member.name)}
          </span>
          <span className="text-sm text-text">{session.member.name}</span>
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut aria-hidden="true" /> Sair
          </Button>
        </div>
      </header>

      <main id="conteudo" className="pt-header pb-8">
        <div className="mx-auto w-full max-w-6xl px-4 py-6">{children}</div>
      </main>
    </div>
  );
}