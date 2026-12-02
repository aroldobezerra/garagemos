"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InputField, SelectField } from "@/components/ui/field";
import { Card, PageHeader, Skeleton } from "@/components/ui/layout";
import { useOrderBasics } from "@/components/use-order-basics";
import { formatCents } from "@/lib/format";
import type { Payment, SettingOption } from "@/lib/types";

const percent = z.string().refine(
  (value) => value === "" || (Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100),
  "Use um percentual de 0 a 100.",
);
const installments = z.string().refine(
  (value) => value === "" || (Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 36),
  "Use de 1 a 36 parcelas.",
);
const schema = z.object({
  discount: percent,
  interest: percent,
  installments,
  method: z.string().min(1, "Escolha a forma de pagamento."),
});
type Values = z.infer<typeof schema>;
const defaults: Values = { discount: "", interest: "", installments: "1", method: "" };

export default function PagamentoOrdemPage() {
  const { id, order, vehicle, loading: orderLoading } = useOrderBasics();
  const { store, revision, refresh } = useData();
  const [totalCents, setTotalCents] = useState(0);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [methods, setMethods] = useState<SettingOption[]>([]);
  const [loading, setLoading] = useState(true);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults });
  const { formState, setValue, reset } = form;
  const { errors } = formState;
  const discount = useWatch({ control: form.control, name: "discount" });
  const interest = useWatch({ control: form.control, name: "interest" });
  const installments = useWatch({ control: form.control, name: "installments" });

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      store.listBudgetItems(id),
      store.getPayment(id),
      store.listOptions("payment_method"),
    ]).then(([items, foundPayment, foundMethods]) => {
      if (!active) return;
      setTotalCents(items.reduce((sum, item) => sum + item.quantity * item.unitPriceCents, 0));
      setPayment(foundPayment);
      setMethods(foundMethods);
      if (foundPayment) {
        reset({
          discount: String(foundPayment.discountPercent),
          interest: String(foundPayment.interestPercent),
          installments: String(foundPayment.installments),
          method: foundPayment.method,
        });
      } else if (foundMethods[0]) {
        setValue("method", foundMethods[0].name, { shouldDirty: true });
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision, id, reset, setValue]);

  const d = Number(discount) || 0;
  const i = Number(interest) || 0;
  const n = Number(installments) || 1;
  const finalCents = Math.round(totalCents * (1 - d / 100) * (1 + i / 100));
  const perInstallment = Math.round(finalCents / n);

  async function save(values: Values) {
    const saved = await store.savePayment(id, {
      totalCents: finalCents,
      discountPercent: Number(values.discount) || 0,
      interestPercent: Number(values.interest) || 0,
      installments: Number(values.installments) || 1,
      method: values.method,
    });
    setPayment(saved);
    refresh();
  }

  if (orderLoading || loading) return <div className="grid gap-4" aria-busy="true"><Skeleton className="w-48" /><Skeleton /><Skeleton /></div>;
  if (!order) return null;

  return (
    <>
      <PageHeader
        eyebrow={`${order.number} · ${vehicle?.plate ?? "—"}`}
        title="Pagamento da ordem"
        description="Ajuste desconto, juros e parcelas sobre o total do orçamento."
        actions={<Link href={`/ordens-de-servico/${id}`} className="inline-flex h-input-sm items-center rounded-sm border border-border-input px-4 text-xs font-semibold text-text">Voltar ao painel</Link>}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={form.handleSubmit(save)} noValidate className="grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card">
          <InputField label="Desconto (%)" type="number" inputMode="decimal" error={errors.discount?.message} {...form.register("discount")} />
          <InputField label="Juros (%)" type="number" inputMode="decimal" error={errors.interest?.message} {...form.register("interest")} />
          <SelectField label="Forma de pagamento" error={errors.method?.message} {...form.register("method")}>
            <option value="">Selecione</option>
            {methods.map((option) => <option key={option.id} value={option.name}>{option.name}</option>)}
          </SelectField>
          <InputField label="Parcelas" type="number" inputMode="numeric" error={errors.installments?.message} {...form.register("installments")} />
          <div className="flex items-center justify-end gap-2">
            {payment && <Badge tone="success" label="Negociação salva">Negociação salva</Badge>}
            <Button type="submit" loading={formState.isSubmitting}>Salvar negociação</Button>
          </div>
        </form>

        <Card>
          <h2 className="text-sm font-semibold text-text">Resumo</h2>
          <dl className="mt-4 grid gap-3">
            {[
              ["Total do orçamento", formatCents(totalCents)],
              [`Desconto (${d}%)`, formatCents(Math.round(totalCents * d / 100))],
              [`Juros (${i}%)`, "aplicados após o desconto"],
              ["Total negociado", formatCents(finalCents)],
              [`${n} ${n === 1 ? "parcela" : "parcelas"}`, formatCents(perInstallment)],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2 last:border-0 last:pb-0">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="text-sm font-semibold text-text">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-muted">O pagamento é registrado como pendente nesta versão; a baixa entra com o backend.</p>
        </Card>
      </div>
    </>
  );
}
