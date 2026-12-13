import Link from "next/link";
import { requireSession } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

export default async function FunnelPage() {
  await requireSession();

  return (
    <section className="max-w-xl border-y border-hairline py-8">
      <h2 className="font-display text-lg font-bold text-ink">
        Funnel disponible en Phase 3
      </h2>
      <p className="mt-1.5 text-sm text-ink-secondary">
        Les compteurs par étape (Contacté à Vendu) seront activés à l&apos;étape
        suivante.
      </p>
      <div className="mt-5">
        <Link
          href="/prospects"
          className="btn-secondary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
        >
          Voir les prospects
        </Link>
      </div>
    </section>
  );
}
