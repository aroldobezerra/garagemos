import { getPageMetadata } from "@/lib/metadata";

export const metadata = getPageMetadata("/ordens-de-servico");

export default function OrdensLayout({ children }: { children: React.ReactNode }) {
  return children;
}