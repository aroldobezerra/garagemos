"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InputField, TextareaField } from "@/components/ui/field";
import { Card, EmptyState, PageHeader, Skeleton, Tabs } from "@/components/ui/layout";
import { Plus, Truck } from "lucide-react";
import { cn, formatDocument, formatPhone, onlyDigits } from "@/lib/format";
import type { Supplier } from "@/lib/types";

const supplierSchema = z.object({
  name: z.string().min(2, "Informe o nome do fornecedor."),
  tradeName: z.string(),
  document: z.string().refine((value) => {
    const length = onlyDigits(value).length;
    return length === 11 || length === 14;
  }, "Informe um CPF ou CNPJ válido."),
  email: z.union([z.literal(""), z.string().email("Informe um e-mail válido.")]),
  phone: z.union([
    z.literal(""),
    z.string().refine((value) => onlyDigits(value).length >= 10, "Informe o telefone com DDD."),
  ]),
  contactPerson: z.string(),
  notes: z.string(),
});

type Values = z.infer<typeof supplierSchema>;

const defaults: Values = {
  name: "",
  tradeName: "",
  document: "",
  email: "",
  phone: "",
  contactPerson: "",
  notes: "",
};

export default function FornecedoresPage() {
  const { store, revision } = useData();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"list" | "new">("list");
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(supplierSchema),
    defaultValues: defaults,
    mode: "onBlur",
    reValidateMode: "onChange",
  });
  const { errors, isSubmitting } = form.formState;
  const { reset, control } = form;

  useEffect(() => {
    let active = true;
    setLoading(true);
    store.listSuppliers().then((sups) => {
      if (!active) return;
      setSuppliers(sups);
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision]);

  async function createSupplier(values: Values) {
    setMessage("");
    setMessageError(false);
    try {
      const created = await store.createSupplier({
        name: values.name,
        tradeName: values.tradeName,
        document: values.document,
        email: values.email,
        phone: values.phone,
        address: {
          cep: "",
          street: "",
          number: "",
          complement: "",
          district: "",
          city: "",
          state: "",
          ibge: "",
        },
        contactPerson: values.contactPerson,
        notes: values.notes,
        active: true,
      });
      setSuppliers((current) => [created, ...current.filter((supplier) => supplier.id !== created.id)]);
      reset(defaults);
      setActiveTab("list");
      setMessage("Fornecedor cadastrado com sucesso.");
    } catch (error) {
      setMessageError(true);
      setMessage(error instanceof Error ? error.message : "Não foi possível cadastrar o fornecedor.");
    }
  }

  async function toggleSupplier(id: string, active: boolean) {
    setMessage("");
    setMessageError(false);
    try {
      const updated = await store.setSupplierActive(id, active);
      setSuppliers((current) => current.map((supplier) => (supplier.id === updated.id ? updated : supplier)));
      setMessage(`Fornecedor ${active ? "ativado" : "desativado"} com sucesso.`);
    } catch (error) {
      setMessageError(true);
      setMessage(error instanceof Error ? error.message : "Não foi possível alterar o fornecedor.");
    }
  }

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Fornecedores"
        description="Cadastre fornecedores e gerencie pedidos de compra."
      />

      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as "list" | "new")}
        items={[
          { id: "list", label: "Lista", icon: Truck },
          { id: "new", label: "Novo Fornecedor", icon: Plus },
        ]}
        className="mb-6"
      />

      {message && (
        <p
          role={messageError ? "alert" : "status"}
          className={cn(
            "mb-4 rounded-md border px-3 py-2 text-sm",
            messageError
              ? "border-danger bg-danger-surface text-danger"
              : "border-success bg-success-surface text-success",
          )}
        >
          {message}
        </p>
      )}

      {activeTab === "list" && (
        <>
          <div className="grid gap-4 sm:grid-cols-3 mb-6">
            <Card className="grid gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Total</p>
              <p className="text-xl font-bold text-text">{suppliers.length}</p>
            </Card>
            <Card className="grid gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Ativos</p>
              <p className="text-xl font-bold text-success">{suppliers.filter((s) => s.active).length}</p>
            </Card>
            <Card className="grid gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Inativos</p>
              <p className="text-xl font-bold text-muted">{suppliers.filter((s) => !s.active).length}</p>
            </Card>
          </div>

          <div className="w-full min-w-0 overflow-hidden rounded-xl border border-card-border bg-card shadow-card">
            {suppliers.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <EmptyState title="Nenhum fornecedor" description="Cadastre o primeiro fornecedor para gerenciar pedidos de compra." />
              </div>
            ) : (
              <>
                <div className="grid gap-3 p-3 md:hidden">
                  {suppliers.map((sup) => (
                    <article key={sup.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Nome</p>
                          <p className="font-semibold text-text">{sup.name}</p>
                        </div>
                        <Badge tone={sup.active ? "success" : "muted"} label={sup.active ? "Ativo" : "Inativo"}>
                          {sup.active ? "Ativo" : "Inativo"}
                        </Badge>
                      </div>
                      <dl className="grid grid-cols-2 gap-3 text-sm">
                        <div className="min-w-0">
                          <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Documento</dt>
                          <dd className="break-words text-text-muted">{formatDocument(sup.document)}</dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Contato</dt>
                          <dd className="text-text-muted">{sup.contactPerson || formatPhone(sup.phone ?? "") || "—"}</dd>
                        </div>
                      </dl>
                      <Button variant="secondary" size="sm" className="w-full" onClick={() => void toggleSupplier(sup.id, !sup.active)}>
                        {sup.active ? "Desativar" : "Ativar"}
                      </Button>
                    </article>
                  ))}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <caption className="sr-only">Fornecedores</caption>
                    <thead className="bg-surface-muted text-xs uppercase tracking-wider text-text-subtle">
                      <tr>
                        <th scope="col" className="px-6 py-4">Nome</th>
                        <th scope="col" className="px-6 py-4">Documento</th>
                        <th scope="col" className="px-6 py-4">Contato</th>
                        <th scope="col" className="px-6 py-4 text-right">Status</th>
                        <th scope="col" className="px-6 py-4 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y border-border/50">
                      {suppliers.map((sup) => (
                        <tr key={sup.id} className="hover:bg-surface-muted transition-colors duration-200">
                          <td className="px-6 py-4 font-semibold text-text">{sup.name}</td>
                          <td className="px-6 py-4 text-sm text-text-muted">{formatDocument(sup.document)}</td>
                          <td className="px-6 py-4 text-sm text-text-muted">{sup.contactPerson || formatPhone(sup.phone ?? "") || "—"}</td>
                          <td className="px-6 py-4 text-right">
                            <Badge tone={sup.active ? "success" : "muted"} label={sup.active ? "Ativo" : "Inativo"}>
                              {sup.active ? "Ativo" : "Inativo"}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button variant="secondary" size="sm" onClick={() => void toggleSupplier(sup.id, !sup.active)}>
                                {sup.active ? "Desativar" : "Ativar"}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </>
      )}

      {activeTab === "new" && (
        <Card>
          <h2 className="text-sm font-semibold text-text mb-4">Novo Fornecedor</h2>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={form.handleSubmit(createSupplier)} noValidate>
            <InputField label="Nome" error={errors.name?.message} {...form.register("name")} />
            <InputField label="Nome Fantasia" error={errors.tradeName?.message} {...form.register("tradeName")} />
            <Controller
              control={control}
              name="document"
              render={({ field }) => (
                <InputField
                  label="CNPJ / CPF"
                  inputMode="numeric"
                  value={field.value}
                  onChange={(event) => field.onChange(formatDocument(event.target.value))}
                  onBlur={field.onBlur}
                  error={errors.document?.message}
                />
              )}
            />
            <InputField label="E-mail" type="email" error={errors.email?.message} {...form.register("email")} />
            <Controller
              control={control}
              name="phone"
              render={({ field }) => (
                <InputField
                  label="Telefone"
                  type="tel"
                  inputMode="tel"
                  value={field.value}
                  onChange={(event) => field.onChange(formatPhone(event.target.value))}
                  onBlur={field.onBlur}
                  error={errors.phone?.message}
                />
              )}
            />
            <InputField label="Contato" error={errors.contactPerson?.message} {...form.register("contactPerson")} />
            <TextareaField
              label="Observações"
              rows={2}
              fieldClassName="sm:col-span-2"
              error={errors.notes?.message}
              {...form.register("notes")}
            />
            <div className="flex items-end justify-end gap-3 sm:col-span-2">
              <Button type="button" variant="secondary" onClick={() => { reset(defaults); setActiveTab("list"); }}>
                Cancelar
              </Button>
              <Button type="submit" loading={isSubmitting}>Salvar Fornecedor</Button>
            </div>
          </form>
        </Card>
      )}
    </>
  );
}
