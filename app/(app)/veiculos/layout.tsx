import { getPageMetadata } from "@/lib/metadata";

export const metadata = getPageMetadata("/veiculos");

export default function VeiculosLayout({ children }: { children: React.ReactNode }) {
  return children;
}