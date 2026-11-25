"use client";

import { useEffect, useState } from "react";
import { Building2 } from "lucide-react";
import { OrganizationForm } from "@/components/organization-form";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InputField, SelectField } from "@/components/ui/field";
import { IconTile } from "@/components/ui/icon-tile";
import { PageHeader, Skeleton } from "@/components/ui/layout";
import { initials } from "@/lib/format";
import type { Member, OptionDomain, SettingOption } from "@/lib/types";

const domains: Array<{ value: OptionDomain; label: string }> = [
  { value: "situation", label: "Situações" },
  { value: "location", label: "Localizações" },
  { value: "sector", label: "Setores" },
  { value: "payment_method", label: "Formas de pagamento" },
];

export default function ConfiguracoesPage() {
  const { store, revision, refresh, session } = useData();
  const [domain, setDomain] = useState<OptionDomain>("situation");
  const [options, setOptions] = useState<SettingOption[]>([]);
  const [team, setTeam] = useState<Member[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([store.listOptions(domain), store.listTeam()]).then(([found, members]) => {
      if (active) {
        setOptions(found);
        setTeam(members);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [store, revision, domain]);

  async function add() {
    if (name.trim().length < 2) {
      setError("Informe um nome com pelo menos 2 caracteres.");
      return;
    }
    setError("");
    await store.createOption(domain, name.trim());
    setName("");
    refresh();
  }

  async function toggle(option: SettingOption) {
    await store.setOptionActive(option.id, !option.active);
    refresh();
  }

  return (
    <>
      <PageHeader
        eyebrow="Configurações"
        title="Dados da oficina, listas e equipe"
        description="Identidade, endereço e os valores usados nos formulários."
        actions={<Button type="submit" form="organizacao-form">Salvar dados da oficina</Button>}
      />

      <section className="grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card">
        <div className="flex items-start gap-3">
          <IconTile icon={Building2} tone="accent" />
          <div className="grid gap-1">
            <h2 className="text-sm font-semibold text-text">Identidade da oficina</h2>
            <p className="text-xs text-muted">Nome, contato, endereço e logotipo usados no painel.</p>
          </div>
        </div>
        {session ? <OrganizationForm org={session.org} /> : null}
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="grid content-start gap-4 rounded-lg border border-border bg-surface p-4 shadow-card">
          <div className="grid gap-1">
            <h2 className="text-sm font-semibold text-text">Listas da oficina</h2>
            <p className="text-xs text-muted">Itens inativos deixam de aparecer nos formulários, mas preservam o histórico.</p>
          </div>

          <SelectField label="Lista" value={domain} onChange={(event) => setDomain(event.target.value as OptionDomain)}>
            {domains.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </SelectField>

          <div className="flex flex-wrap items-end gap-2">
            <InputField label="Novo item" fieldClassName="min-w-0 flex-1" value={name} onChange={(event) => setName(event.target.value)} placeholder="Digite o nome" />
            <Button onClick={() => void add()}>Adicionar</Button>
          </div>
          {error && <p role="alert" className="text-xs text-danger">{error}</p>}

          {loading ? (
            <div aria-busy="true"><Skeleton /><Skeleton className="mt-2" /></div>
          ) : (
            <ul className="grid gap-2">
              {options.map((option) => (
                <li key={option.id} className="flex items-center justify-between gap-2 rounded-sm border border-border px-3 py-2">
                  <span className="text-sm text-text">{option.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge tone={option.active ? "success" : "muted"}>{option.active ? "Ativo" : "Inativo"}</Badge>
                    <Button variant="ghost" size="sm" onClick={() => void toggle(option)}>{option.active ? "Desativar" : "Ativar"}</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="grid content-start gap-4 rounded-lg border border-border bg-surface p-4 shadow-card">
          <div className="grid gap-1">
            <h2 className="text-sm font-semibold text-text">Equipe</h2>
            <p className="text-xs text-muted">Quem pode assumir a responsabilidade por uma ordem.</p>
          </div>
          {loading ? (
            <div aria-busy="true"><Skeleton /><Skeleton className="mt-2" /></div>
          ) : (
            <ul className="grid gap-2">
              {team.map((member) => (
                <li key={member.id} className="flex items-center gap-3 rounded-sm border border-border px-3 py-2">
                  <span aria-hidden="true" className="flex h-input-sm w-input-sm items-center justify-center rounded-pill bg-accent-surface text-xs font-semibold text-accent">{initials(member.name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-text">{member.name}</span>
                    <span className="block truncate text-xs text-muted">{member.email}</span>
                  </span>
                  <Badge>{member.role === "owner" ? "Dono" : member.role === "manager" ? "Gestor" : "Mecânico"}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
