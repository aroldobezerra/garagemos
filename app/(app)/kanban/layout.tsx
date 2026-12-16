import { getPageMetadata } from "@/lib/metadata";

export const metadata = getPageMetadata("/kanban");

export default function KanbanLayout({ children }: { children: React.ReactNode }) {
  return children;
}