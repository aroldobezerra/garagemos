import { getPageMetadata } from "@/lib/metadata";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }) {
  const resolvedParams = await params;
  const path = `/${resolvedParams.slug?.join("/") ?? ""}`;
  return getPageMetadata(path || "/entrar");
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}