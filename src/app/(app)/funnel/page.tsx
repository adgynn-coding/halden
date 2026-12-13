import Link from "next/link";
import { requireSession } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

export default async function FunnelPage() {
  await requireSession();

  return (
    <section className="max-w-xl border-y border-hairline py-8">
      <h2 className="font-display text-lg font-bold text-ink">
        Compteurs du funnel prévus en Phase 3
      </h2>
      <p className="mt-2 text-sm text-ink-secondary">
        Les étapes cumulées (Contacté, A répondu, Problème discuté, Démo, Vendu)
        calculées à partir de <code className="text-ink">highest_stage</code>{" "}
        seront activées dans la prochaine phase, juste après la validation du
        CRUD et de la normalisation des numéros.
      </p>
      <div className="mt-5">
        <Link
          href="/prospects"
          className="btn-secondary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
        >
          Retour aux prospects
        </Link>
      </div>
    </section>
  );
}
