import { eq } from "drizzle-orm";
import Link from "next/link";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { requireSession } from "@/lib/auth-session";
import { isLostStatus } from "@/lib/prospects/constants";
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
          Aucune donnée
        </h2>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Ajoutez votre premier prospect pour afficher le funnel.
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
    <div className="space-y-10">
      {/* 4 key figures */}
      <section
        aria-label="Synthèse"
        className="grid grid-cols-2 border-y border-hairline sm:grid-cols-4"
      >
        <div className="py-5 pr-4">
          <p className="text-xs text-ink-muted">Contactés</p>
          <p className="tabular-nums mt-1 font-display text-3xl font-bold text-ink">
            {summary.contactedCount}
          </p>
        </div>
        <div className="border-l border-hairline py-5 pl-5 pr-4">
          <p className="text-xs text-ink-muted">En cours</p>
          <p className="tabular-nums mt-1 font-display text-3xl font-bold text-ink">
            {summary.activeCount}
          </p>
        </div>
        <div className="border-t border-hairline py-5 pr-4 sm:border-l sm:border-t-0 sm:pl-5">
          <p className="text-xs text-ink-muted">Vendus</p>
          <p className="tabular-nums mt-1 font-display text-3xl font-bold text-success">
            {summary.soldCount}
          </p>
        </div>
        <div className="border-l border-t border-hairline py-5 pl-5 sm:border-t-0">
          <p className="text-xs text-ink-muted">Conversion</p>
          <p className="tabular-nums mt-1 font-display text-3xl font-bold text-ink">
            {summary.overallConversionRate} %
          </p>
        </div>
      </section>

      {/* Cumulative narrowing funnel across the 6 conversion milestones */}
      <section aria-label="Étapes du funnel" className="space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-ink">
            Conversion par étape
          </h2>
          <p className="text-sm text-ink-secondary">
            Chaque prospect compte jusqu&apos;à son étape maximale atteinte, y
            compris les perdus.
          </p>
        </div>

        <ol className="border-y border-hairline">
          {summary.stages.map((stage, index) => {
            const prevStage = index > 0 ? summary.stages[index - 1] : null;
            const isBottleneck = Boolean(
              summary.biggestDropOff &&
                prevStage &&
                summary.biggestDropOff.fromStage === prevStage.stage &&
                summary.biggestDropOff.toStage === stage.stage,
            );
            const barWidth =
              stage.count === 0 ? 0 : Math.max(stage.percentOfTotal, 6);

            return (
              <li key={stage.stage}>
                {index > 0 ? (
                  <div className="tabular-nums flex items-center justify-center gap-3 border-t border-hairline bg-subtle px-4 py-1.5 text-xs">
                    <span className="text-ink-muted">
                      {stage.conversionFromPrevious} %
                    </span>
                    {stage.droppedFromPrevious !== null &&
                    stage.droppedFromPrevious > 0 ? (
                      <span
                        className={
                          isBottleneck
                            ? "font-medium text-danger"
                            : "text-ink-muted"
                        }
                      >
                        -{stage.droppedFromPrevious}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <Link
                  href={`/prospects?status=${stage.stage}`}
                  className={`row-interactive block px-4 py-4 sm:px-5 ${
                    index > 0 ? "border-t border-hairline" : ""
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-display text-base font-bold text-ink">
                      {stage.label}
                    </span>
                    <div className="tabular-nums flex items-baseline gap-2">
                      <span className="font-display text-xl font-bold text-ink">
                        {stage.count}
                      </span>
                      <span className="text-xs text-ink-muted">
                        {stage.percentOfTotal} %
                      </span>
                    </div>
                  </div>

                  <div
                    className="mt-3 flex h-3 w-full items-center justify-center bg-surface-hover"
                    role="progressbar"
                    aria-label={`${stage.label} : ${stage.count} (${stage.percentOfTotal} %)`}
                    aria-valuenow={stage.percentOfTotal}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    {barWidth > 0 ? (
                      <div
                        className={`h-full ${
                          stage.stage === "sold" ? "bg-success" : "bg-accent"
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    ) : null}
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 4 separated phase breakdowns showing exact operational status distribution */}
      <section aria-label="Répartition par phase" className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-ink">
            Répartition par phase
          </h2>
          <p className="text-sm text-ink-secondary">
            Cliquez sur une phase ou un statut pour ouvrir la liste filtrée.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {summary.groups.map((group) => (
            <div key={group.id} className="space-y-2">
              <div className="flex items-baseline justify-between gap-3 border-b border-hairline pb-2.5">
                <Link
                  href={`/prospects?group=${group.id}`}
                  className="font-display text-base font-bold text-ink hover:underline"
                >
                  {group.label}
                </Link>
                <div className="tabular-nums flex items-baseline gap-2">
                  <span className="font-display text-lg font-bold text-ink">
                    {group.total}
                  </span>
                  <span className="text-xs text-ink-muted">
                    {group.percentOfAll} %
                  </span>
                </div>
              </div>

              <ul className="divide-y divide-hairline border-b border-hairline">
                {group.statuses.map((item) => {
                  const isSold = item.status === "sold";
                  const isLost = isLostStatus(item.status);
                  const barTone = isSold
                    ? "bg-success"
                    : isLost
                      ? "bg-danger"
                      : "bg-accent";
                  const labelTone =
                    item.count === 0
                      ? "text-ink-muted"
                      : isSold
                        ? "font-medium text-success"
                        : isLost
                          ? "font-medium text-danger"
                          : "font-medium text-ink";

                  return (
                    <li key={item.status}>
                      <Link
                        href={`/prospects?group=${group.id}&status=${item.status}`}
                        className="row-interactive block px-1 py-3"
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <span className={`text-sm ${labelTone}`}>
                            {item.label}
                          </span>
                          <div className="tabular-nums flex items-baseline gap-2">
                            <span
                              className={`text-sm ${
                                item.count === 0
                                  ? "text-ink-muted"
                                  : "font-medium text-ink"
                              }`}
                            >
                              {item.count}
                            </span>
                            <span className="w-10 text-right text-xs text-ink-muted">
                              {item.percentOfGroup} %
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 h-0.5 w-full bg-surface-hover">
                          {item.count > 0 ? (
                            <div
                              className={`h-full ${barTone}`}
                              style={{
                                width: `${Math.max(item.percentOfGroup, 4)}%`,
                              }}
                            />
                          ) : null}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Compact lost & pre-contact counters + direct links */}
      <section className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-6">
        <div className="tabular-nums flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-ink-secondary">
          <p>
            Perdus :{" "}
            <strong className="font-medium text-ink">{summary.lostCount}</strong>
          </p>
          {summary.toContactCount > 0 ? (
            <p>
              À contacter :{" "}
              <strong className="font-medium text-ink">
                {summary.toContactCount}
              </strong>
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {summary.toContactCount > 0 ? (
            <Link
              href="/prospects?group=contact&status=to_contact"
              className="btn-secondary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
            >
              Voir à contacter
            </Link>
          ) : null}
          <Link
            href={
              summary.lostCount > 0
                ? "/prospects?group=closed&status=lost_all"
                : "/prospects"
            }
            className="btn-secondary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
          >
            {summary.lostCount > 0 ? "Voir les perdus" : "Voir les prospects"}
          </Link>
        </div>
      </section>
    </div>
  );
}
