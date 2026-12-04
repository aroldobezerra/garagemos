"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ChevronDown, Eye, EyeOff, Shield, ToggleLeft, ToggleRight, UserPlus, Users, Wrench } from "lucide-react";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { InputField, SelectField } from "@/components/ui/field";
import { IconTile } from "@/components/ui/icon-tile";
import { Card, PageHeader, Skeleton } from "@/components/ui/layout";
import { cn, initials } from "@/lib/format";
import { ACCESS_MODULES, resolveModuleAccess, roleAllowsModule, type ModuleId } from "@/lib/modules";
import { generateInitialPassword, passwordSchema } from "@/lib/password";
import type { Member, Role } from "@/lib/types";

const memberSchema = z.object({
  name: z.string().min(2, "Informe o nome do membro."),
  email: z.string().email("Informe um e-mail válido."),
  role: z.enum(["manager", "attendant", "technician"]),
  password: passwordSchema,
});

type MemberValues = z.infer<typeof memberSchema>;
const defaults: MemberValues = { name: "", email: "", role: "manager", password: "" };

function MetricCard({ label, value, icon, tone, loading }: { label: string; value: string; icon: any; tone: "accent" | "success" | "warning"; loading: boolean }) {
  return (
    <Card key={label} className="grid gap-3 transition-transform duration-base ease-brand hover:-translate-y-0.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted">{label}</span>
        <IconTile icon={icon} tone={tone} className="h-input-sm w-input-sm rounded-sm" />
      </div>
      <p className="truncate text-lg font-bold text-text">{loading ? "—" : value}</p>
    </Card>
  );
}

