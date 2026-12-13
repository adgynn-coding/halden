import { AppShell } from "@/components/app-shell";
import { requireSession } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();
  return <AppShell userName={session.user.name}>{children}</AppShell>;
}
