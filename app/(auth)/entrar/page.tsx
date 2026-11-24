"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Wrench } from "lucide-react";
import { z } from "zod";
import { PRODUCT_NAME } from "@/lib/brand";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { InputField } from "@/components/ui/field";

const FORM_ID = "entrar-form";

const schema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  password: z.string().min(6, "A senha precisa de pelo menos 6 caracteres."),
});

type Values = z.infer<typeof schema>;

const defaults: Values = { email: "", password: "" };

const isDemo = process.env.NEXT_PUBLIC_USE_API !== "true";

export default function EntrarPage() {
  const router = useRouter();
  const { store, setSession, refresh } = useData();
  const [loginError, setLoginError] = useState("");
  const [recoveryHint, setRecoveryHint] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { isSubmitting, errors } = form.formState;

  async function onSubmit(values: Values) {
    setLoginError("");
    setRecoveryHint(false);
    try {
      const session = await store.login(values);
      setSession(session);
      refresh();
      router.push("/dashboard");
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Não foi possível entrar.");
    }
  }

  return (
    <main className="app-background flex min-h-screen items-center justify-center bg-bg px-4 py-8">
      <section className="grid w-full max-w-auth gap-5 rounded-lg border border-border bg-surface p-6 shadow-card">
        <div className="flex items-start gap-3">
          <span className="flex h-input-md w-input-md shrink-0 items-center justify-center rounded-md bg-accent-surface text-accent">
            <Wrench aria-hidden="true" />
          </span>
          <div className="grid gap-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">{PRODUCT_NAME}</p>
            <h1 className="text-xl font-bold text-text">Entre na sua oficina</h1>
            <p className="text-sm text-muted">
              {isDemo
                ? "Modo demonstração: qualquer senha com 6 caracteres entra."
                : "Use o e-mail e a senha da sua conta."}
            </p>
          </div>
        </div>

        {loginError ? (
          <p role="alert" className="rounded-md border border-danger bg-danger-surface px-3 py-2 text-sm text-danger">
            {loginError}
          </p>
        ) : null}

        {recoveryHint ? (
          <p className="rounded-md border border-border bg-surface-muted px-3 py-2 text-sm text-muted">
            A recuperação por e-mail ainda não está disponível nesta versão.
          </p>
        ) : null}

        <form id={FORM_ID} className="grid gap-4" method="post" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <InputField
            label="E-mail"
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            error={errors.email?.message}
            {...form.register("email")}
          />
          <InputField
            label="Senha"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...form.register("password")}
          />
          <button
            type="button"
            className="justify-self-start text-xs font-semibold text-accent hover:underline"
            onClick={() => setRecoveryHint(true)}
          >
            Esqueci a senha
          </button>
          <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
            Entrar
          </Button>
        </form>

        <p className="text-center text-sm text-muted">
          Ainda não tem conta? <Link href="/comecar" className="font-semibold text-accent">Começar</Link>
        </p>
      </section>
    </main>
  );
}
