import { getPageMetadata } from "@/lib/metadata";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }) {
  const resolvedParams = await params;
  const path = `/catalogo/${resolvedParams.slug?.join("/") ?? ""}`;
  return getPageMetadata(path || "/catalogo/servicos");
}

export default function CatalogoLayout({ children }: { children: React.ReactNode }) {
  return children;
}