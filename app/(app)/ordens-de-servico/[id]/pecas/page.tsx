"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InputField } from "@/components/ui/field";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { useOrderBasics } from "@/components/use-order-basics";
import { formatDate } from "@/lib/format";
import type { PartRequest, PartStatus } from "@/lib/types";

const schema = z.object({
  description: z.string().min(2, "Descreva a peça solicitada."),
  quantity: z.string().refine(
    (value) => Number.isInteger(Number(value)) && Number(value) > 0,
    "Informe uma quantidade maior que zero.",
  ),
  supplier: z.string(),
  expectedAt: z.string().min(1, "Informe a previsão de chegada."),
});
type Values = z.infer<typeof schema>;
const defaults: Values = { description: "", quantity: "", supplier: "", expectedAt: "" };

const statusLabels: Record<PartStatus, string> = {
  requested: "Pedida",
  received: "Recebida",
  cancelled: "Cancelada",
};
const statusTones = { requested: "warning", received: "success", cancelled: "danger" } as const;

export default function PecasOrdemPage() {
  const { id, order, vehicle, loading: orderLoading } = useOrderBasics();
  const { store, revision, refresh } = useData();
  const [parts, setParts] = useState<PartRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    let active = true;
    setLoading(true);
    store.listPartRequests(id).then((value) => {
      if (active) {
        setParts(value);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [store, revision, id]);

  async function add(values: Values) {
    await store.addPartRequest(id, {
      description: values.description,
      quantity: Number(values.quantity),
      supplier: values.supplier,
      expectedAt: values.expectedAt,
    });
    form.reset(defaults);
    refresh();
  }

  async function advance(part: PartRequest) {
    const next: PartStatus = part.status === "requested" ? "received" : part.status === "received" ? "cancelled" : "requested";
    await store.setPartRequestStatus(id, part.id, next);
    refresh();
  }

  if (orderLoading || loading) return <div className="grid gap-4" aria-busy="true"><Skeleton className="w-48" /><Skeleton /><Skeleton /></div>;
  if (!order) return <EmptyState title="Ordem não encontrada" description="Volte à lista para escolher outra ordem." action={{ label: "Ver ordens", href: "/ordens-de-servico" }} />;

  return (
    <>
      <PageHeader
        eyebrow={`${order.number} · ${vehicle?.plate ?? "—"}`}
        title="Solicitações de peças"
        description="Registre o que foi pedido, de quem e quando deve chegar."
        actions={<Link href={`/ordens-de-servico/${id}`} className="inline-flex h-input-sm items-center rounded-sm border border-border-input px-4 text-xs font-semibold text-text">Voltar ao painel</Link>}
      />

      <form onSubmit={form.handleSubmit(add)} noValidate className="grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card sm:grid-cols-2">
        <InputField label="Peça" fieldClassName="sm:col-span-2" placeholder="Ex.: filtro de óleo" error={errors.description?.message} {...form.register("description")} />
        <InputField label="Quantidade" inputMode="numeric" error={errors.quantity?.message} {...form.register("quantity")} />
        <InputField label="Fornecedor" error={errors.supplier?.message} {...form.register("supplier")} />
        <InputField label="Previsão de chegada" type="date" error={errors.expectedAt?.message} {...form.register("expectedAt")} />
        <div className="flex items-end"><Button type="submit" loading={isSubmitting} fullWidth>Registrar pedido</Button></div>
      </form>

      <section className="mt-4 w-full min-w-0 overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        <h2 className="sr-only">Peças solicitadas</h2>
        {parts.length === 0 ? (
          <EmptyState title="Nenhuma peça pedida" description="Quando a oficina precisar de um item, registre aqui para acompanhar a chegada." />
        ) : (
          <>
            <div className="grid gap-3 p-3 md:hidden">
              {parts.map((part) => (
                <article key={part.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Peça</p><p className="font-semibold text-text">{part.description}</p></div>
                    <Badge tone={statusTones[part.status]} label={statusLabels[part.status]}>{statusLabels[part.status]}</Badge>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Qtd. / Fornecedor</dt><dd className="text-text-muted">{part.quantity} · {part.supplier || "—"}</dd></div>
                    <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Previsão</dt><dd className="text-text-muted">{formatDate(part.expectedAt)}</dd></div>
                  </dl>
                  <Button variant="ghost" size="sm" className="w-full" onClick={() => void advance(part)}>Avançar status</Button>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] text-left text-sm">
                <caption className="sr-only">Peças solicitadas para {order.number}</caption>
                <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3">Peça</th>
                    <th scope="col" className="px-4 py-3">Qtd.</th>
                    <th scope="col" className="px-4 py-3">Fornecedor</th>
                    <th scope="col" className="px-4 py-3">Previsão</th>
                    <th scope="col" className="px-4 py-3">Situação</th>
                    <th scope="col" className="px-4 py-3"><span className="sr-only">Ação</span></th>
                  </tr>
                </thead>
                <tbody>
                  {parts.map((part) => (
                    <tr key={part.id} className="border-t border-border">
                      <td className="px-4 py-3 font-semibold text-text">{part.description}</td>
                      <td className="px-4 py-3 text-muted">{part.quantity}</td>
                      <td className="px-4 py-3 text-muted">{part.supplier || "—"}</td>
                      <td className="px-4 py-3 text-muted">{formatDate(part.expectedAt)}</td>
                      <td className="px-4 py-3"><Badge tone={statusTones[part.status]} label={statusLabels[part.status]}>{statusLabels[part.status]}</Badge></td>
                      <td className="px-4 py-3"><Button variant="ghost" size="sm" onClick={() => void advance(part)}>Avançar</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
      <p className="mt-2 text-xs text-muted">O status avança na ordem: pedida → recebida → cancelada → pedida.</p>
    </>
  );
}
