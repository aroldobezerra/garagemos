"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { useOrderBasics } from "@/components/use-order-basics";
import { formatDateTime } from "@/lib/format";
import type { OrderSend, SendChannel } from "@/lib/types";

const schema = z.object({
  channel: z.enum(["email", "whatsapp", "link"]),
  recipient: z.string().min(3, "Informe o destinatário."),
  message: z.string(),
});
type Values = z.infer<typeof schema>;
const defaults: Values = { channel: "email", recipient: "", message: "" };

const channelLabels: Record<SendChannel, string> = {
  email: "E-mail",
  whatsapp: "WhatsApp",
  link: "Link",
};

export default function EnvioOrdemPage() {
  const { id, order, client, vehicle, loading: orderLoading } = useOrderBasics();
  const { store, revision, refresh } = useData();
  const [sends, setSends] = useState<OrderSend[]>([]);
  const [loading, setLoading] = useState(true);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults });
  const { formState, setValue, reset } = form;
  const { errors } = formState;

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([store.listOrderSends(id), store.getServiceOrder(id), store.listClients()]).then(([found, foundOrder, clients]) => {
      if (!active) return;
      setSends(found);
      const recipient = clients.find((item) => item.id === foundOrder?.clientId)?.email ?? "";
      if (recipient) setValue("recipient", recipient, { shouldDirty: true });
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision, id, setValue]);

  async function send(values: Values) {
    await store.sendOrder(id, { channel: values.channel, recipient: values.recipient });
    reset({ ...values, message: "" });
    refresh();
  }

  if (orderLoading || loading) return <div className="grid gap-4" aria-busy="true"><Skeleton className="w-48" /><Skeleton /><Skeleton /></div>;
  if (!order) return null;

  return (
    <>
      <PageHeader
        eyebrow={`${order.number} · ${vehicle?.plate ?? "—"}`}
        title="Enviar ordem"
        description="Compartilhe o andamento com o cliente. Nesta versão o envio é registrado, sem disparo externo."
        actions={<Link href={`/ordens-de-servico/${id}`} className="inline-flex h-input-sm items-center rounded-sm border border-border-input px-4 text-xs font-semibold text-text">Voltar ao painel</Link>}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={form.handleSubmit(send)} noValidate className="grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card">
          <SelectField label="Canal" error={errors.channel?.message} {...form.register("channel")}>
            <option value="email">E-mail</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="link">Link</option>
          </SelectField>
          <InputField
            label="Destinatário"
            hint={client?.email ? `Sugestão da ficha: ${client.email}` : undefined}
            error={errors.recipient?.message}
            {...form.register("recipient")}
          />
          <TextareaField label="Mensagem" hint="Texto livre para acompanhar o envio." {...form.register("message")} />
          <div className="flex justify-end"><Button type="submit" loading={formState.isSubmitting}>Registrar envio</Button></div>
        </form>

        <section aria-labelledby="historico-envio" className="rounded-lg border border-border bg-surface p-4 shadow-card">
          <h2 id="historico-envio" className="text-sm font-semibold text-text">Histórico</h2>
          {sends.length === 0 ? (
            <EmptyState title="Nenhum envio registrado" description="Os compartilhamentos desta ordem aparecem aqui." />
          ) : (
            <ul className="mt-4 grid gap-2">
              {sends.map((send) => (
                <li key={send.id} className="grid gap-1 rounded-sm border border-border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-text">{channelLabels[send.channel]}</span>
                    <Badge tone="success" label="Enviado">Enviado</Badge>
                  </div>
                  <span className="text-xs text-muted">{send.recipient}</span>
                  <span className="text-xs text-muted">{formatDateTime(send.sentAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
