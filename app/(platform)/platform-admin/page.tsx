"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Building2,
  Users,
  CreditCard,
  CheckCircle,
  XCircle,
  PauseCircle,
  Trash2,
  Plus,
} from "lucide-react";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { InputField, SelectField } from "@/components/ui/field";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { formatCents } from "@/lib/format";
import type { Address, Organization, OrganizationStatus, PlanType } from "@/lib/types";

const statusConfig: Record<OrganizationStatus, { label: string; tone: string; icon: any }> = {
  active: { label: "Ativa", tone: "success", icon: CheckCircle },
  suspended: { label: "Suspensa", tone: "danger", icon: XCircle },
  trial: { label: "Trial", tone: "warning", icon: PauseCircle },
} as const;

/** Planos legados continuam legíveis depois da migração. */
const planDetails: Record<string, { label: string; priceCents: number }> = {
  starter: { label: "Starter", priceCents: 9900 },
  basic: { label: "Basic", priceCents: 19900 },
  professional: { label: "Professional", priceCents: 29900 },
  pro: { label: "Pro", priceCents: 29900 },
  enterprise: { label: "Enterprise", priceCents: 79900 },
  trial: { label: "Trial", priceCents: 0 },
} as const;

const orgSchema = z.object({
  name: z.string().min(3, "Informe o nome da oficina."),
  email: z.string().email("Informe um e-mail válido."),
  phone: z.string(),
  document: z.string(),
  plan: z.enum(["starter", "professional", "enterprise"]),
  planStatus: z.enum(["active", "past_due", "canceled", "trial"]),
  status: z.enum(["active", "suspended", "trial"]),
});

type OrgValues = z.infer<typeof orgSchema>;

const defaults: OrgValues = {
  name: "",
  email: "",
  phone: "",
  document: "",
  plan: "starter",
  planStatus: "active",
  status: "active",
};

const emptyAddress: Address = {
  cep: "",
  street: "",
  number: "",
  complement: "",
  district: "",
  city: "",
  state: "",
  ibge: "",
};

