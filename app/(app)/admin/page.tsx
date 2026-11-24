"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Building2, Shield, Users, Wrench } from "lucide-react";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InputField, SelectField } from "@/components/ui/field";
import { IconTile } from "@/components/ui/icon-tile";
import { Card, PageHeader, Skeleton } from "@/components/ui/layout";
import { initials } from "@/lib/format";
import type { Member, Role, Summary } from "@/lib/types";

const memberSchema = z.object({
  name: z.string().min(2, "Informe o nome do membro."),
  email: z.string().email("Informe um e-mail válido."),
  role: z.enum(["manager", "technician"]),
});

type MemberValues = z.infer<typeof memberSchema>;
const defaults: MemberValues = { name: "", email: "", role: "manager" };

export default function AdminPage() {
  const { store, session, revision, refresh } = useData();
  const [team, setTeam] = useState<Member[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const form = useForm<MemberValues>({
    resolver: zodResolver(memberSchema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([store.listTeamAll(), store.getSummary()])
      .then(([members, totals]) => {
        if (!active) return;
        setTeam(members);
        setSummary(totals);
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

  async function addMember(values: MemberValues) {
    setMessage("");
    try {
      await store.addMember(values);
      form.reset(defaults);
      refresh();
      setMessage("Convite registrado. O membro entra com o e-mail convidado.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível convidar o membro.");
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

  const metrics = [
    { label: "Oficina", value: session.org.name, icon: Building2, tone: "accent" },
    { label: "Pessoas na equipe", value: String(team.length), icon: Users, tone: "success" },
    { label: "Ordens abertas", value: String(summary?.openOrders ?? 0), icon: Wrench, tone: "warning" },
  ] as const;

  return (
    <>
      <PageHeader
        eyebrow="Administração"
        title="Painel da oficina"
        description="Equipe, perfis de acesso e dados da oficina em um só lugar."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {metrics.map(({ label, value, icon, tone }) => (
          <Card key={label} className="grid gap-3 transition-transform duration-base ease-brand hover:-translate-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted">{label}</span>
              <IconTile icon={icon} tone={tone} className="h-input-sm w-input-sm rounded-sm" />
            </div>
            <p className="truncate text-lg font-bold text-text">{loading ? "—" : value}</p>
          </Card>
        ))}
      </div>

      {message ? (
        <p role="status" className="mt-4 rounded-md border border-border bg-surface-muted px-3 py-2 text-sm text-muted">
          {message}
        </p>
      ) : null}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="grid gap-4">
          <div className="grid gap-1">
            <h2 className="text-sm font-semibold text-text">Equipe e permissões</h2>
            <p className="text-xs text-muted">Gestores podem administrar listas; mecânicos apenas atendem ordens.</p>
          </div>
          {loading ? (
            <div aria-busy="true"><Skeleton /><Skeleton className="mt-2" /></div>
          ) : (
            <ul className="grid gap-2">
              {team.map((member) => (
                <li key={member.id} className="grid gap-2 rounded-sm border border-border p-3 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                  <div className="flex min-w-0 items-center gap-3">
                    <span aria-hidden="true" className="flex h-input-sm w-input-sm items-center justify-center rounded-pill bg-accent-surface text-xs font-semibold text-accent">
                      {initials(member.name)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-text">{member.name}</span>
                      <span className="block truncate text-xs text-muted">{member.email}</span>
                    </span>
                  </div>
                  <SelectField
                    label="Perfil"
                    value={member.role}
                    onChange={(event) => void changeRole(member, event.target.value as Role)}
                  >
                    <option value="owner">Dono</option>
                    <option value="manager">Gestor</option>
                    <option value="technician">Mecânico</option>
                  </SelectField>
                  <div className="flex items-center gap-2">
                    <Badge tone={member.active ? "success" : "muted"}>{member.active ? "Ativo" : "Inativo"}</Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={member.role === "owner"}
                      onClick={() => void toggleActive(member)}
                    >
                      {member.active ? "Desativar" : "Ativar"}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="grid content-start gap-4">
          <div className="grid gap-1">
            <h2 className="text-sm font-semibold text-text">Convidar pessoa</h2>
            <p className="text-xs text-muted">O convite usa o e-mail informado; nenhuma senha é escolhida aqui.</p>
          </div>
          <form id="convite-form" className="grid gap-4" method="post" onSubmit={form.handleSubmit(addMember)} noValidate>
            <InputField label="Nome" error={errors.name?.message} {...form.register("name")} />
            <InputField label="E-mail" type="email" error={errors.email?.message} {...form.register("email")} />
            <SelectField label="Perfil" error={errors.role?.message} {...form.register("role")}>
              <option value="manager">Gestor</option>
              <option value="technician">Mecânico</option>
            </SelectField>
            <Button type="submit" loading={isSubmitting}>Enviar convite</Button>
          </form>
          <div className="grid gap-1 rounded-md border border-border bg-surface-muted p-4">
            <h3 className="text-sm font-semibold text-text">Dados da oficina</h3>
            <p className="text-xs text-muted">Endereço, contato e logotipo ficam em Configurações.</p>
            <Link href="/configuracoes" className="w-fit text-xs font-semibold text-accent">Abrir configurações</Link>
          </div>
        </Card>
      </div>
    </>
  );
}
