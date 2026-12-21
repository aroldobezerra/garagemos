import Link from "next/link";
import { ArrowRight, Mail, Phone, MapPin } from "lucide-react";
import { PRODUCT_NAME } from "@/lib/brand";

const NAV_LINKS = [
  { href: "/#recursos", label: "Recursos" },
  { href: "/#solucao", label: "Solução" },
  { href: "/#jornada", label: "Jornada" },
  { href: "/#modulos", label: "Módulos" },
  { href: "/#precos", label: "Preços" },
  { href: "/ajuda", label: "Ajuda" },
];

function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface/80 backdrop-blur-md border-b border-border">
      <nav className="mx-auto max-w-7xl px-6">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-text tracking-tight">G{PRODUCT_NAME.slice(1)}</span>
          </Link>

          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-text-muted">
            {NAV_LINKS.map((link) => (
              <Link key={link.label} href={link.href} className="hover:text-accent transition-colors">
                {link.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Link href="/entrar" className="text-sm font-medium text-text-muted hover:text-text transition-colors whitespace-nowrap hidden sm:block">
              Entrar
            </Link>
            <Link
              href="/comecar"
              className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-base font-semibold text-on-accent shadow-lg shadow-accent/25 transition-all hover:bg-accent-hover"
            >
              Criar minha oficina
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className="py-16 px-6 border-t border-border/50 bg-surface">
      <div className="mx-auto max-w-7xl">
        <div className="grid md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <span className="text-xl font-bold text-text tracking-tight">G{PRODUCT_NAME.slice(1)}</span>
            </div>
            <p className="text-sm text-text-muted max-w-xs leading-relaxed mb-6">
              Sistema de gestão de ordens de serviço para oficinas mecânicas. Do balcão à entrega, tudo em uma ordem só.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-text mb-6 uppercase tracking-tighter">Produto</h4>
            <ul className="space-y-3 text-sm text-text-muted">
              <li><Link href="/#recursos" className="hover:text-accent transition-colors">Recursos</Link></li>
              <li><Link href="/#modulos" className="hover:text-accent transition-colors">Módulos</Link></li>
              <li><Link href="/precos" className="hover:text-accent transition-colors">Preços</Link></li>
              <li><Link href="/ajuda" className="hover:text-accent transition-colors">Ajuda</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-text mb-6 uppercase tracking-tighter">Suporte</h4>
            <ul className="space-y-3 text-sm text-text-muted">
              <li>
                <a href="mailto:aroldo.brodrigues@gmail.com" className="hover:text-accent transition-colors flex items-center gap-2">
                  <Mail className="w-4 h-4" aria-hidden="true" /> aroldo.brodrigues@gmail.com
                </a>
              </li>
              <li>
                <a href="tel:+5585920144923" className="hover:text-accent transition-colors flex items-center gap-2">
                  <Phone className="w-4 h-4" aria-hidden="true" /> +55 (85) 92014-4923
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4" aria-hidden="true" /> Caucaia, CE - Brasil
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border/50 pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-xs text-text-muted">© 2026 GaragemOS. Todos os direitos reservados.</p>
          <div className="flex flex-wrap gap-4 text-xs text-text-muted">
            <Link href="/termos" className="hover:text-accent transition-colors">Termos de uso</Link>
            <span className="text-text-subtle">|</span>
            <Link href="/privacidade" className="hover:text-accent transition-colors">Política de privacidade</Link>
            <span className="text-text-subtle">|</span>
            <Link href="/privacidade#lgpd" className="hover:text-accent transition-colors">LGPD</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function LegalPageLayout({
  title,
  description,
  updatedAt,
  children,
}: {
  title: string;
  description: string;
  updatedAt: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-surface text-text antialiased">
      <Header />
      <div className="pt-28 pb-20 px-6">
        <article className="mx-auto max-w-3xl">
          <header className="mb-10 border-b border-border/50 pb-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-3">Legal</p>
            <h1 className="text-3xl md:text-4xl font-bold text-text mb-4">{title}</h1>
            <p className="text-base text-text-muted leading-relaxed mb-3">{description}</p>
            <p className="text-sm text-text-muted">Última atualização: {updatedAt}</p>
          </header>
          <div className="space-y-8 text-sm md:text-base leading-relaxed text-text-muted [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-text [&_h2]:mb-3 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-text [&_h3]:mb-2 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_li]:leading-relaxed [&_a]:text-accent [&_a]:underline [&_strong]:text-text">
            {children}
          </div>
        </article>
      </div>
      <Footer />
    </main>
  );
}
