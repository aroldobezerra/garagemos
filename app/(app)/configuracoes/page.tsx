"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Building2, KeyRound } from "lucide-react";
import { OrganizationForm } from "@/components/organization-form";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InputField, SelectField } from "@/components/ui/field";
import { IconTile } from "@/components/ui/icon-tile";
import { PageHeader, Skeleton } from "@/components/ui/layout";
import type { OptionDomain, SettingOption } from "@/lib/types";

const domains: Array<{ value: OptionDomain; label: string }> = [
  { value: "situation", label: "Situações" },
  { value: "location", label: "Localizações" },
  { value: "sector", label: "Setores" },
  { value: "payment_method", label: "Formas de pagamento" },
];

export default function ConfiguracoesPage() {
  const router = useRouter();
  const { store, revision, refresh, session } = useData();
  const [domain, setDomain] = useState<OptionDomain>("situation");
  const [options, setOptions] = useState<SettingOption[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    store.listOptions(domain).then((found) => {
      if (!active) return;
      setOptions(found);
      setLoading(false);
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
        title="Dados da oficina e listas"
        description="Identidade, endereço e os valores usados nos formulários."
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

      <section className="mt-4 grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-card">
        <div className="flex items-start gap-3">
          <IconTile icon={KeyRound} tone="accent" />
          <div className="grid gap-1">
            <h2 className="text-sm font-semibold text-text">Minha conta</h2>
            <p className="text-xs text-muted">Senha do usuário conectado.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-text-muted">{session?.member.email}</p>
          <Button variant="outline" onClick={() => router.push("/alterar-senha")}>Alterar senha</Button>
        </div>
      </section>

      <section className="mt-4 grid content-start gap-4 rounded-lg border border-border bg-surface p-4 shadow-card">
        <div className="grid gap-1">
          <h2 className="text-sm font-semibold text-text">Listas da oficina</h2>
          <p className="text-xs text-muted">Itens inativos deixam de aparecer nos formulários, mas preservam o histórico.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)_auto] sm:items-end">
          <SelectField label="Lista" value={domain} onChange={(event) => setDomain(event.target.value as OptionDomain)}>
            {domains.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </SelectField>
          <InputField label="Novo item" fieldClassName="min-w-0" value={name} onChange={(event) => setName(event.target.value)} placeholder="Digite o nome" />
          <Button onClick={() => void add()} className="sm:mb-4">Adicionar</Button>
        </div>
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}

        {loading ? (
          <div aria-busy="true"><Skeleton /><Skeleton className="mt-2" /></div>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {options.map((option) => (
              <li key={option.id} className="flex min-w-0 items-center justify-between gap-2 rounded-sm border border-border px-3 py-2">
                <span className="text-sm text-text">{option.name}</span>
                <div className="flex items-center gap-2">
                  <Badge tone={option.active ? "success" : "muted"} label={option.active ? "Ativo" : "Inativo"}>{option.active ? "Ativo" : "Inativo"}</Badge>
                  <Button variant="ghost" size="sm" onClick={() => void toggle(option)}>{option.active ? "Desativar" : "Ativar"}</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