export default function PlatformAdminPage() {
  const { store, revision } = useData();
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "danger">("success");
  const [openModal, setOpenModal] = useState(false);
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [deletingOrg, setDeletingOrg] = useState<Organization | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const form = useForm<OrgValues>({
    resolver: zodResolver(orgSchema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { errors, isSubmitting } = form.formState;

  function notify(text: string, tone: "success" | "danger" = "success") {
    setMessage(text);
    setMessageTone(tone);
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    store
      .listOrganizations()
      .then((found) => {
        if (!active) return;
        setOrgs(found);
        setLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        notify(error instanceof Error ? error.message : "Não foi possível carregar as organizações.", "danger");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [store, revision]);

  useEffect(() => {
    if (!openModal) return;
    form.reset(
      editingOrg
        ? {
            name: editingOrg.name,
            email: editingOrg.email,
            phone: editingOrg.phone ?? "",
            document: editingOrg.document ?? "",
            plan: planDetails[editingOrg.plan] ? (editingOrg.plan as OrgValues["plan"]) : "starter",
            planStatus: editingOrg.planStatus,
            status: editingOrg.status,
          }
        : defaults,
    );
  }, [editingOrg, openModal, form]);

  const totalOrgs = orgs.length;
  const activeOrgs = orgs.filter((o) => o.status === "active").length;
  const mrr = orgs
    .filter((o) => o.planStatus === "active" || o.planStatus === "trial")
    .reduce((sum, o) => sum + (planDetails[o.plan]?.priceCents ?? 0), 0);

  async function toggleStatus(org: Organization, newStatus: OrganizationStatus) {
    setActionLoading(org.id);
    setMessage("");
    try {
      const updated = await store.updateOrganizationStatus(org.id, newStatus);
      setOrgs((prev) => prev.map((o) => (o.id === org.id ? updated : o)));
      notify(`Organização ${newStatus === "active" ? "reativada" : "atualizada"} com sucesso.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Não foi possível alterar o status.", "danger");
    } finally {
      setActionLoading(null);
    }
  }

  async function setPlan(org: Organization, plan: PlanType, planStatus: OrgValues["planStatus"]) {
    setActionLoading(org.id);
    setMessage("");
    try {
      const updated = await store.setOrganizationPlan(org.id, plan, planStatus);
      setOrgs((prev) => prev.map((o) => (o.id === org.id ? updated : o)));
      notify(`Plano da organização atualizado para ${planDetails[plan]?.label ?? plan}.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Não foi possível alterar o plano.", "danger");
    } finally {
      setActionLoading(null);
    }
  }

  function openDelete(org: Organization) {
    setDeletingOrg(org);
    setDeleteConfirmName("");
    setMessage("");
  }

  async function deleteOrg() {
    const org = deletingOrg;
    if (!org) return;
    if (deleteConfirmName.trim() !== org.name.trim()) {
      notify("O nome digitado não confere. A exclusão foi cancelada.", "danger");
      return;
    }
    setActionLoading(org.id);
    setMessage("");
    try {
      await store.deleteOrganization(org.id);
      setOrgs((prev) => prev.filter((o) => o.id !== org.id));
      setDeletingOrg(null);
      setDeleteConfirmName("");
      notify("Organização excluída.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Não foi possível excluir a organização.", "danger");
    } finally {
      setActionLoading(null);
    }
  }

  const saveOrg = form.handleSubmit(async (values) => {
    setMessage("");
    try {
      if (editingOrg) {
        setActionLoading(editingOrg.id);
        let updated = editingOrg;
        if (values.status !== editingOrg.status) {
          updated = await store.updateOrganizationStatus(editingOrg.id, values.status);
        }
        if (values.plan !== editingOrg.plan || values.planStatus !== editingOrg.planStatus) {
          updated = await store.setOrganizationPlan(editingOrg.id, values.plan, values.planStatus);
        }
        setOrgs((prev) => prev.map((o) => (o.id === editingOrg.id ? updated : o)));
        notify("Organização atualizada.");
      } else {
        setActionLoading("nova");
        const created = await store.createOrganization({
          name: values.name,
          email: values.email,
          phone: values.phone,
          document: values.document,
          website: "",
          address: emptyAddress,
          logo: "",
          plan: values.plan,
          planStatus: values.planStatus,
        });
        const finalOrg =
          values.status === created.status
            ? created
            : await store.updateOrganizationStatus(created.id, values.status);
        setOrgs((prev) => [finalOrg, ...prev]);
        notify("Oficina criada na plataforma.");
      }
      setOpenModal(false);
      setEditingOrg(null);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Não foi possível salvar a organização.", "danger");
    } finally {
      setActionLoading(null);
    }
  });

  function openCreate() {
    setEditingOrg(null);
    form.reset(defaults);
    setOpenModal(true);
  }

  function openEdit(org: Organization) {
    setEditingOrg(org);
    setOpenModal(true);
  }

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  return (
    <>
      <PageHeader
        eyebrow="Super Admin"
        title="Gerenciamento de Organizações"
        description="Visualize e gerencie todas as oficinas da plataforma."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4 mr-1" /> Nova Oficina
          </Button>
        }
      />

      {message && (
        <p
          role="status"
          className={`mb-4 rounded-md border px-3 py-2 text-sm ${
            messageTone === "danger"
              ? "border-danger bg-danger-surface text-danger"
              : "border-success bg-success-surface text-success"
          }`}
        >
          {message}
        </p>
      )}

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Organizações cadastradas na plataforma</caption>
          <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="px-4 py-3">Organização</th>
              <th scope="col" className="px-4 py-3">Contato</th>
              <th scope="col" className="px-4 py-3">Plano</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-4 py-3 text-right">MRR</th>
              <th scope="col" className="px-4 py-3">Criada em</th>
              <th scope="col" className="px-4 py-3"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            {orgs.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <EmptyState title="Nenhuma organização" description="As oficinas cadastradas aparecerão aqui." />
                </td>
              </tr>
            ) : (
              orgs.map((org) => {
                const s = statusConfig[org.status];
                const p = planDetails[org.plan] ?? planDetails.starter;
                return (
                  <tr key={org.id} className="border-t border-border hover:bg-surface-muted">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span aria-hidden="true" className="flex h-input-sm w-input-sm items-center justify-center rounded-pill bg-accent-surface text-xs font-semibold text-accent">
                          {org.name.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <span className="block font-semibold text-text">{org.name}</span>
                          <span className="block text-xs text-muted">{org.document}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      <span className="block">{org.email}</span>
                      <span className="block text-xs">{org.phone}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="accent" label={p.label}>{p.label}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={s.tone} label={s.label}>{s.label}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-text">
                      {formatCents(p.priceCents)}
                    </td>
                    <td className="px-4 py-3 text-muted">{formatDate(org.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleStatus(org, org.status === "active" ? "suspended" : "active")}
                          disabled={actionLoading === org.id}
                          aria-label={org.status === "active" ? "Suspender organização" : "Reativar organização"}
                        >
                          {actionLoading === org.id ? (
                            <span className="h-4 w-4 animate-spin border-2 border-current border-r-transparent rounded-full" />
                          ) : org.status === "active" ? (
                            <PauseCircle className="h-4 w-4 text-warning" />
                          ) : (
                            <CheckCircle className="h-4 w-4 text-success" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(org)}
                          disabled={actionLoading === org.id}
                          aria-label="Alterar plano"
                        >
                          <CreditCard className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDelete(org)}
                          disabled={actionLoading === org.id}
                          aria-label="Excluir organização"
                        >
                          <Trash2 className="h-4 w-4 text-danger" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-4">
        <MetricCard label="Total de Organizações" value={String(totalOrgs)} icon={Building2} tone="accent" />
        <MetricCard label="Ativas" value={String(activeOrgs)} icon={CheckCircle} tone="success" />
        <MetricCard
          label="Suspensas / Trials"
          value={String(orgs.filter((o) => o.status !== "active").length)}
          icon={PauseCircle}
          tone="warning"
        />
        <MetricCard label="MRR Total" value={`${formatCents(mrr)}/mês`} icon={CreditCard} tone="accent" />
      </div>

      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            aria-describedby="dialog-description"
            className="max-w-md w-full rounded-lg bg-surface shadow-pop border border-card-border p-6"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="grid gap-1">
                <h2 id="dialog-title" className="text-lg font-bold text-text">
                  {editingOrg ? "Editar Oficina" : "Nova Oficina"}
                </h2>
                <p id="dialog-description" className="text-sm text-text-muted">
                  {editingOrg
                    ? "Altere o plano e o status desta oficina."
                    : "Cadastre uma nova oficina na plataforma."}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setOpenModal(false)}>
                Fechar
              </Button>
            </div>
            <form className="space-y-4" method="post" action="/platform-admin" onSubmit={saveOrg} noValidate>
              <InputField
                label="Nome da Oficina"
                error={errors.name?.message}
                readOnly={Boolean(editingOrg)}
                {...form.register("name")}
              />
              <InputField
                label="E-mail"
                type="email"
                error={errors.email?.message}
                readOnly={Boolean(editingOrg)}
                {...form.register("email")}
              />
              <InputField
                label="Telefone"
                error={errors.phone?.message}
                readOnly={Boolean(editingOrg)}
                {...form.register("phone")}
              />
              <InputField
                label="CNPJ / CPF"
                error={errors.document?.message}
                readOnly={Boolean(editingOrg)}
                {...form.register("document")}
              />
              <SelectField label="Plano" error={errors.plan?.message} {...form.register("plan")}>
                <option value="starter">Starter — R$ 99,00/mês</option>
                <option value="professional">Professional — R$ 299,00/mês</option>
                <option value="enterprise">Enterprise — R$ 799,00/mês</option>
              </SelectField>
              <SelectField label="Status do plano" error={errors.planStatus?.message} {...form.register("planStatus")}>
                <option value="active">Ativo</option>
                <option value="past_due">Vencido</option>
                <option value="canceled">Cancelado</option>
                <option value="trial">Trial</option>
              </SelectField>
              <SelectField label="Status da oficina" error={errors.status?.message} {...form.register("status")}>
                <option value="active">Ativa</option>
                <option value="suspended">Suspensa</option>
                <option value="trial">Trial</option>
              </SelectField>
              <div className="flex items-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setOpenModal(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  loading={isSubmitting || actionLoading !== null}
                >
                  Salvar Oficina
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            className="max-w-md w-full rounded-lg bg-surface shadow-pop border border-card-border p-6"
          >
            <div className="grid gap-2">
              <h2 id="delete-dialog-title" className="text-lg font-bold text-text">Excluir oficina</h2>
              <p className="text-sm text-text-muted">
                A exclusão é <strong>definitiva</strong> e apaga oficina, equipe e dados. Para suspender temporariamente, use o botão de pausa na lista.
              </p>
              <p className="text-sm text-text">
                Digite <strong className="font-mono">{deletingOrg.name}</strong> para confirmar:
              </p>
            </div>
            <div className="mt-4 grid gap-4">
              <InputField
                label="Nome da oficina"
                value={deleteConfirmName}
                onChange={(event) => setDeleteConfirmName(event.target.value)}
                autoComplete="off"
              />
              <div className="flex gap-3">
                <Button variant="secondary" onClick={() => setDeletingOrg(null)}>Cancelar</Button>
                <Button
                  variant="primary"
                  loading={actionLoading === deletingOrg.id}
                  onClick={() => void deleteOrg()}
                >
                  Excluir definitivamente
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: any;
  tone: string;
}) {
  const tones: Record<string, string> = {
    success: "text-success",
    warning: "text-warning",
    accent: "text-accent",
  };
  return (
    <Card className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted">{label}</span>
        <Icon aria-hidden="true" className={`h-8 w-8 ${tones[tone] ?? tones.accent}`} />
      </div>
      <p className="text-2xl font-bold text-text">{value}</p>
    </Card>
  );
}

function Badge({ tone = "neutral", children, label }: { tone?: string; children: React.ReactNode; label?: string }) {
  const tones: Record<string, string> = {
    success: "bg-success-surface text-success",
    warning: "bg-warning-surface text-warning",
    danger: "bg-danger-surface text-danger",
    info: "bg-info-surface text-info",
    neutral: "bg-surface-muted text-text-muted",
    accent: "bg-accent-surface text-accent",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`} aria-label={label}>
      {children}
    </span>
  );
}

function formatDate(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(date);
}
