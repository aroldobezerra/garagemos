import type { Metadata } from "next";
import { PRODUCT_NAME } from "./brand";

const baseUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const siteConfig = {
  name: PRODUCT_NAME,
  description: "Gestão de ordens de serviço para oficinas mecânicas.",
  url: baseUrl,
  ogImage: `${baseUrl}/og-image.png`,
};

export function generatePageMetadata({
  title,
  description,
  path,
  noIndex = false,
}: {
  title: string;
  description?: string;
  path?: string;
  noIndex?: boolean;
}): Metadata {
  const fullTitle = `${title} | ${PRODUCT_NAME}`;
  const fullDescription = description ?? siteConfig.description;
  const url = path ? `${baseUrl}${path}` : baseUrl;

  return {
    title: fullTitle,
    description: fullDescription,
    metadataBase: new URL(baseUrl),
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url,
      title: fullTitle,
      description: fullDescription,
      siteName: PRODUCT_NAME,
      images: [
        {
          url: siteConfig.ogImage,
          width: 1200,
          height: 630,
          alt: PRODUCT_NAME,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: fullDescription,
      images: [siteConfig.ogImage],
    },
    robots: {
      index: !noIndex,
      follow: !noIndex,
    },
  };
}

export const pageMetadata: Record<string, Metadata> = {
  "/dashboard": generatePageMetadata({
    title: "Visão geral",
    description: "Painel principal com ordens abertas, agendamentos e métricas da oficina.",
    path: "/dashboard",
  }),
  "/ordens-de-servico": generatePageMetadata({
    title: "Ordens de serviço",
    description: "Liste, busque e gerencie todas as ordens de serviço da oficina.",
    path: "/ordens-de-servico",
  }),
  "/ordens-de-servico/novo": generatePageMetadata({
    title: "Nova ordem de serviço",
    description: "Abra um novo atendimento vinculando cliente e veículo.",
    path: "/ordens-de-servico/novo",
    noIndex: true,
  }),
  "/clientes": generatePageMetadata({
    title: "Clientes",
    description: "Cadastre e gerencie clientes e suas informações de contato.",
    path: "/clientes",
  }),
  "/clientes/novo": generatePageMetadata({
    title: "Novo cliente",
    description: "Cadastre um novo cliente (pessoa física ou jurídica).",
    path: "/clientes/novo",
    noIndex: true,
  }),
  "/veiculos": generatePageMetadata({
    title: "Veículos",
    description: "Gerencie a frota de veículos vinculada aos clientes.",
    path: "/veiculos",
  }),
  "/veiculos/novo": generatePageMetadata({
    title: "Novo veículo",
    description: "Cadastre um novo veículo para um cliente existente.",
    path: "/veiculos/novo",
    noIndex: true,
  }),
  "/kanban": generatePageMetadata({
    title: "Quadro de atendimentos",
    description: "Visualize as ordens de serviço organizadas por situação (Kanban).",
    path: "/kanban",
  }),
  "/agenda": generatePageMetadata({
    title: "Agenda e alertas",
    description: "Gerencie agendamentos e envie lembretes por SMS ou e-mail.",
    path: "/agenda",
  }),
  "/catalogo/servicos": generatePageMetadata({
    title: "Catálogo de serviços",
    description: "Gerencie os serviços oferecidos pela oficina com preços padronizados.",
    path: "/catalogo/servicos",
  }),
  "/catalogo/produtos": generatePageMetadata({
    title: "Catálogo de produtos",
    description: "Gerencie o estoque de produtos com controle de quantidade e custo.",
    path: "/catalogo/produtos",
  }),
  "/configuracoes": generatePageMetadata({
    title: "Configurações",
    description: "Configure situações, localizações, setores, formas de pagamento e equipe.",
    path: "/configuracoes",
  }),
  "/entrar": generatePageMetadata({
    title: "Entrar",
    description: "Acesse sua conta na oficina.",
    path: "/entrar",
    noIndex: true,
  }),
  "/esqueci-senha": generatePageMetadata({
    title: "Recuperar senha",
    description: "Solicite um link para redefinir a senha da sua conta.",
    path: "/esqueci-senha",
    noIndex: true,
  }),
  "/redefinir-senha": generatePageMetadata({
    title: "Criar nova senha",
    description: "Crie uma nova senha para acessar a sua conta.",
    path: "/redefinir-senha",
    noIndex: true,
  }),
  "/comecar": generatePageMetadata({
    title: "Começar grátis",
    description: "Crie sua conta e comece a usar o sistema gratuitamente.",
    path: "/comecar",
  }),
};

export function getPageMetadata(pathname: string): Metadata {
  // Exact match first
  if (pageMetadata[pathname]) return pageMetadata[pathname];

  // Dynamic routes
  if (pathname.startsWith("/ordens-de-servico/")) {
    return generatePageMetadata({
      title: "Ordem de serviço",
      description: "Detalhes da ordem de serviço, orçamento, pagamentos e anexos.",
      path: pathname,
      noIndex: true,
    });
  }
  if (pathname.startsWith("/clientes/")) {
    return generatePageMetadata({
      title: "Editar cliente",
      description: "Atualize os dados do cliente.",
      path: pathname,
      noIndex: true,
    });
  }
  if (pathname.startsWith("/veiculos/")) {
    return generatePageMetadata({
      title: "Editar veículo",
      description: "Atualize os dados do veículo.",
      path: pathname,
      noIndex: true,
    });
  }

  // Default
  return generatePageMetadata({
    title: PRODUCT_NAME,
    description: siteConfig.description,
    path: pathname,
  });
}