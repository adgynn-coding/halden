import { eq } from "drizzle-orm";
import Link from "next/link";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { requireSession } from "@/lib/auth-session";
import { computeFunnelSummary } from "@/lib/prospects/funnel";

export const dynamic = "force-dynamic";

export default async function FunnelPage() {
  const session = await requireSession();
  const db = getDb();

  const rows = await db
    .select({
      status: prospects.status,
      highestStage: prospects.highestStage,
    })
    .from(prospects)
    .where(eq(prospects.userId, session.user.id));

  const summary = computeFunnelSummary(rows);

  if (summary.totalProspects === 0) {
    return (
      <section className="border-y border-hairline py-10">
        <h2 className="font-display text-lg font-bold text-ink">
          Aucune donnée de conversion
        </h2>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Enregistrez vos premiers prospects pour suivre vos taux de passage par
          étape.
        </p>
        <div className="mt-5">
          <Link
            href="/prospects/new"
            className="btn-primary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
          >
            Nouveau prospect
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      {/* Flat 4-metric strip separated by 1px hairlines */}
      <section
        aria-label="Synthèse"
        className="grid grid-cols-2 border-y border-hairline sm:grid-cols-4"
      >
        <div className="py-5 pr-4">
          <p className="text-xs font-medium text-ink-muted">Total</p>
          <p className="tabular-nums mt-1 font-display text-3xl font-bold text-ink">
            {summary.totalProspects}
          </p>
        </div>
        <div className="border-l border-hairline py-5 pl-5 pr-4">
          <p className="text-xs font-medium text-ink-muted">Actifs</p>
          <p className="tabular-nums mt-1 font-display text-3xl font-bold text-ink">
            {summary.activeCount}
          </p>
        </div>
        <div className="border-t border-hairline py-5 pr-4 sm:border-l sm:border-t-0 sm:pl-5">
          <p className="text-xs font-medium text-ink-muted">Vendus</p>
          <p className="tabular-nums mt-1 font-display text-3xl font-bold text-success">
            {summary.soldCount}
          </p>
        </div>
        <div className="border-l border-t border-hairline py-5 pl-5 sm:border-t-0">
          <p className="text-xs font-medium text-ink-muted">Perdus</p>
          <p className="tabular-nums mt-1 font-display text-3xl font-bold text-ink-secondary">
            {summary.lostCount}
          </p>
        </div>
      </section>

      {/* Cumulative funnel stages */}
      <section aria-label="Étapes cumulées" className="space-y-1">
        <div className="flex items-baseline justify-between pb-3">
          <h2 className="font-display text-base font-bold text-ink">
            Passage par étape
          </h2>
          <p className="text-xs text-ink-muted">
            Les prospects perdus restent comptés dans les étapes atteintes.
          </p>
        </div>

        <ol className="divide-y divide-hairline border-y border-hairline">
          {summary.stages.map((stage) => (
            <li key={stage.stage} className="space-y-2.5 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-ink">
                  {stage.label}
                </span>
                <div className="tabular-nums flex items-baseline gap-4 text-sm">
                  <span className="font-display text-lg font-bold text-ink">
                    {stage.count}
                  </span>
                  <span className="text-xs text-ink-muted">
                    {stage.percentOfTotal} % du total
                  </span>
                  {stage.conversionFromPrevious !== null ? (
                    <span className="min-w-20 text-right text-xs font-medium text-ink-secondary">
                      {stage.conversionFromPrevious} % étape préc.
                    </span>
                  ) : (
                    <span className="min-w-20 text-right text-xs text-ink-muted">
                      Base
                    </span>
                  )}
                </div>
              </div>

              {/* Flat solid bar, zero gradients */}
              <div
                className="h-1.5 w-full bg-surface-hover"
                role="progressbar"
                aria-label={stage.label}
                aria-valuenow={stage.percentOfTotal}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-accent"
                  style={{ width: `${stage.percentOfTotal}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      </section>

      {summary.biggestDropOff ? (
        <section className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-6">
          <p className="text-sm text-ink-secondary">
            Perte principale entre{" "}
            <strong className="font-medium text-ink">
              {summary.biggestDropOff.fromLabel}
            </strong>{" "}
            et{" "}
            <strong className="font-medium text-ink">
              {summary.biggestDropOff.toLabel}
            </strong>{" "}
            :{" "}
            <span className="tabular-nums font-medium text-ink">
              {summary.biggestDropOff.dropped}
            </span>{" "}
            {summary.biggestDropOff.dropped > 1 ? "prospects" : "prospect"}.
          </p>
          <Link
            href="/prospects"
            className="btn-secondary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
          >
            Voir les prospects
          </Link>
        </section>
      ) : null}
    </div>
  );
}
