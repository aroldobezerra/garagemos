import { redirect } from "next/navigation";
import { PlatformShell } from "@/components/platform-shell";
import { isPlatformAdminEmail } from "@/lib/platform-admin";
import { getSupabaseServer } from "@/lib/supabase/server";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/entrar");
  if (!isPlatformAdminEmail(data.user.email)) redirect("/dashboard");
  return <PlatformShell>{children}</PlatformShell>;
}
