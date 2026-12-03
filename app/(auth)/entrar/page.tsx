"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PRODUCT_NAME } from "@/lib/brand";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { InputField } from "@/components/ui/field";
import { User, Lock, Eye, EyeOff } from "lucide-react";

const FORM_ID = "entrar-form";

const schema = z.object({
  username: z.string().min(2, "Informe o nome de usuário ou e-mail."),
  password: z.string().min(6, "A senha precisa de pelo menos 6 caracteres."),
});

type Values = z.infer<typeof schema>;

const defaults: Values = { username: "", password: "" };

const isDemo = process.env.NEXT_PUBLIC_USE_API !== "true";

export default function EntrarPage() {
  const router = useRouter();
  const { ready, store, setSession, refresh } = useData();
  const [loginError, setLoginError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { isSubmitting, errors } = form.formState;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("erro") === "recuperacao") {
      setLoginError("O link de recuperação expirou ou é inválido. Solicite um novo; se o problema continuar, abra o link no mesmo navegador em que fez a solicitação.");
    }
  }, []);

  async function onSubmit(values: Values) {
    setLoginError("");
    try {
      const session = await store.login({
        email: values.username,
        password: values.password,
      });
      setSession(session);
      refresh();
      router.push(session.member.mustChangePassword ? "/alterar-senha" : "/dashboard");
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Usuário ou senha incorretos.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg-surface px-4 py-8">
      {/* Fundo de oficina em tela cheia */}
      <div className="fixed inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=1600&q=80"
          alt="Oficina mecânica"
          className="w-full h-full object-cover"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-black/45" />
      </div>

      <section
        className="relative z-10 w-full max-w-[390px] min-h-[560px] rounded-[28px] border border-white/20 bg-white/10 backdrop-blur-[18px] overflow-hidden shadow-2xl border-white/20"
      >
        {/* Card de login centralizado */}
        <div className="flex flex-col items-center justify-center p-[36px,30px,32px] h-full w-full">
          {/* Marca */}
          <div className="flex flex-col items-center gap-2 mb-6">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-white/10 border border-white/20">
              <svg
                className="w-7 h-7 text-white drop-shadow-[0_0_10px_rgba(56,189,248,0.45)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.41 1.12H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-white tracking-wide">
              {PRODUCT_NAME}
            </h2>
          </div>

          {/* Ícone central de motor */}
          <div className="relative w-[156px] h-[156px] flex items-center justify-center mb-6">
            <div className="absolute inset-0">
              <span className="absolute top-0 left-0 w-[16px] h-[16px] border-t-2 border-l-2 border-white/55 rounded-tl-[6px]" />
              <span className="absolute top-0 right-0 w-[16px] h-[16px] border-t-2 border-r-2 border-white/55 rounded-tr-[6px]" />
              <span className="absolute bottom-0 left-0 w-[16px] h-[16px] border-b-2 border-l-2 border-white/55 rounded-bl-[6px]" />
              <span className="absolute bottom-0 right-0 w-[16px] h-[16px] border-b-2 border-r-2 border-white/55 rounded-br-[6px]" />
            </div>
            <div className="relative w-[124px] h-[124px] rounded-full flex items-center justify-center border-2.5 border-white/85 bg-white/10 shadow-[0_0_24px_rgba(56,189,248,0.65)] drop-shadow-[inset_0_0_18px_rgba(56,189,248,0.45)]">
              <svg
                className="w-16 h-16 text-white drop-shadow-[0_0_8px_rgba(56,189,248,0.85)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M7 5h8" />
                <path d="M11 5v3" />
                <path d="M4 10h2v6H4z" />
                <path d="M6 12h2" />
                <path d="M8 8h7l2 2h3v6h-3l-2 2H9l-1-2V8z" />
              </svg>
            </div>
          </div>

          <div className="w-[110px] h-[4px] rounded-full bg-white/28 mb-[10px]" />
          <div className="w-[8px] h-[8px] rounded-full border border-white/55 mb-[20px]" />

          {/* Formulário */}
          <form
            className="w-full flex flex-col gap-[14px]"
            method="post"
            action="/entrar"
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
          >
            <div className="relative">
              <User className="absolute left-[15px] top-[1/2] -translate-y-[50%] w-[18px] h-[18px] text-white/70 pointer-events-none" aria-hidden="true" />
              <InputField
                label="Nome de Usuário"
                type="text"
                autoComplete="username"
                placeholder="Nome de Usuário"
                error={errors.username?.message}
                {...form.register("username")}
                className="h-[46px] pl-[42px] pr-[12px]"
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-[15px] top-[1/2] -translate-y-[50%] w-[18px] h-[18px] text-white/70 pointer-events-none" aria-hidden="true" />
              <InputField
                label="Senha"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Senha"
                error={errors.password?.message}
                {...form.register("password")}
                className="h-[46px] pl-[42px] pr-[12px]"
              />
              <button
                type="button"
                className="absolute right-[12px] top-[1/2] -translate-y-[50%] p-[4px] text-white/70 hover:text-white transition-colors"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Mostrar ou ocultar senha"
              >
                {showPassword ? (
                  <EyeOff className="w-[18px] h-[18px]" />
                ) : (
                  <Eye className="w-[18px] h-[18px]" />
                )}
              </button>
            </div>

            <div className="flex justify-end">
              <Link
                href="/esqueci-senha"
                className="text-xs font-medium text-white/70 transition-colors hover:text-white"
              >
                Esqueci minha senha
              </Link>
            </div>

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={isSubmitting || !ready}
              disabled={!ready}
              className="mt-[8px] h-[48px] rounded-full border border-white/30 bg-gradient-to-b from-white/24 to-white/10 text-white font-semibold flex items-center justify-center gap-[10px] hover:bg-white/18 hover:shadow-[0_0_20px_rgba(56,189,248,0.35)] active:scale-[0.99] transition-all"
            >
              <span>Acessar Sistema</span>
              <svg
                className="w-[18px] h-[18px]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Button>
          </form>

          <p className="mt-6 text-[10px] text-white/60 text-center">
            Ainda não tem conta?{" "}
            <Link href="/comecar" className="font-semibold text-accent hover:underline">
              Criar sua oficina
            </Link>
          </p>
        </div>

        {loginError ? (
          <div className="absolute bottom-[80px] left-1/2 -translate-x-1/2 z-20 rounded-lg border border-danger bg-danger-surface px-4 py-3 text-sm text-danger flex items-center gap-2 w-full max-w-xs">
            <span aria-hidden="true">⚠</span>
            {loginError}
          </div>
        ) : null}
      </section>
    </main>
  );
}