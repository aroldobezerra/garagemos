"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader, Skeleton } from "@/components/ui/layout";
import { useOrderBasics } from "@/components/use-order-basics";
import type { ChecklistResult } from "@/lib/types";

const TEMPLATE = "Inspeção de entrada";
const ITEMS = [
  "Nível de óleo do motor",
  "Pneus com pressão e desgaste adequados",
  "Nível do líquido de freio",
  "Bateria e terminais",
  "Luzes e sinalização",
];

type Values = {
  answers: Array<{ item: string; result: ChecklistResult; notes: string }>;
};

function defaults(): Values {
  return { answers: ITEMS.map((item) => ({ item, result: "ok", notes: "" })) };
}

const options: Array<{ value: ChecklistResult; label: string; tone: "success" | "warning" | "danger" }> = [
  { value: "ok", label: "Conforme", tone: "success" },
  { value: "attention", label: "Atenção", tone: "warning" },
  { value: "fail", label: "Não conforme", tone: "danger" },
];

export default function ChecklistsOrdemPage() {
  const { id, order, vehicle, loading: orderLoading } = useOrderBasics();
  const { store, revision, refresh } = useData();
  const [loading, setLoading] = useState(true);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const form = useForm<Values>({ defaultValues: defaults() });
  const { fields } = useFieldArray({ control: form.control, name: "answers" });
  const { reset, register, handleSubmit, formState } = form;
  const answers = useWatch({ control: form.control, name: "answers" }) ?? [];

  useEffect(() => {
    let active = true;
    setLoading(true);
    store.listChecklistAnswers(id).then((found) => {
      if (!active) return;
      if (found.length) {
        const byItem = new Map(found.map((answer) => [answer.item, answer]));
        reset({
          answers: ITEMS.map((item) => {
            const saved = byItem.get(item);
            return { item, result: saved?.result ?? "ok", notes: saved?.notes ?? "" };
          }),
        });
        setSavedAt(found[0]!.createdAt);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision, id, reset]);

  async function save(values: Values) {
    await store.saveChecklistAnswers(
      id,
      values.answers.map((answer) => ({ ...answer, template: TEMPLATE })),
    );
    setSavedAt(new Date().toISOString());
    refresh();
  }

  if (orderLoading || loading) return <div className="grid gap-4" aria-busy="true"><Skeleton className="w-48" /><Skeleton /><Skeleton /></div>;
  if (!order) return null;

  const attention = answers.filter((answer) => answer.result !== "ok").length;

  return (
    <>
      <PageHeader
        eyebrow={`${order.number} · ${vehicle?.plate ?? "—"}`}
        title="Checklist de inspeção"
        description={`Modelo: ${TEMPLATE}. Marque cada ponto antes de liberar o veículo.`}
        actions={<Link href={`/ordens-de-servico/${id}`} className="inline-flex h-input-sm items-center rounded-sm border border-border-input px-4 text-xs font-semibold text-text">Voltar ao painel</Link>}
      />

      <form onSubmit={handleSubmit(save)} className="grid gap-4">
        <section className="grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card">
          {fields.map((field, index) => (
            <fieldset key={field.id} className="grid gap-2 border-b border-border pb-4 last:border-0 last:pb-0">
              <legend className="text-sm font-semibold text-text">{field.item}</legend>
              <div className="flex flex-wrap gap-4">
                {options.map((option) => (
                  <label key={option.value} className="flex min-h-row items-center gap-2 text-sm text-text">
                    <input
                      type="radio"
                      value={option.value}
                      {...register(`answers.${index}.result`)}
                      className="h-4 w-4 accent-accent"
                    />
                    <Badge tone={option.tone} label={option.label}>{option.label}</Badge>
                  </label>
                ))}
              </div>
              <label className="grid gap-1">
                <span className="text-xs text-muted">Observação</span>
                <textarea
                  rows={2}
                  placeholder="O que foi encontrado?"
                  className="w-full rounded-sm border border-border-input bg-surface px-3 py-2 text-sm"
                  {...register(`answers.${index}.notes`)}
                />
              </label>
            </fieldset>
          ))}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="text-sm text-muted">
            {attention === 0 ? "Todos os itens conformes." : `${attention} ${attention === 1 ? "item requer" : "itens requerem"} atenção.`}
            {savedAt ? ` Salvo em ${new Date(savedAt).toLocaleString("pt-BR")}.` : ""}
          </p>
          <Button type="submit" loading={formState.isSubmitting}>Salvar checklist</Button>
        </div>
      </form>
    </>
  );
}
