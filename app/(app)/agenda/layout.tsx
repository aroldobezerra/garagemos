import { getPageMetadata } from "@/lib/metadata";

export const metadata = getPageMetadata("/agenda");

export default function AgendaLayout({ children }: { children: React.ReactNode }) {
  return children;
}