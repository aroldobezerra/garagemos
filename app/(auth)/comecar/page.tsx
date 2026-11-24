"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { InputField } from "@/components/ui/field";
import { onlyDigits } from "@/lib/format";

const FORM_ID = "comecar-form";

const schema = z.object({
  name: z.string().min(3, "Informe o nome da oficina."),
  email: z.string().email("Informe um e-mail válido."),
  phone: z.string().min(8, "Informe um telefone com DDD."),
  document: z.string().refine((value) => [11, 14].includes(onlyDigits(value).length), {
    message: "Use um CPF ou CNPJ válido.",
  }),
  password: z.string().min(8, "Use uma senha com pelo menos 8 caracteres."),
});

type Values = z.infer<typeof schema>;

const defaults: Values = { name: "", email: "", phone: "", document: "", password: "" };

export default function ComeçarPage() {
  const router = useRouter();
  const { store, setSession, refresh } = useData();
  const [formError, setFormError] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { isSubmitting, errors } = form.formState;

  async function onSubmit(values: Values) {
    setFormError("");
    try {
      const session = await store.onboarding(values);
      setSession(session);
      refresh();
      router.push("/dashboard");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Não foi possível criar a conta.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-12">
      <div className="grid w-full max-w-content gap-8 lg:grid-cols-2">
        <section className="grid gap-6 rounded-lg border border-border bg-surface p-6 shadow-card">
          <div className="grid gap-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">Comece agora</p>
            <h1 className="text-xl font-bold text-text">Crie a conta da sua oficina</h1>
            <p className="text-sm text-muted">Sem cartão. Você já sai com o primeiro atendimento pronto para abrir.</p>
          </div>

          {formError ? (
            <p role="alert" className="rounded-md border border-danger bg-danger-surface px-3 py-2 text-sm text-danger">
              {formError}
            </p>
          ) : null}

          <form id={FORM_ID} className="grid gap-4" method="post" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <InputField
              label="Nome da oficina"
              placeholder="Como aparece para o cliente"
              autoComplete="organization"
              error={errors.name?.message}
              {...form.register("name")}
            />
            <InputField
              label="E-mail"
              type="email"
              placeholder="voce@email.com"
              autoComplete="email"
              error={errors.email?.message}
              {...form.register("email")}
            />
            <InputField
              label="Telefone / WhatsApp"
              type="tel"
              placeholder="(11) 98888-0000"
              autoComplete="tel"
              error={errors.phone?.message}
              {...form.register("phone")}
            />
            <InputField
              label="CPF ou CNPJ"
              placeholder="Somente números ou com máscara"
              error={errors.document?.message}
              {...form.register("document")}
            />
            <InputField
              label="Senha"
              type="password"
              autoComplete="new-password"
              placeholder="Pelo menos 8 caracteres"
              error={errors.password?.message}
              {...form.register("password")}
            />
            <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
              Criar conta e começar
            </Button>
          </form>

          <p className="text-center text-sm text-muted">
            Já tem uma conta? <Link href="/entrar" className="font-semibold">Entrar</Link>
          </p>
        </section>

        <section className="grid content-center gap-4">
          <h2 className="text-lg font-semibold text-text">O que você já tem ao entrar</h2>
          {[
            ["Cadastros prontos", "Cliente e veículo ligados a cada ordem."],
            ["Orçamento sem planilha", "Itens, aprovação e total na mesma tela."],
            ["Histórico no balcão", "O que foi feito, por quem e quando."],
          ].map(([title, text]) => (
            <div key={title} className="rounded-md border border-border bg-surface p-4">
              <p className="text-sm font-semibold text-text">{title}</p>
              <p className="text-sm text-muted">{text}</p>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
