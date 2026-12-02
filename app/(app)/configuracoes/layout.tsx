import { getPageMetadata } from "@/lib/metadata";

export const metadata = getPageMetadata("/configuracoes");

export default function ConfiguracoesLayout({ children }: { children: React.ReactNode }) {
  return children;
}