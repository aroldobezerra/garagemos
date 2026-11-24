"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InputField, SelectField } from "@/components/ui/field";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { formatCents, formatDate, parseCurrencyToCents } from "@/lib/format";
import type { FinancialAccount } from "@/lib/types";

const schema = z.object({
  kind: z.enum(["payable", "receivable"]),
  description: z.string().min(2, "Descreva a conta."),
  amount: z.string().refine((value) => parseCurrencyToCents(value) > 0, "Informe um valor maior que zero."),
  dueAt: z.string().min(1, "Informe o vencimento."),
});
type Values = z.infer<typeof schema>;
const defaults: Values = { kind: "receivable", description: "", amount: "", dueAt: "" };

const statusTone = { open: "accent", paid: "success", overdue: "danger" } as const;
const statusLabel = { open: "Em aberto", paid: "Paga", overdue: "Vencida" } as const;

export default function ContasPage() {
  const { store, revision, refresh } = useData();
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults });
  const { formState, reset } = form;
  const { errors } = formState;

  useEffect(() => {
    let active = true;
    setLoading(true);
    store.listAccounts().then((value) => {
      if (active) {
        setAccounts(value);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [store, revision]);

  async function add(values: Values) {
    await store.createAccount({
      kind: values.kind,
      description: values.description,
      amountCents: parseCurrencyToCents(values.amount),
      dueAt: values.dueAt,
      status: "open",
    });
    reset(defaults);
    refresh();
  }

  async function toggle(account: FinancialAccount) {
    await store.setAccountStatus(account.id, account.status === "paid" ? "open" : "paid");
    refresh();
  }

  const totals = accounts.reduce(
    (acc, account) => {
      if (account.status === "paid") return acc;
      acc[account.kind] += account.amountCents;
      return acc;
    },
    { payable: 0, receivable: 0 },
  );

  return (
    <>
      <PageHeader eyebrow="Financeiro" title="Contas" description="Compromissos a pagar e valores a receber da oficina." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-4 shadow-card"><p className="text-xs uppercase tracking-wide text-muted">A receber em aberto</p><p className="mt-1 text-xl font-bold text-success">{formatCents(totals.receivable)}</p></div>
        <div className="rounded-lg border border-border bg-surface p-4 shadow-card"><p className="text-xs uppercase tracking-wide text-muted">A pagar em aberto</p><p className="mt-1 text-xl font-bold text-danger">{formatCents(totals.payable)}</p></div>
      </div>

      <form onSubmit={form.handleSubmit(add)} noValidate className="mt-4 grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card sm:grid-cols-2">
        <SelectField label="Tipo" error={errors.kind?.message} {...form.register("kind")}>
          <option value="receivable">A receber</option>
          <option value="payable">A pagar</option>
        </SelectField>
        <InputField label="Descrição" error={errors.description?.message} {...form.register("description")} />
        <InputField label="Valor" error={errors.amount?.message} {...form.register("amount")} />
        <InputField label="Vencimento" type="date" error={errors.dueAt?.message} {...form.register("dueAt")} />
        <div className="flex items-end sm:col-span-2"><Button type="submit" loading={formState.isSubmitting} fullWidth>Adicionar conta</Button></div>
      </form>

      <section className="mt-4 overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        {loading ? (
          <div className="p-4" aria-busy="true"><Skeleton /><Skeleton className="mt-2" /></div>
        ) : accounts.length === 0 ? (
          <EmptyState title="Sem contas lançadas" description="Registre a primeira conta para acompanhar o financeiro." />
        ) : (
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Contas a pagar e a receber</caption>
            <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Descrição</th>
                <th scope="col" className="px-4 py-3">Tipo</th>
                <th scope="col" className="px-4 py-3">Vencimento</th>
                <th scope="col" className="px-4 py-3">Valor</th>
                <th scope="col" className="px-4 py-3">Situação</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Ação</span></th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => (
                <tr key={account.id} className="border-t border-border">
                  <td className="px-4 py-3 font-semibold text-text">{account.description}</td>
                  <td className="px-4 py-3 text-muted">{account.kind === "receivable" ? "A receber" : "A pagar"}</td>
                  <td className="px-4 py-3 text-muted">{formatDate(account.dueAt)}</td>
                  <td className="px-4 py-3 text-text">{formatCents(account.amountCents)}</td>
                  <td className="px-4 py-3"><Badge tone={statusTone[account.status]}>{statusLabel[account.status]}</Badge></td>
                  <td className="px-4 py-3"><Button variant="ghost" size="sm" onClick={() => void toggle(account)}>{account.status === "paid" ? "Reabrir" : "Baixar"}</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
