import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://garagemos.vercel.app").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  const isProduction = process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";

  // Em previews/ambientes não-produtivos, evita indexação.
  if (!isProduction) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/precos", "/ajuda", "/termos", "/privacidade", "/comecar", "/entrar", "/esqueci-senha", "/redefinir-senha"],
        disallow: ["/api/", "/dashboard", "/ordens-de-servico", "/clientes", "/veiculos", "/catalogo", "/configuracoes", "/agenda", "/kanban", "/financeiro", "/relatorios", "/admin", "/platform-admin", "/alterar-senha", "/relacionamento", "/compras", "/estoque", "/orcamentos", "/contas", "/cobranca", "/contratos", "/fornecedores", "/fiscal", "/leitura-de-placa", "/minha-agenda", "/app-mobile", "/site-da-oficina", "/cautelas", "/acesso-legado", "/auth/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
