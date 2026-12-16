import Link from "next/link";
import { Construction } from "lucide-react";
import { PageHeader } from "./layout";

/** Rota reservada do inventário: mantém o mapa navegável sem fingir que está pronta. */
export function StubScreen({
  id,
  title,
  description,
}: {
  id: string;
  title: string;
  description: string;
}) {
  return (
    <>
      <PageHeader eyebrow={`${id} · planejado`} title={title} description={description} />
      <div className="grid gap-4 rounded-lg border border-border bg-surface p-6 text-center shadow-card">
        <Construction aria-hidden="true" className="mx-auto text-warning" />
        <div className="grid gap-1">
          <p className="text-sm font-semibold text-text">Tela reservada</p>
          <p className="mx-auto max-w-content text-sm text-muted">
            O fluxo está mapeado no recon. A implementação entra em uma próxima rodada, depois do ciclo central.
          </p>
        </div>
        <div>
          <Link href="/dashboard" className="text-sm font-semibold text-accent">Voltar para a visão geral</Link>
        </div>
      </div>
    </>
  );
}
