"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { InputField, SelectField } from "@/components/ui/field";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { cn, formatCents, parseCurrencyToCents } from "@/lib/format";
import type { Approval, BudgetItem, Member, ServiceOrder, SettingOption } from "@/lib/types";

const NEW_FORM_ID = "novo-item-form";
const NEG_FORM_ID = "negociacao-form";

const newItemSchema = z.object({
  quantity: z.string().refine(
    (value) => Number.isInteger(Number(value)) && Number(value) > 0,
    "Informe uma quantidade maior que zero.",
  ),
  description: z.string().min(2, "Descreva o serviço ou produto."),
  responsible: z.string().min(1, "Escolha o responsável."),
  sector: z.string().min(1, "Escolha o setor."),
  unitPrice: z.string().refine((v) => parseCurrencyToCents(v) > 0, "Informe um valor maior que zero."),
});
type NewItemValues = z.infer<typeof newItemSchema>;
const newItemDefaults: NewItemValues = { quantity: "", description: "", responsible: "", sector: "", unitPrice: "" };

const itemsSchema = z.object({
  items: z.array(z.object({
    id: z.string(),
    quantity: z.string(),
    description: z.string(),
    responsible: z.string(),
    sector: z.string(),
    unitPrice: z.string(),
    approval: z.enum(["pending", "approved", "denied"]),
  })),
});
type ItemsForm = z.infer<typeof itemsSchema>;

const percent = z.string().refine(
  (value) => value === "" || (Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100),
  "Use um percentual de 0 a 100.",
);
const installments = z.string().refine(
  (value) => value === "" || (Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 36),
  "Use de 1 a 36 parcelas.",
);
const negotiationSchema = z.object({
  discount: percent,
  interest: percent,
  method: z.string().min(1, "Escolha a forma de pagamento."),
  installments,
});
type NegotiationValues = z.infer<typeof negotiationSchema>;
const negotiationDefaults: NegotiationValues = { discount: "", interest: "", method: "", installments: "" };

const approvalLabels: Record<Approval, string> = {
  pending: "Aguardando",
  approved: "Aprovado",
  denied: "Negado",
};

const approvalTones = {
  pending: "warning",
  approved: "success",
  denied: "danger",
} as const;

