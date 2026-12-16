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
import { CreditCard, Package, CheckCircle, AlertTriangle, Check, X } from "lucide-react";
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
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [showNewAccount, setShowNewAccount] = useState(false);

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
      setShowNewAccount(false);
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

  async function bulkSetStatus(status: "open" | "paid") {
    setMessage("");
    setBulkLoading(true);
    try {
      await Promise.all(
        Array.from(selectedIds).map((id) => store.setAccountStatus(id, status)),
      );
      setSelectedIds(new Set());
      store.listAccounts().then(setAccounts);
      setMessage(status === "paid" ? "Contas pagas com sucesso." : "Contas reabertas com sucesso.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível concluir a operação.");
    } finally {
      setBulkLoading(false);
    }
  }

  function toggleSelection(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    const allIds = accountsByKind.map((a) => a.id);
    const allSelected = allIds.every((id) => selectedIds.has(id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(allIds));
    }
  }

  const accountsByKind = accounts.filter((a) => a.kind === activeTab);
  const totalByKind = accountsByKind.reduce((sum, a) => sum + a.amountCents, 0);
  const paidByKind = accountsByKind.filter((a) => a.status === "paid").reduce((sum, a) => sum + a.amountCents, 0);
  const pendingByKind = totalByKind - paidByKind;

  const selectedAccounts = accountsByKind.filter((a) => selectedIds.has(a.id));
  const selectedTotal = selectedAccounts.reduce((sum, a) => sum + a.amountCents, 0);

  const kindLabel = activeTab === "receivable" ? "Contas a Receber" : "Contas a Pagar";
  const kindIcon = activeTab === "receivable" ? CreditCard : Package;

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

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
            <Button variant="primary" onClick={() => setShowNewAccount(true)}>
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

      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Total</p>
              <p className="text-xl font-bold text-text">{formatCents(totalByKind)}</p>
            </div>
            <CreditCard className="w-8 h-8 text-accent" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Pagas</p>
              <p className="text-xl font-bold text-success">{formatCents(paidByKind)}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-success" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Pendentes</p>
              <p className="text-xl font-bold text-warning">{formatCents(pendingByKind)}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-warning" />
          </div>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "receivable" | "payable")} items={[
        { id: "receivable", label: "Contas a Receber" },
        { id: "payable", label: "Contas a Pagar" },
      ]} />

      {/* Barra de ação em lote */}
      {selectedAccounts.length > 0 && (
        <div className="mb-4 bg-accent-surface/10 border border-accent/30 rounded-lg p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">
                {selectedAccounts.length} conta{selectedAccounts.length !== 1 ? "s" : ""} selecionada{selectedAccounts.length !== 1 ? "s" : ""}
              </p>
              <p className="text-sm font-bold text-text">{formatCents(selectedTotal)}</p>
            </div>
            <div className="flex items-center gap-2">
              {activeTab === "receivable" ? (
                <Button
                  variant="secondary"
                  onClick={() => bulkSetStatus("paid")}
                  loading={bulkLoading}
                  disabled={bulkLoading}
                  className="flex-1 bg-success text-on-success hover:bg-success/90"
                >
                  Marcar como Pagas
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => bulkSetStatus("paid")}
                  loading={bulkLoading}
                  disabled={bulkLoading}
                  className="flex-1 bg-accent text-on-accent hover:bg-accent/90"
                >
                  Baixar Selecionadas
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds(new Set())}
                className="text-accent hover:bg-accent-surface"
              >
                <X className="w-4 h-4" /> Limpar seleção
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="w-full min-w-0 overflow-hidden rounded-xl border border-card-border bg-card shadow-card">
        {accountsByKind.length === 0 ? (
          <div className="px-6 py-12 text-center"><EmptyState title="Nenhuma conta" description="Não há contas cadastradas nesta categoria." /></div>
        ) : (
          <>
            <div className="grid gap-3 p-3 md:hidden">
              {accountsByKind.map((acc) => {
                const isSelected = selectedIds.has(acc.id);
                return (
                  <article key={acc.id} className={`grid gap-3 rounded-lg border border-border p-4 shadow-sm ${isSelected ? "bg-accent-surface/30" : "bg-surface"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <label className="flex items-start gap-2 min-w-0">
                        <input type="checkbox" checked={isSelected} onChange={() => toggleSelection(acc.id)} className="mt-1 w-4 h-4 rounded border border-border-input text-accent focus:ring-accent" />
                        <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Descrição</p><p className="font-semibold text-text">{acc.description}</p></div>
                      </label>
                      <Badge tone={acc.status === "paid" ? "success" : acc.status === "overdue" ? "danger" : "warning"} label={acc.status === "paid" ? "Paga" : acc.status === "overdue" ? "Vencida" : "Em aberto"}>{acc.status === "paid" ? "Paga" : acc.status === "overdue" ? "Vencida" : "Em aberto"}</Badge>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Valor</dt><dd className="font-semibold text-text">{formatCents(acc.amountCents)}</dd></div><div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Vencimento</dt><dd className="text-text-muted">{formatDate(acc.dueAt)}</dd></div></dl>
                    <Button variant="ghost" size="sm" className="w-full" onClick={() => setAccountStatus(acc.id, acc.status === "paid" ? "open" : "paid")}>{acc.status === "paid" ? "Reabrir" : "Pagar"}</Button>
                  </article>
                );
              })}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left text-sm">
                <caption className="sr-only">{kindLabel}</caption>
                <thead className="bg-surface-muted text-xs uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">
                  <tr>
                    <th scope="col" className="px-6 py-3"><input type="checkbox" checked={accountsByKind.length > 0 && accountsByKind.every((a) => selectedIds.has(a.id))} onChange={toggleSelectAll} className="w-4 h-4 rounded border border-border-input text-accent focus:ring-accent" /></th>
                    <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Descrição</th>
                    <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0 text-right">Valor</th>
                    <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Vencimento</th>
                    <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Status</th>
                    <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-border/50">
                  {accountsByKind.map((acc) => {
                    const isSelected = selectedIds.has(acc.id);
                    return (
                      <tr key={acc.id} className={`transition-colors duration-200 ${isSelected ? "bg-accent-surface/50" : "hover:bg-surface-muted"}`}>
                        <td className="px-6 py-4"><input type="checkbox" checked={isSelected} onChange={() => toggleSelection(acc.id)} className="w-4 h-4 rounded border border-border-input text-accent focus:ring-accent" /></td>
                        <td className="px-6 py-4 font-semibold text-text">{acc.description}</td>
                        <td className="px-6 py-4 text-sm text-text font-semibold text-right">{formatCents(acc.amountCents)}</td>
                        <td className="px-6 py-4 text-sm text-text-muted">{formatDate(acc.dueAt)}</td>
                        <td className="px-6 py-4 text-right"><Badge tone={acc.status === "paid" ? "success" : acc.status === "overdue" ? "danger" : "warning"} label={acc.status === "paid" ? "Paga" : acc.status === "overdue" ? "Vencida" : "Em aberto"}>{acc.status === "paid" ? "Paga" : acc.status === "overdue" ? "Vencida" : "Em aberto"}</Badge></td>
                        <td className="px-6 py-4 text-right"><Button variant="ghost" size="sm" onClick={() => setAccountStatus(acc.id, acc.status === "paid" ? "open" : "paid")}>{acc.status === "paid" ? "Reabrir" : "Pagar"}</Button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {showNewAccount && (
      <div id="new-account-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4">
        <div className="max-w-lg w-full rounded-lg bg-surface shadow-pop border border-card-border p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="grid gap-1">
              <h2 id="dialog-title" className="text-lg font-bold text-text">Nova Conta</h2>
              <p id="dialog-description" className="text-sm text-text-muted">Cadastre uma conta a pagar ou receber.</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setShowNewAccount(false)}>
              Fechar
            </Button>
          </div>
          <form onSubmit={form.handleSubmit(addAccount)} noValidate className="space-y-4">
            <InputField label="Descrição" error={errors.description?.message} {...registerField("description")} />
            <SelectField label="Tipo" error={errors.kind?.message} {...registerField("kind")}>
              <option value="receivable">Receber</option>
              <option value="payable">Pagar</option>
            </SelectField>
            <InputField label="Valor (R$)" error={errors.amount?.message} {...registerField("amount")} />
            <InputField label="Data de Vencimento" type="date" error={errors.dueAt?.message} {...registerField("dueAt")} />
            <SelectField label="Status" error={errors.status?.message} {...registerField("status")}>
              <option value="open">Em Aberto</option>
              <option value="paid">Paga</option>
              <option value="overdue">Vencida</option>
            </SelectField>
            <div className="flex items-end gap-3 pt-4">
              <Button type="button" variant="secondary" onClick={() => setShowNewAccount(false)}>
                Cancelar
              </Button>
              <Button type="submit" loading={isSubmitting} className="w-full">
                Salvar Conta
              </Button>
            </div>
          </form>
        </div>
      </div>
      )}
    </>
  );
}

function formatDate(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(date);
}