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
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { isSubmitting, errors } = form.formState;

  async function onSubmit(values: Values) {
    setLoginError("");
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
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-12">
      <section className="grid w-full max-w-content gap-6 rounded-lg border border-border bg-surface p-6 shadow-card">
        <div className="grid gap-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">Acesso</p>
          <h1 className="text-xl font-bold text-text">Entre na sua oficina</h1>
          <p className="text-sm text-muted">
            {isDemo
              ? "Use o e-mail da conta. No modo demonstração, qualquer senha com 6 caracteres funciona."
              : "Use o e-mail e a senha da sua conta."}
          </p>
        </div>

        {loginError ? (
          <p role="alert" className="rounded-md border border-danger bg-danger-surface px-3 py-2 text-sm text-danger">
            {loginError}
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
          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2 text-muted">
              <input type="checkbox" className="h-4 w-4 accent-accent" />
              Manter conectado
            </label>
            <button type="button" className="font-semibold text-accent" onClick={() => router.push("/entrar?recuperar=1")}>
              Esqueci a senha
            </button>
          </div>
          <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
            Entrar
          </Button>
        </form>

        <p className="text-center text-sm text-muted">
          Ainda não tem conta? <Link href="/comecar" className="font-semibold">Começar</Link>
        </p>
      </section>
    </main>
  );
}
