"use client";

import Link from "next/link";
import { Mail, Phone, MapPin, Github, Twitter } from "lucide-react";
import { PRODUCT_NAME } from "@/lib/brand";
import { cn } from "@/lib/format";

export function PricingFooter() {
  return (
    <footer id="ajuda" className="py-16 px-6 border-t border-border/50">
      <div className="mx-auto max-w-7xl">
        <div className="grid md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <span className="text-xl font-bold text-text tracking-tight">G{PRODUCT_NAME.slice(1)}</span>
            </div>
            <p className="text-sm text-text-muted max-w-xs leading-relaxed mb-6">
              Sistema de gestão de ordens de serviço para oficinas mecânicas. Do balcão à entrega, tudo em uma ordem só.
            </p>
            <div className="flex gap-4">
              <a href="#" className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center text-text-muted hover:text-accent hover:border-accent transition-colors" aria-label="GitHub">
                <Github className="w-4 h-4" aria-hidden="true" />
              </a>
              <a href="#" className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center text-text-muted hover:text-accent hover:border-accent transition-colors" aria-label="Twitter">
                <Twitter className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-text mb-6 uppercase tracking-tighter">Recursos</h4>
            <ul className="space-y-3 text-sm text-text-muted">
              <li><Link href="/#recursos" className="hover:text-accent transition-colors">Cadastros</Link></li>
              <li><Link href="/#solucao" className="hover:text-accent transition-colors">Orçamento</Link></li>
              <li><Link href="/#jornada" className="hover:text-accent transition-colors">Evidências</Link></li>
              <li><Link href="/#modulos" className="hover:text-accent transition-colors">Catálogo & Estoque</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-text mb-6 uppercase tracking-tighter">Empresa</h4>
            <ul className="space-y-3 text-sm text-text-muted">
              <li><Link href="#" className="hover:text-accent transition-colors">Sobre nós</Link></li>
              <li><Link href="/precos" className="hover:text-accent transition-colors">Preços</Link></li>
              <li><Link href="#" className="hover:text-accent transition-colors">Blog</Link></li>
              <li><Link href="#" className="hover:text-accent transition-colors">Carreiras</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-text mb-6 uppercase tracking-tighter">Suporte</h4>
            <ul className="space-y-3 text-sm text-text-muted">
              <li>
                <Link href="#" className="hover:text-accent transition-colors flex items-center gap-2">
                  <Mail className="w-4 h-4" /> ajuda@garagemos.com
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-accent transition-colors flex items-center gap-2">
                  <Phone className="w-4 h-4" /> +55 (11) 3000-0000
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-accent transition-colors flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> São Paulo, SP - Brasil
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border/50 pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-xs text-text-muted">
            © 2026 GaragemOS. Todos os direitos reservados.
          </p>
          <div className="flex gap-4 text-xs text-text-muted">
            <Link href="#" className="hover:text-accent transition-colors">Termos de uso</Link>
            <span className="text-text-subtle">|</span>
            <Link href="#" className="hover:text-accent transition-colors">Política de privacidade</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}