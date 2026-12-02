"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { InputField, SelectField } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { Card, EmptyState, PageHeader, Skeleton, Tabs } from "@/components/ui/layout";
import { formatCents, parseCurrencyToCents } from "@/lib/format";
import { CreditCard, Package, CheckCircle, AlertTriangle, X } from "lucide-react";
import type { FinancialAccount } from "@/lib/types";

const accountSchema = z.object({
  description: z.string().min(2, "Descreva a conta."),
  kind: z.enum(["receivable", "payable"]),
  amount: z.string().refine((v) => parseCurrencyToCents(v) > 0, "Informe um valor maior que zero."),
  dueAt: z.string().min(1, "Informe a data de vencimento."),
  status: z.enum(["open", "paid", "overdue"]),
});

type AccountValues = z.infer<typeof accountSchema>;

export default function ContasPage() {
  const { store, revision } = useData();
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"receivable" | "payable">("receivable");
  const [message, setMessage] = useState("");
  const [showAccountForm, setShowAccountForm] = useState(false);

  const form = useForm<AccountValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: { description: "", kind: "receivable", amount: "", dueAt: "", status: "open" },
    mode: "onSubmit",
  });
  const { formState, register: registerField, reset } = form;
  const { errors, isSubmitting } = formState;

  useEffect(() => {
    let active = true;
    setLoading(true);
    store.listAccounts().then((accs) => {
      if (!active) return;
      setAccounts(accs);
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision]);

  async function addAccount(values: AccountValues) {
    setMessage("");
    try {
      await store.createAccount({
        description: values.description,
        kind: values.kind as "payable" | "receivable",
        amountCents: parseCurrencyToCents(values.amount),
        dueAt: values.dueAt,
        status: values.status as "open" | "paid" | "overdue",
      });
      reset({ description: "", kind: "receivable", amount: "", dueAt: "", status: "open" });
      setShowAccountForm(false);
      store.listAccounts().then(setAccounts);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar a conta.");
    }
  }

  async function setAccountStatus(id: string, status: "open" | "paid" | "overdue") {
    setMessage("");
    try {
      await store.setAccountStatus(id, status);
      store.listAccounts().then(setAccounts);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível atualizar o status.");
    }
  }

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  const accountsByKind = accounts.filter((a) => a.kind === activeTab);
  const totalByKind = accountsByKind.reduce((sum, a) => sum + a.amountCents, 0);
  const paidByKind = accountsByKind.filter((a) => a.status === "paid").reduce((sum, a) => sum + a.amountCents, 0);
  const pendingByKind = totalByKind - paidByKind;

  const kindLabel = activeTab === "receivable" ? "Contas a Receber" : "Contas a Pagar";
  const kindIcon = activeTab === "receivable" ? CreditCard : Package;

  return (
    <>
      <PageHeader
        eyebrow="Financeiro"
        title={kindLabel}
        description={activeTab === "receivable" ? "Contas que seus clientes devem pagar à oficina." : "Contas que a oficina deve pagar a fornecedores."}
        actions={
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => window.location.assign("/financeiro/caixa")}>
              Caixa
            </Button>
            <Button variant="primary" onClick={() => setShowAccountForm(true)}>
              Nova Conta
            </Button>
          </div>
        }
      />

      {message && (
        <p role="status" className="mb-4 rounded-md border border-success bg-success-surface px-3 py-2 text-sm text-success">
          {message}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-4 mb-6">
        <Card className="grid gap-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Total</p>
              <p className="text-xl font-bold text-text">{formatCents(totalByKind)}</p>
            </div>
            <CreditCard className="w-8 h-8 text-accent" />
          </div>
        </Card>
        <Card className="grid gap-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Pagas</p>
              <p className="text-xl font-bold text-success">{formatCents(paidByKind)}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-success" />
          </div>
        </Card>
        <Card className="grid gap-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Pendentes</p>
              <p className="text-xl font-bold text-warning">{formatCents(pendingByKind)}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-warning" />
          </div>
        </Card>
      </div>

      {showAccountForm && (
        <Card className="mb-6 max-w-md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-text">Nova Conta</h2>
            <Button variant="ghost" size="sm" onClick={() => setShowAccountForm(false)}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          <form onSubmit={form.handleSubmit(addAccount)} noValidate className="grid gap-4">
            <InputField label="Descrição" error={errors.description?.message} {...registerField("description")} />
            <SelectField label="Tipo" error={errors.kind?.message} {...registerField("kind")}>
              <option value="receivable">Contas a Receber</option>
              <option value="payable">Contas a Pagar</option>
            </SelectField>
            <InputField label="Valor" error={errors.amount?.message} {...registerField("amount")} />
            <InputField label="Vencimento" type="date" error={errors.dueAt?.message} {...registerField("dueAt")} />
            <SelectField label="Status" error={errors.status?.message} {...registerField("status")}>
              <option value="open">Em aberto</option>
              <option value="paid">Paga</option>
              <option value="overdue">Vencida</option>
            </SelectField>
            <div className="flex items-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setShowAccountForm(false)}>
                Cancelar
              </Button>
              <Button type="submit" loading={isSubmitting} className="w-full">
                Salvar Conta
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "receivable" | "payable")} items={[
        { id: "receivable", label: "Contas a Receber" },
        { id: "payable", label: "Contas a Pagar" },
      ]} />

      <div className="w-full min-w-0 overflow-hidden rounded-lg border border-card-border bg-card shadow-card">
        {accountsByKind.length === 0 ? (
          <div className="px-6 py-12 text-center"><EmptyState title="Nenhuma conta" description="Não há contas cadastradas nesta categoria." /></div>
        ) : (
          <>
            <div className="grid gap-3 p-3 md:hidden">
              {accountsByKind.map((acc) => (
                <article key={acc.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Descrição</p><p className="font-semibold text-text">{acc.description}</p></div>
                    <Badge tone={acc.status === "paid" ? "success" : acc.status === "overdue" ? "danger" : "warning"} label={acc.status === "paid" ? "Paga" : acc.status === "overdue" ? "Vencida" : "Em aberto"}>{acc.status === "paid" ? "Paga" : acc.status === "overdue" ? "Vencida" : "Em aberto"}</Badge>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Valor</dt><dd className="font-semibold text-text">{formatCents(acc.amountCents)}</dd></div>
                    <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Vencimento</dt><dd className="text-text-muted">{formatDate(acc.dueAt)}</dd></div>
                  </dl>
                  <Button variant="ghost" size="sm" className="w-full" onClick={() => setAccountStatus(acc.id, acc.status === "paid" ? "open" : "paid")}>{acc.status === "paid" ? "Reabrir" : "Pagar"}</Button>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] text-left text-sm">
                <caption className="sr-only">{kindLabel}</caption>
                <thead className="bg-surface-muted text-xs uppercase tracking-wider text-text-subtle">
                  <tr><th scope="col" className="px-6 py-4">Descrição</th><th scope="col" className="px-6 py-4">Valor</th><th scope="col" className="px-6 py-4">Vencimento</th><th scope="col" className="px-6 py-4">Status</th><th scope="col" className="px-6 py-4 text-right">Ações</th></tr>
                </thead>
                <tbody className="divide-y border-border/50">
                  {accountsByKind.map((acc) => (
                    <tr key={acc.id} className="hover:bg-surface-muted transition-colors duration-200">
                      <td className="px-6 py-4 font-semibold text-text">{acc.description}</td>
                      <td className="px-6 py-4 text-sm text-text font-semibold">{formatCents(acc.amountCents)}</td>
                      <td className="px-6 py-4 text-sm text-text-muted">{formatDate(acc.dueAt)}</td>
                      <td className="px-6 py-4 text-right"><Badge tone={acc.status === "paid" ? "success" : acc.status === "overdue" ? "danger" : "warning"} label={acc.status === "paid" ? "Paga" : acc.status === "overdue" ? "Vencida" : "Em aberto"}>{acc.status === "paid" ? "Paga" : acc.status === "overdue" ? "Vencida" : "Em aberto"}</Badge></td>
                      <td className="px-6 py-4 text-right"><Button variant="ghost" size="sm" onClick={() => setAccountStatus(acc.id, acc.status === "paid" ? "open" : "paid")}>{acc.status === "paid" ? "Reabrir" : "Pagar"}</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function formatDate(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(date);
}