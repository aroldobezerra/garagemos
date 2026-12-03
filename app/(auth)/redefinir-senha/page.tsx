"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { CheckCircle } from "lucide-react";
import { z } from "zod";
import { AuthPanel } from "@/components/auth-panel";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { InputField } from "@/components/ui/field";
import { passwordSchema } from "@/lib/password";

const FORM_ID = "redefinir-senha-form";

const schema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirme a nova senha."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "As senhas não coincidem.",
  });

type Values = z.infer<typeof schema>;
const defaults: Values = { password: "", confirmPassword: "" };

export default function RedefinirSenhaPage() {
  const { store, setSession, refresh } = useData();
  const [done, setDone] = useState(false);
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
      await store.resetPassword({
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
      setSession(null);
      refresh();
      setDone(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível redefinir a senha.");
    }
  }

  if (done) {
    return (
      <AuthPanel title="Senha redefinida" description="Sua nova senha já está ativa.">
        <div className="flex items-start gap-3 rounded-md border border-success bg-success-surface px-3 py-2 text-sm text-success">
          <CheckCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Entre com a nova senha para continuar.</p>
        </div>
        <Link
          href="/entrar"
          className="mt-4 inline-flex text-sm font-semibold text-accent hover:underline"
        >
          Ir para o login
        </Link>
      </AuthPanel>
    );
  }

  return (
    <AuthPanel
      title="Criar nova senha"
      description="Escolha uma senha diferente da anterior e confirme."
    >
      <form
        id={FORM_ID}
        className="grid gap-4"
        method="post"
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
      >
        <InputField
          label="Nova senha"
          type="password"
          autoComplete="new-password"
          hint="Pelo menos 8 caracteres, com letra e número."
          error={errors.password?.message}
          {...form.register("password")}
        />
        <InputField
          label="Confirmar nova senha"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...form.register("confirmPassword")}
        />

        {message ? (
          <p role="alert" className="rounded-md border border-danger bg-danger-surface px-3 py-2 text-sm text-danger">
            {message}
          </p>
        ) : null}

        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          Salvar nova senha
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        Link expirado?{" "}
        <Link href="/esqueci-senha" className="font-semibold text-accent hover:underline">
          Pedir outro
        </Link>
      </p>
    </AuthPanel>
  );
}
