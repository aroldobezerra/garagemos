import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone, MapPin, FileText, Shield, Scale, ArrowRight } from "lucide-react";
import { LegalPageLayout } from "@/components/legal/LegalPageLayout";

export const metadata: Metadata = {
  title: "Ajuda e Suporte - GaragemOS",
  description: "Fale com o suporte do GaragemOS e acesse Termos de uso, Política de privacidade e informações sobre LGPD.",
};

const SUPPORT_EMAIL = "aroldo.brodrigues@gmail.com";
const SUPPORT_PHONE = "+55 (85) 92014-4923";
const SUPPORT_PHONE_TEL = "+5585920144923";
const SUPPORT_CITY = "Caucaia, CE - Brasil";

export default function AjudaPage() {
  return (
    <LegalPageLayout
      title="Ajuda e suporte"
      description="Precisa de ajuda com o GaragemOS? Fale com a gente pelos canais abaixo ou consulte nossos documentos legais."
      updatedAt="19/03/2026"
    >
      <section>
        <h2>Contato do suporte</h2>
        <p>
          Nosso suporte atende dúvidas sobre cadastro, acesso, planos, pagamentos e uso do sistema.
          Ao entrar em contato, informe o e-mail da sua conta e, se possível, descreva o que aconteceu.
        </p>

        <div className="not-prose grid gap-4 sm:grid-cols-3 mt-6">
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="rounded-2xl border border-border bg-surface-muted/40 p-5 hover:border-accent/40 transition-colors"
          >
            <div className="flex items-center gap-3 mb-3 text-text">
              <Mail className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="font-semibold">E-mail</span>
            </div>
            <p className="text-sm text-text-muted break-words">{SUPPORT_EMAIL}</p>
          </a>

          <a
            href={`tel:${SUPPORT_PHONE_TEL}`}
            className="rounded-2xl border border-border bg-surface-muted/40 p-5 hover:border-accent/40 transition-colors"
          >
            <div className="flex items-center gap-3 mb-3 text-text">
              <Phone className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="font-semibold">Telefone / WhatsApp</span>
            </div>
            <p className="text-sm text-text-muted">{SUPPORT_PHONE}</p>
          </a>

          <div className="rounded-2xl border border-border bg-surface-muted/40 p-5">
            <div className="flex items-center gap-3 mb-3 text-text">
              <MapPin className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="font-semibold">Localização</span>
            </div>
            <p className="text-sm text-text-muted">{SUPPORT_CITY}</p>
          </div>
        </div>
      </section>

      <section>
        <h2>Documentos legais</h2>
        <p>Consulte as regras de uso do serviço e como tratamos dados pessoais.</p>

        <div className="not-prose grid gap-4 sm:grid-cols-3 mt-6">
          <Link href="/termos" className="group rounded-2xl border border-border bg-surface p-5 hover:border-accent/40 transition-colors">
            <div className="flex items-center gap-3 mb-3 text-text">
              <FileText className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="font-semibold">Termos de uso</span>
            </div>
            <p className="text-sm text-text-muted mb-4">Regras para uso da plataforma, contas, planos e responsabilidades.</p>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-accent">Ler termos <ArrowRight className="w-4 h-4" aria-hidden="true" /></span>
          </Link>

          <Link href="/privacidade" className="group rounded-2xl border border-border bg-surface p-5 hover:border-accent/40 transition-colors">
            <div className="flex items-center gap-3 mb-3 text-text">
              <Shield className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="font-semibold">Política de privacidade</span>
            </div>
            <p className="text-sm text-text-muted mb-4">Quais dados coletamos, para que usamos e como protegemos.</p>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-accent">Ler política <ArrowRight className="w-4 h-4" aria-hidden="true" /></span>
          </Link>

          <Link href="/privacidade#lgpd" className="group rounded-2xl border border-border bg-surface p-5 hover:border-accent/40 transition-colors">
            <div className="flex items-center gap-3 mb-3 text-text">
              <Scale className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="font-semibold">LGPD</span>
            </div>
            <p className="text-sm text-text-muted mb-4">Seus direitos como titular de dados e como exercer cada um deles.</p>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-accent">Ver direitos <ArrowRight className="w-4 h-4" aria-hidden="true" /></span>
          </Link>
        </div>
      </section>
    </LegalPageLayout>
  );
}
