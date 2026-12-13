import { count } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { getSession } from "@/lib/auth-session";
import { HaldenLogo } from "@/components/halden-logo";
import { LoginForm } from "@/components/login-form";
import { ThemeToggle } from "@/components/theme-toggle";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    redirect("/");
  }

  let canCreateOwner = false;
  if (process.env.ALLOW_SIGNUP === "true") {
    try {
      const db = getDb();
      const [row] = await db.select({ total: count() }).from(user);
      canCreateOwner = (row?.total ?? 0) === 0;
    } catch {
      canCreateOwner = false;
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="flex h-[60px] items-center justify-between border-b border-hairline px-4 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-ink"
        >
          <HaldenLogo size={22} />
          <span>Halden</span>
        </Link>
        <ThemeToggle compact />
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <div className="space-y-6 border-y border-hairline py-8">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-ink">
              {canCreateOwner ? "Créer le compte" : "Connexion"}
            </h1>
            <p className="text-sm text-ink-secondary">
              {canCreateOwner
                ? "Créez l'accès propriétaire, puis passez ALLOW_SIGNUP à false."
                : "Accédez à vos relances et vos prospects."}
            </p>
          </div>

          <LoginForm canCreateOwner={canCreateOwner} />
        </div>
      </main>
    </div>
  );
}
