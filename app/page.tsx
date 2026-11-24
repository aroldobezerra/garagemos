import Link from "next/link";
import { ArrowRight, ClipboardList, Images, Users } from "lucide-react";
import { PRODUCT_NAME } from "@/lib/brand";
import { IconTile } from "@/components/ui/icon-tile";

const benefits = [
  {
    icon: Users,
    tone: "accent",
    title: "Cadastros que não se perdem",
    text: "Clientes e veículos ficam ligados a cada atendimento, sem redigitar dados.",
  },
  {
    icon: ClipboardList,
    tone: "success",
    title: "Orçamento dentro da ordem",
    text: "Itens, aprovação e valor total no mesmo lugar, do balcão à entrega.",
  },
  {
    icon: Images,
    tone: "warning",
    title: "Evidências do serviço",
    text: "Checklists e fotos acompanham a ordem até a entrega ao cliente.",
  },
] as const;

export default function HomePage() {
  return (
    <main className="app-background min-h-screen bg-bg">
      <header className="mx-auto flex h-header max-w-content items-center justify-between px-4">
        <span className="text-base font-bold text-text">{PRODUCT_NAME}</span>
        <nav aria-label="Acesso" className="flex items-center gap-4 text-sm">
          <Link href="/entrar" className="text-muted hover:text-accent">Entrar</Link>
          <Link
            href="/comecar"
            className="inline-flex h-input-sm items-center rounded-sm bg-accent px-4 text-xs font-semibold text-on-accent hover:brightness-95"
          >
            Começar
          </Link>
        </nav>
      </header>

      <section className="mx-auto grid max-w-content gap-8 px-4 py-16 sm:grid-cols-2">
        <div className="grid gap-4">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">Para a oficina do dia a dia</p>
          <h1 className="text-display font-bold leading-tight text-text">
            Da entrada do carro à entrega, tudo em uma ordem só.
          </h1>
          <p className="text-base text-muted">
            Um sistema enxuto para receber, orçar, executar e fechar o atendimento — sem planilhas paralelas.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/comecar"
              className="inline-flex h-input-lg items-center gap-2 rounded-sm bg-accent px-6 text-base font-semibold text-on-accent hover:brightness-95"
            >
              Criar minha oficina
              <ArrowRight aria-hidden="true" />
            </Link>
            <Link
              href="/entrar"
              className="inline-flex h-input-lg items-center rounded-sm border border-border-input bg-surface px-6 text-base font-semibold text-text hover:bg-surface-muted"
            >
              Já tenho conta
            </Link>
          </div>
          <p className="text-xs text-muted">Teste sem cartão. Leva poucos minutos para começar.</p>
        </div>

        <div className="grid gap-4">
          {benefits.map(({ icon, tone, title, text }) => (
            <article
              key={title}
              className="flex gap-4 rounded-lg border border-border bg-surface p-4 shadow-card transition-transform duration-base ease-brand hover:-translate-y-0.5"
            >
              <IconTile icon={icon} tone={tone} />
              <div className="grid gap-1">
                <h2 className="text-sm font-semibold text-text">{title}</h2>
                <p className="text-sm text-muted">{text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
