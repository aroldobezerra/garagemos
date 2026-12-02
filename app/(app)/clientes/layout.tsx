import { getPageMetadata } from "@/lib/metadata";

export const metadata = getPageMetadata("/clientes");

export default function ClientesLayout({ children }: { children: React.ReactNode }) {
  return children;
}