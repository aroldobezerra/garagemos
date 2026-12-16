"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { InputField } from "@/components/ui/field";
import { Card, PageHeader } from "@/components/ui/layout";
import { passwordSchema } from "@/lib/password";

const FORM_ID = "alterar-senha-form";

const schema = z.object({
  currentPassword: z.string().min(6, "Informe a senha atual."),
  newPassword: passwordSchema,
  confirmPassword: z.string().min(1, "Confirme a nova senha."),
}).refine((values) => values.newPassword === values.confirmPassword, {
  path: ["confirmPassword"],
  message: "As senhas não coincidem.",
});

type Values = z.infer<typeof schema>;
const defaults: Values = { currentPassword: "", newPassword: "", confirmPassword: "" };

export default function AlterarSenhaPage() {
  const router = useRouter();
  const { ready, session, store, setSession, refresh } = useData();
  const [message, setMessage] = useState("");
  const [show, setShow] = useState({ current: false, next: false });
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: Values) {
    setMessage("");
    try {
      const forced = session?.member.mustChangePassword === true;
      const next = await store.changePassword(values);
      setSession(next);
      refresh();
      router.replace(forced ? "/dashboard" : "/configuracoes");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível alterar a senha.");
    }
  }

  if (!ready || !session) return null;

  return (
    <>
      <PageHeader
        eyebrow="Minha conta"
        title="Alterar senha"
        description={session.member.mustChangePassword
          ? "Defina uma nova senha para continuar usando o sistema."
          : "Use uma senha diferente da atual e da senha inicial."}
      />

      <Card className="max-w-lg">
        <form id={FORM_ID} className="grid gap-4" method="post" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <InputField
            label="Senha atual"
            type={show.current ? "text" : "password"}
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...form.register("currentPassword")}
          />
          <InputField
            label="Nova senha"
            type={show.next ? "text" : "password"}
            autoComplete="new-password"
            hint="Pelo menos 8 caracteres, com letra e número. Não repita a senha atual nem a inicial."
            error={errors.newPassword?.message}
            {...form.register("newPassword")}
          />
          <InputField
            label="Confirmar nova senha"
            type={show.next ? "text" : "password"}
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...form.register("confirmPassword")}
          />

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={show.current}
              onClick={() => setShow((previous) => ({ ...previous, current: !previous.current }))}
            >
              {show.current ? "Ocultar senha atual" : "Mostrar senha atual"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={show.next}
              onClick={() => setShow((previous) => ({ ...previous, next: !previous.next }))}
            >
              {show.next ? "Ocultar nova senha" : "Mostrar nova senha"}
            </Button>
          </div>

          {message ? <p role="alert" className="text-sm text-danger">{message}</p> : null}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={isSubmitting}>Salvar nova senha</Button>
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                await store.logout();
                setSession(null);
                refresh();
                router.replace("/entrar");
              }}
            >
              Sair da conta
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