export default function ItensOrdemPage() {
  const { id } = useParams<{ id: string }>();
  const { store, revision, refresh } = useData();
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [team, setTeam] = useState<Member[]>([]);
  const [sectors, setSectors] = useState<SettingOption[]>([]);
  const [methods, setMethods] = useState<SettingOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [negotiationOpen, setNegotiationOpen] = useState(false);
  const [negotiatedCents, setNegotiatedCents] = useState<number | null>(null);

  const newForm = useForm<NewItemValues>({
    resolver: zodResolver(newItemSchema),
    defaultValues: newItemDefaults,
    mode: "onSubmit",
  });
  const { errors: newErrors, isSubmitting: adding } = newForm.formState;

  const itemsForm = useForm<ItemsForm>({
    resolver: zodResolver(itemsSchema),
    defaultValues: { items: [] },
    mode: "onSubmit",
  });
  const { fields, remove } = useFieldArray({ control: itemsForm.control, name: "items" });
  const watchedItems = useWatch({ control: itemsForm.control, name: "items" }) ?? [];
  const { getValues } = itemsForm;

  const negotiationForm = useForm<NegotiationValues>({
    resolver: zodResolver(negotiationSchema),
    defaultValues: negotiationDefaults,
    mode: "onSubmit",
  });
  const { errors: negotiationErrors, isSubmitting: savingNegotiation } = negotiationForm.formState;

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      store.getServiceOrder(id),
      store.listBudgetItems(id),
      store.listTeam(),
      store.listOptions("sector"),
      store.listOptions("payment_method"),
    ]).then(([foundOrder, foundItems, foundTeam, foundSectors, foundMethods]) => {
      if (!active) return;
      setOrder(foundOrder);
      setTeam(foundTeam);
      setSectors(foundSectors);
      setMethods(foundMethods);
      itemsForm.reset({
        items: foundItems.map((item) => ({
          id: item.id,
          quantity: String(item.quantity),
          description: item.description,
          responsible: item.responsible,
          sector: item.sector,
          unitPrice: formatCents(item.unitPriceCents),
          approval: item.approval,
        })),
      });
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision, id, itemsForm]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("negociar") === "1") {
      setNegotiationOpen(true);
    }
  }, []);

  const subtotal = watchedItems.reduce(
    (sum, row) => sum + (Number(row.quantity) || 0) * parseCurrencyToCents(row.unitPrice),
    0,
  );
  const pending = watchedItems.filter((row) => row.approval === "pending").length;

  async function addItem(values: NewItemValues) {
    await store.addBudgetItem(id, {
      quantity: Number(values.quantity),
      description: values.description,
      responsible: values.responsible,
      sector: values.sector,
      unitPriceCents: parseCurrencyToCents(values.unitPrice),
    });
    newForm.reset(newItemDefaults);
    refresh();
  }

  async function persistRow(index: number) {
    const row = getValues(`items.${index}`);
    if (!row) return;
    await store.updateBudgetItem(id, row.id, {
      quantity: Number(row.quantity) || 1,
      description: row.description,
      responsible: row.responsible,
      sector: row.sector,
      unitPriceCents: parseCurrencyToCents(row.unitPrice),
    });
  }

  async function changeApproval(index: number, current: Approval) {
    const row = getValues(`items.${index}`);
    if (!row) return;
    const next: Approval = current === "pending" ? "approved" : current === "approved" ? "denied" : "pending";
    await store.setItemApproval(id, row.id, next);
    refresh();
  }

  async function removeRow(index: number) {
    const row = getValues(`items.${index}`);
    if (!row) return;
    await store.removeBudgetItem(id, row.id);
    remove(index);
    refresh();
  }

  async function saveNegotiation(values: NegotiationValues) {
    const discount = Number(values.discount) || 0;
    const interest = Number(values.interest) || 0;
    const final = Math.round(subtotal * (1 - discount / 100) * (1 + interest / 100));
    setNegotiatedCents(final);
    negotiationForm.reset({ ...values, discount: String(discount), interest: String(interest) });
  }

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><Skeleton className="w-48" /><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  if (!order) {
    return <EmptyState title="Ordem não encontrada" description="Volte à lista para escolher outra ordem." action={{ label: "Ver ordens", href: "/ordens-de-servico" }} />;
  }

  return (
    <>
      <PageHeader
        eyebrow={`${order.number} · orçamento`}
        title="Itens e orçamento"
        description="Edite a quantidade, o valor e a aprovação de cada linha. O custo interno nunca aparece aqui."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href={`/ordens-de-servico/${id}`} className="inline-flex h-input-sm items-center rounded-sm border border-border-input px-4 text-xs font-semibold text-text">Voltar ao painel</Link>
            <Button size="sm" onClick={() => setNegotiationOpen(true)}>Negociar pagamento</Button>
          </div>
        }
      />

      <form id={NEW_FORM_ID} onSubmit={newForm.handleSubmit(addItem)} noValidate className="grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card sm:grid-cols-2 lg:grid-cols-5">
        <InputField label="Qtd." inputMode="numeric" error={newErrors.quantity?.message} {...newForm.register("quantity")} />
        <InputField label="Descrição" fieldClassName="lg:col-span-2" error={newErrors.description?.message} {...newForm.register("description")} />
        <SelectField label="Responsável" error={newErrors.responsible?.message} {...newForm.register("responsible")}>
          <option value="">Selecione</option>
          {team.map((member) => <option key={member.id} value={member.name}>{member.name}</option>)}
        </SelectField>
        <SelectField label="Setor" error={newErrors.sector?.message} {...newForm.register("sector")}>
          <option value="">Selecione</option>
          {sectors.map((option) => <option key={option.id} value={option.name}>{option.name}</option>)}
        </SelectField>
        <InputField label="Valor unitário" error={newErrors.unitPrice?.message} {...newForm.register("unitPrice")} />
        <div className="flex items-end lg:col-span-5">
          <Button type="submit" loading={adding} fullWidth>Adicionar item</Button>
        </div>
      </form>

      <section className="mt-4 w-full min-w-0 overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        <h2 className="sr-only">Itens do orçamento</h2>
        {fields.length === 0 ? (
          <EmptyState title="Orçamento sem itens" description="Adicione o primeiro serviço ou produto acima." />
        ) : (
          <>
            <div className="grid gap-3 p-3 md:hidden">
              {fields.map((field, index) => {
                const row = watchedItems[index];
                const lineTotal = (Number(row?.quantity) || 0) * parseCurrencyToCents(row?.unitPrice ?? "");
                const approval = row?.approval ?? "pending";
                return (
                  <article key={field.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1"><label className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Descrição</label><input aria-label={`Descrição do item ${index + 1}`} className="mt-1 h-input-sm w-full rounded-sm border border-border-input px-2 text-sm" {...itemsForm.register(`items.${index}.description`)} onBlur={(event) => { itemsForm.register(`items.${index}.description`).onBlur(event); void persistRow(index); }} /></div>
                      <button type="button" onClick={() => void changeApproval(index, approval)} aria-label={`Alterar aprovação do item ${index + 1}, atualmente ${approvalLabels[approval]}`}><Badge tone={approvalTones[approval]} label={approvalLabels[approval]}>{approvalLabels[approval]}</Badge></button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><label className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Qtd.</label><input aria-label={`Quantidade do item ${index + 1}`} inputMode="numeric" className="mt-1 h-input-sm w-full rounded-sm border border-border-input px-2 text-sm" {...itemsForm.register(`items.${index}.quantity`)} onBlur={(event) => { itemsForm.register(`items.${index}.quantity`).onBlur(event); void persistRow(index); }} /></div>
                      <div><label className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Valor</label><input aria-label={`Valor unitário do item ${index + 1}`} className="mt-1 h-input-sm w-full rounded-sm border border-border-input px-2 text-sm" {...itemsForm.register(`items.${index}.unitPrice`)} onBlur={(event) => { itemsForm.register(`items.${index}.unitPrice`).onBlur(event); void persistRow(index); }} /></div>
                      <div><label className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Responsável</label><input aria-label={`Responsável do item ${index + 1}`} className="mt-1 h-input-sm w-full rounded-sm border border-border-input px-2 text-sm" {...itemsForm.register(`items.${index}.responsible`)} onBlur={(event) => { itemsForm.register(`items.${index}.responsible`).onBlur(event); void persistRow(index); }} /></div>
                      <div><label className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Setor</label><input aria-label={`Setor do item ${index + 1}`} className="mt-1 h-input-sm w-full rounded-sm border border-border-input px-2 text-sm" {...itemsForm.register(`items.${index}.sector`)} onBlur={(event) => { itemsForm.register(`items.${index}.sector`).onBlur(event); void persistRow(index); }} /></div>
                    </div>
                    <div className="flex items-center justify-between gap-3"><p className="text-sm text-text-muted">Total: <output aria-live="polite" className="font-semibold text-text">{formatCents(lineTotal)}</output></p><Button type="button" variant="ghost" size="sm" onClick={() => void removeRow(index)}>Remover</Button></div>
                  </article>
                );
              })}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[920px] text-left text-sm">
                <caption className="sr-only">Itens do orçamento da ordem {order.number}</caption>
                <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
                  <tr><th scope="col" className="px-3 py-3">Qtd.</th><th scope="col" className="px-3 py-3">Descrição</th><th scope="col" className="px-3 py-3">Responsável</th><th scope="col" className="px-3 py-3">Setor</th><th scope="col" className="px-3 py-3">Valor</th><th scope="col" className="px-3 py-3">Total</th><th scope="col" className="px-3 py-3">Aprovação</th><th scope="col" className="px-3 py-3"><span className="sr-only">Ações</span></th></tr>
                </thead>
                <tbody>
                  {fields.map((field, index) => {
                    const row = watchedItems[index];
                    const lineTotal = (Number(row?.quantity) || 0) * parseCurrencyToCents(row?.unitPrice ?? "");
                    const approval = row?.approval ?? "pending";
                    return (
                      <tr key={field.id} className="border-t border-border">
                        <td className="px-3 py-2"><input aria-label={`Quantidade do item ${index + 1}`} inputMode="numeric" className="h-input-sm w-input-sm rounded-sm border border-border-input px-2 text-sm" {...itemsForm.register(`items.${index}.quantity`)} onBlur={(event) => { itemsForm.register(`items.${index}.quantity`).onBlur(event); void persistRow(index); }} /></td>
                        <td className="px-3 py-2"><input aria-label={`Descrição do item ${index + 1}`} className="h-input-sm w-full rounded-sm border border-border-input px-2 text-sm" {...itemsForm.register(`items.${index}.description`)} onBlur={(event) => { itemsForm.register(`items.${index}.description`).onBlur(event); void persistRow(index); }} /></td>
                        <td className="px-3 py-2"><input aria-label={`Responsável do item ${index + 1}`} className="h-input-sm w-full rounded-sm border border-border-input px-2 text-sm" {...itemsForm.register(`items.${index}.responsible`)} onBlur={(event) => { itemsForm.register(`items.${index}.responsible`).onBlur(event); void persistRow(index); }} /></td>
                        <td className="px-3 py-2"><input aria-label={`Setor do item ${index + 1}`} className="h-input-sm w-full rounded-sm border border-border-input px-2 text-sm" {...itemsForm.register(`items.${index}.sector`)} onBlur={(event) => { itemsForm.register(`items.${index}.sector`).onBlur(event); void persistRow(index); }} /></td>
                        <td className="px-3 py-2"><input aria-label={`Valor unitário do item ${index + 1}`} className="h-input-sm w-full rounded-sm border border-border-input px-2 text-sm" {...itemsForm.register(`items.${index}.unitPrice`)} onBlur={(event) => { itemsForm.register(`items.${index}.unitPrice`).onBlur(event); void persistRow(index); }} /></td>
                        <td className="px-3 py-2"><output aria-live="polite" className="whitespace-nowrap text-sm font-semibold text-text">{formatCents(lineTotal)}</output></td>
                        <td className="px-3 py-2"><button type="button" onClick={() => void changeApproval(index, approval)} aria-label={`Alterar aprovação do item ${index + 1}, atualmente ${approvalLabels[approval]}`}><Badge tone={approvalTones[approval]} label={approvalLabels[approval]}>{approvalLabels[approval]}</Badge></button></td>
                        <td className="px-3 py-2"><Button type="button" variant="ghost" size="sm" onClick={() => void removeRow(index)}>Remover</Button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="mt-4 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-surface p-4 shadow-card">
          <p className="text-xs uppercase tracking-wide text-muted">Subtotal</p>
          <p className="mt-1 text-lg font-bold text-text">{formatCents(subtotal)}</p>
        </div>
        <div className={cn("rounded-lg border border-border bg-surface p-4 shadow-card", pending > 0 && "border-warning")}>
          <p className="text-xs uppercase tracking-wide text-muted">Aguardando aprovação</p>
          <p className="mt-1 text-lg font-bold text-warning">{pending} {pending === 1 ? "item" : "itens"}</p>
        </div>
        <div className="rounded-lg border border-border bg-accent-surface p-4 shadow-card">
          <p className="text-xs uppercase tracking-wide text-muted">Negociado</p>
          <p className="mt-1 text-lg font-bold text-accent">{negotiatedCents === null ? "—" : formatCents(negotiatedCents)}</p>
        </div>
      </section>

      <Dialog
        open={negotiationOpen}
        onClose={() => setNegotiationOpen(false)}
        title="Negociar pagamento"
        description="Desconto, juros e parcelas aplicados ao total aprovado."
      >
        <form id={NEG_FORM_ID} onSubmit={negotiationForm.handleSubmit(saveNegotiation)} noValidate className="grid gap-4 sm:grid-cols-2">
          <InputField label="Desconto (%)" type="number" inputMode="decimal" error={negotiationErrors.discount?.message} {...negotiationForm.register("discount")} />
          <InputField label="Juros (%)" type="number" inputMode="decimal" error={negotiationErrors.interest?.message} {...negotiationForm.register("interest")} />
          <SelectField label="Forma de pagamento" error={negotiationErrors.method?.message} {...negotiationForm.register("method")}>
            <option value="">Selecione</option>
            {methods.map((option) => <option key={option.id} value={option.name}>{option.name}</option>)}
          </SelectField>
          <InputField label="Parcelas" type="number" inputMode="numeric" error={negotiationErrors.installments?.message} {...negotiationForm.register("installments")} />
          <p className="text-sm text-muted sm:col-span-2">Total de referência: {formatCents(subtotal)}</p>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="secondary" onClick={() => setNegotiationOpen(false)}>Cancelar</Button>
            <Button type="submit" loading={savingNegotiation}>Salvar negociação</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
