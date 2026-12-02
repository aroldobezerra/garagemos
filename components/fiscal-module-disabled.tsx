import Link from "next/link";
import { Card, PageHeader } from "@/components/ui/layout";

export function FiscalModuleDisabled() {
  return (
    <>
      <PageHeader
        eyebrow="Fiscal"
        title="Módulo fiscal em breve"
        description="A emissão e importação de notas fiscais está temporariamente indisponível nesta versão. Este módulo será implementado em uma versão futura, com integração fiscal completa."
      />
      <Card className="max-w-2xl">
        <p className="text-sm text-text-muted">
          Enquanto isso, você pode seguir usando os fluxos principais do sistema normalmente.
        </p>
        <div className="mt-4">
          <Link href="/dashboard" className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-text hover:bg-surface-muted">
            Voltar ao painel
          </Link>
        </div>
      </Card>
    </>
  );
}