export default function AdminPage() {
  const { store, session, revision, refresh } = useData();
  const [team, setTeam] = useState<Member[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [expandedAccess, setExpandedAccess] = useState<string | null>(null);
  const [moduleDrafts, setModuleDrafts] = useState<Record<string, Record<string, boolean>>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [resettingPassword, setResettingPassword] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [tempPasswordMemberId, setTempPasswordMemberId] = useState<string | null>(null);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const form = useForm<MemberValues>({
    resolver: zodResolver(memberSchema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { errors, isSubmitting } = form.formState;
  const password = useWatch({ control: form.control, name: "password" });
  useEffect(() => { setCopied(false); }, [password]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    store.listTeamAll()
      .then((members) => {
        if (!active) return;
        setTeam(members);
        setModuleDrafts(Object.fromEntries(members.map((member) => [
          member.id,
          resolveModuleAccess(member.role, member.moduleAccess),
        ])));
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setMessage("Não foi possível carregar os dados da equipe.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [store, revision]);

  if (!session) return null;

  if (session.member.role !== "owner") {
    return (
      <>
        <PageHeader eyebrow="Administração" title="Acesso restrito" description="Somente o dono da oficina abre o painel administrativo." />
        <Card className="grid gap-3">
          <div className="flex items-start gap-3">
            <IconTile icon={Shield} tone="warning" />
            <div className="grid gap-1">
              <h2 className="text-sm font-semibold text-text">Você não tem permissão de administrador</h2>
              <p className="text-xs text-muted">Peça ao dono da oficina para alterar seu perfil.</p>
            </div>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex h-input-md w-fit items-center rounded-sm border border-border-input bg-surface px-4 text-sm font-semibold text-text hover:bg-surface-muted"
          >
            Voltar ao painel
          </Link>
        </Card>
      </>
    );
  }

  const accessFor = (member: Member) =>
    moduleDrafts[member.id] ?? resolveModuleAccess(member.role, member.moduleAccess);

  async function addMember(values: MemberValues) {
    setMessage("");
    try {
      await store.addMember(values);
      form.reset(defaults);
      refresh();
      setMessage("Membro criado. Entregue a senha inicial ao membro; ele precisará trocá-la no primeiro acesso.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível criar o membro.");
    }
  }

  function openEdit(member: Member) {
    setMessage("");
    setEditingMember(member);
    setEditName(member.name);
    setEditEmail(member.email);
  }

  async function saveEdit() {
    if (!editingMember) return;
    if (editName.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail.trim())) {
      setMessage("Informe um nome e um e-mail válidos.");
      return;
    }
    setSavingEdit(true);
    setMessage("");
    try {
      await store.updateMember(editingMember.id, { name: editName.trim(), email: editEmail.trim().toLowerCase() });
      setEditingMember(null);
      refresh();
      setMessage(`Dados de ${editName.trim()} atualizados.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar os dados do membro.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function changeRole(member: Member, role: Role) {
    setMessage("");
    try {
      await store.setMemberRole(member.id, role);
      refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível alterar o perfil.");
    }
  }

  async function toggleActive(member: Member) {
    setMessage("");
    try {
      await store.setMemberActive(member.id, !member.active);
      refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível alterar o acesso.");
    }
  }

  async function resendInvite(member: Member) {
    setMessage("");
    try {
      await store.setMemberActive(member.id, true);
      refresh();
      setMessage(`Convite reenviado para ${member.name}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível reenviar o convite.");
    }
  }

  async function cancelInvite(member: Member) {
    setMessage("");
    try {
      await store.removeMember(member.id);
      refresh();
      setMessage(`Convite de ${member.name} cancelado.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível cancelar o convite.");
    }
  }

  async function resetPassword(member: Member) {
    if (member.role === "owner") {
      setMessage("O dono da oficina não pode ter a senha redefinida.");
      return;
    }
    setResettingPassword(member.id);
    try {
      const result = await store.resetMemberPassword(member.id);
      setTempPassword(result.temporaryPassword);
      setTempPasswordMemberId(member.id);
      setMessage(`Nova senha de ${member.name}: ${result.temporaryPassword}. Informe ao membro; ele deverá trocá-la no próximo acesso.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível redefinir a senha.");
    } finally {
      setResettingPassword(null);
    }
  }

  function toggleModule(member: Member, moduleId: ModuleId) {
    if (!roleAllowsModule(member.role, moduleId)) return;
    setModuleDrafts((previous) => ({
      ...previous,
      [member.id]: { ...accessFor(member), [moduleId]: !accessFor(member)[moduleId] },
    }));
  }

  async function saveAccess(member: Member) {
    setMessage("");
    try {
      await store.setMemberModuleAccess(member.id, accessFor(member));
      refresh();
      setMessage(`Módulos de ${member.name} atualizados.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar os módulos.");
    }
  }

  const activeCount = team.filter((member) => member.active).length;
  const pendingMembers = team.filter((member) => !member.active);
  const mechanics = team.filter((member) => member.role === "technician").length;
  const managers = team.filter((member) => member.role === "manager").length;
  const metrics = [
    { label: "Mecânicos / gerentes", value: `${mechanics}/${managers}`, icon: Wrench, tone: "accent" },
    { label: "Perfis ativos", value: `${activeCount}/${team.length}`, icon: Users, tone: "success" },
    { label: "Convites pendentes", value: String(pendingMembers.length), icon: UserPlus, tone: "warning" },
  ] as const;

  return (
    <>
      <PageHeader
        eyebrow="Administração"
        title="Equipe e acessos"
        description="Convites, perfis e os módulos que cada pessoa pode ver."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {metrics.map((metric) => (
          <MetricCard
            key={metric.label}
            label={metric.label}
            value={loading ? "—" : metric.value}
            icon={metric.icon}
            tone={metric.tone}
            loading={loading}
          />
        ))}
      </div>

      {message ? (
        <p role="status" className="mt-4 rounded-md border border-border bg-surface-muted px-3 py-2 text-sm text-muted">
          {message}
        </p>
      ) : null}

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,62fr)_minmax(0,38fr)]">
        <Card className="grid gap-4">
          <div className="grid gap-1">
            <h2 className="text-sm font-semibold text-text">Equipe e permissões</h2>
            <p className="text-xs text-muted">Gestores podem administrar listas; mecânicos apenas atendem ordens.</p>
          </div>
          {loading ? (
            <div aria-busy="true"><Skeleton /><Skeleton className="mt-2" /></div>
          ) : (
            <ul className="grid gap-2">
              {team.map((member) => {
                const isOwner = member.role === "owner";
                const expanded = expandedAccess === member.id;
                const access = accessFor(member);
                const allowedCount = ACCESS_MODULES.filter(
                  (module) => roleAllowsModule(member.role, module.id) && access[module.id] !== false,
                ).length;
                return (
                  <li key={member.id} className="grid gap-2 rounded-sm border border-border px-3 py-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center min-w-0">
                    <div className="flex min-w-0 items-center gap-3">
                      <span aria-hidden="true" className="flex h-input-sm w-input-sm shrink-0 items-center justify-center rounded-pill bg-accent-surface text-xs font-semibold text-accent">
                        {initials(member.name)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm text-text">{member.name}</span>
                        <span className="block truncate text-xs text-muted">{member.email}</span>
                      </span>
                    </div>
                    <SelectField
                      label="Perfil"
                      labelHidden
                      fieldClassName="w-full sm:w-48"
                      value={member.role}
                      onChange={(event) => void changeRole(member, event.target.value as Role)}
                    >
                      <option value="manager">Gerente</option>
                      <option value="attendant">Atendente</option>
                      <option value="technician">Mecânico</option>
                    </SelectField>
                    <div className="flex items-center gap-2">
                      <Badge tone={member.active ? "success" : "muted"} label={member.active ? "Ativo" : "Inativo"}>{member.active ? "Ativo" : "Inativo"}</Badge>
                      <span title={isOwner ? "O dono da oficina não pode ser desativado." : undefined} className="inline-flex">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isOwner}
                          onClick={() => void toggleActive(member)}
                        >
                          {member.active ? "Desativar" : "Ativar"}
                        </Button>
                      </span>
                      {isOwner && <span className="sr-only">O dono da oficina não pode ser desativado.</span>}
                      {!isOwner && (
                        <div className="flex items-center gap-2">
                          <Button variant="outline" size="sm" onClick={() => openEdit(member)}>
                            Editar
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={resettingPassword === member.id}
                            onClick={() => void resetPassword(member)}
                          >
                            {resettingPassword === member.id ? "Redefinindo..." : "Nova senha"}
                          </Button>
                          {tempPassword && tempPasswordMemberId === member.id && (
                            <div className="flex items-center gap-2 bg-accent-surface rounded-lg px-2 py-1 text-xs text-accent border border-accent">
                              <span className="font-mono text-[10px]">{tempPassword}</span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={async () => {
                                  await navigator.clipboard.writeText(tempPassword);
                                  setCopied(true);
                                }}
                              >
                                Copiar
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="sm:col-span-3 border-t border-border/60 pt-2">
                      <button
                        type="button"
                        className="flex w-full items-center justify-between rounded-sm px-1 py-1 text-xs font-medium text-muted hover:text-text"
                        aria-expanded={expanded}
                        onClick={() => setExpandedAccess(expanded ? null : member.id)}
                      >
                        <span>
                          {isOwner
                            ? "Acesso total a todos os módulos"
                            : `Módulos liberados · ${allowedCount}/${ACCESS_MODULES.length}`}
                        </span>
                        {isOwner ? null : (
                          <ChevronDown aria-hidden="true" className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")} />
                        )}
                      </button>
                      {expanded && !isOwner ? (
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {ACCESS_MODULES.map((module) => {
                            const allowed = roleAllowsModule(member.role, module.id);
                            const enabled = allowed && access[module.id] !== false;
                            return (
                              <button
                                key={module.id}
                                type="button"
                                aria-pressed={enabled}
                                disabled={!allowed}
                                title={allowed ? undefined : "Não disponível para este perfil"}
                                onClick={() => toggleModule(member, module.id)}
                                className="flex items-center gap-2 rounded-sm px-1 py-1 text-left text-xs text-text disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {enabled ? (
                                  <ToggleRight className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                                ) : (
                                  <ToggleLeft className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                                )}
                                {module.label}
                              </button>
                            );
                          })}
                          <Button
                            variant="secondary"
                            size="sm"
                            className="w-fit"
                            onClick={() => void saveAccess(member)}
                          >
                            Salvar acesso
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
              </ul>
            )}
          {!loading && pendingMembers.length > 0 && (
            <div className="grid gap-2 rounded-md border border-warning bg-warning-surface p-3">
              <div className="flex items-center gap-2">
                <UserPlus aria-hidden="true" className="h-4 w-4 text-warning" />
                <h3 className="text-xs font-semibold text-text">Convites pendentes</h3>
              </div>
              <ul className="grid gap-2">
                {pendingMembers.map((member) => (
                  <li key={member.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-text">{member.name}</span>
                      <span className="block truncate text-muted">{member.email}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Button variant="secondary" size="sm" onClick={() => void resendInvite(member)}>
                        Reenviar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Cancelar convite de ${member.name}`}
                        onClick={() => void cancelInvite(member)}
                      >
                        Cancelar
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card className="grid content-start gap-4">
          <div className="grid gap-1">
            <h2 className="text-sm font-semibold text-text">Criar membro</h2>
            <p className="text-xs text-muted">
              A senha inicial é temporária: o membro será obrigado a trocá-la no primeiro acesso.
            </p>
          </div>
          <form id="membro-form" className="grid gap-4" method="post" onSubmit={form.handleSubmit(addMember)} noValidate>
            <InputField label="Nome" error={errors.name?.message} {...form.register("name")} />
            <InputField label="E-mail" type="email" error={errors.email?.message} {...form.register("email")} />
            <SelectField label="Perfil" error={errors.role?.message} {...form.register("role")}>
              <option value="manager">Gerente</option>
              <option value="attendant">Atendente</option>
              <option value="technician">Mecânico</option>
            </SelectField>
            <InputField
              label="Senha inicial"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              hint="Pelo menos 8 caracteres, com letra e número."
              error={errors.password?.message}
              {...form.register("password")}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  form.setValue("password", generateInitialPassword(), { shouldDirty: true, shouldValidate: true });
                  setCopied(false);
                }}
              >
                Gerar senha
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={async () => {
                  const value = form.getValues("password");
                  if (!value) return;
                  try {
                    await navigator.clipboard.writeText(value);
                    setCopied(true);
                  } catch {
                    setMessage("Não foi possível copiar. Selecione a senha e copie manualmente.");
                  }
                }}
              >
                Copiar senha
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}
                {showPassword ? "Ocultar senha" : "Mostrar senha"}
              </Button>
            </div>
            {copied ? <p role="status" className="text-xs text-success">Senha copiada. Entregue-a fora do sistema.</p> : null}
            <Button type="submit" loading={isSubmitting}>Criar membro</Button>
          </form>
        </Card>
      </div>

      <Dialog
        open={editingMember !== null}
        onClose={() => setEditingMember(null)}
        title="Editar membro"
        description="Altere o nome e o e-mail usados para entrar na oficina."
      >
        <div className="grid gap-4">
          <InputField
            label="Nome"
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
            autoComplete="name"
          />
          <InputField
            label="E-mail"
            type="email"
            value={editEmail}
            onChange={(event) => setEditEmail(event.target.value)}
            autoComplete="email"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditingMember(null)}>Cancelar</Button>
            <Button onClick={() => void saveEdit()} loading={savingEdit}>Salvar alterações</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
