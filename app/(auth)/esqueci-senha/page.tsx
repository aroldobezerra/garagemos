"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { MailCheck } from "lucide-react";
import { z } from "zod";
import { AuthPanel } from "@/components/auth-panel";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { InputField } from "@/components/ui/field";

const FORM_ID = "esqueci-senha-form";

const schema = z.object({
  email: z.string().trim().email("Informe um e-mail válido."),
});

type Values = z.infer<typeof schema>;
const defaults: Values = { email: "" };

export default function EsqueciSenhaPage() {
  const { store } = useData();
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: Values) {
    setMessage("");
    try {
      await store.requestPasswordReset({ email: values.email });
      setSent(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível enviar o link.");
    }
  }

  if (sent) {
    return (
      <AuthPanel
        title="Verifique seu e-mail"
        description="Se houver uma conta com este e-mail, enviamos um link para redefinir a senha."
      >
        <div className="flex items-start gap-3 rounded-md border border-success bg-success-surface px-3 py-2 text-sm text-success">
          <MailCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Depois de abrir o link, você tem 15 minutos para criar a nova senha. Se o e-mail não chegar, confira a caixa de spam.</p>
        </div>
        <Link
          href="/entrar"
          className="mt-4 inline-flex text-sm font-semibold text-accent hover:underline"
        >
          Voltar para entrar
        </Link>
      </AuthPanel>
    );
  }

  return (
    <AuthPanel
      title="Recuperar senha"
      description="Informe o e-mail da sua conta. Enviaremos um link para você criar uma nova senha."
    >
      <form
        id={FORM_ID}
        className="grid gap-4"
        method="post"
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
      >
        <InputField
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="voce@email.com"
          hint="Use o mesmo e-mail da sua conta."
          error={errors.email?.message}
          {...form.register("email")}
        />

        {message ? (
          <p role="alert" className="rounded-md border border-danger bg-danger-surface px-3 py-2 text-sm text-danger">
            {message}
          </p>
        ) : null}

        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          Enviar link de recuperação
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        Lembrou a senha?{" "}
        <Link href="/entrar" className="font-semibold text-accent hover:underline">
          Entrar
        </Link>
      </p>
    </AuthPanel>
  );
}
