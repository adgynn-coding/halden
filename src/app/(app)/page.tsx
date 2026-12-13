import { IconBrandWhatsapp, IconPencil } from "@tabler/icons-react";
import { and, asc, eq, lte, notInArray } from "drizzle-orm";
import Link from "next/link";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { requireSession } from "@/lib/auth-session";
import {
  formatFrenchDate,
  getTodayAbidjan,
  isFollowUpOverdue,
} from "@/lib/dates";
import { STATUS_LABELS, type ProspectStatus } from "@/lib/prospects/constants";
import { buildWhatsAppUrl, formatPhoneDisplay } from "@/lib/prospects/phone";

export const dynamic = "force-dynamic";

export default async function FollowUpTodayPage() {
  const session = await requireSession();
  const today = getTodayAbidjan();
  const db = getDb();

  const dueProspects = await db
    .select()
    .from(prospects)
    .where(
      and(
        eq(prospects.userId, session.user.id),
        lte(prospects.followUpDate, today),
        notInArray(prospects.status, ["sold", "lost"]),
      ),
    )
    .orderBy(asc(prospects.followUpDate), asc(prospects.name));

  const overdueCount = dueProspects.filter((p) =>
    isFollowUpOverdue(p.followUpDate, today),
  ).length;
  const dueTodayCount = dueProspects.length - overdueCount;

  return (
    <div className="space-y-8">
      {/* Flat summary strip separated by 1px vertical hairline */}
      <section
        aria-label="Résumé des relances"
        className="grid grid-cols-2 border-y border-hairline"
      >
        <div className="py-5 pr-4">
          <p className="text-xs font-medium text-ink-muted">
            Prévues aujourd&apos;hui
          </p>
          <p className="tabular-nums mt-1 font-display text-3xl font-bold text-ink">
            {dueTodayCount}
          </p>
        </div>
        <div className="border-l border-hairline py-5 pl-6">
          <p className="text-xs font-medium text-ink-muted">En retard</p>
          <p
            className={`tabular-nums mt-1 font-display text-3xl font-bold ${
              overdueCount > 0 ? "text-danger" : "text-ink"
            }`}
          >
            {overdueCount}
          </p>
        </div>
      </section>

      {dueProspects.length === 0 ? (
        <section className="border-b border-hairline pb-10">
          <h2 className="font-display text-lg font-bold text-ink">
            Aucune relance en attente pour le {formatFrenchDate(today)}
          </h2>
          <p className="mt-2 max-w-lg text-sm text-ink-secondary">
            Ajoutez un nouveau prospect ou vérifiez vos contacts enregistrés
            pour planifier vos prochains rappels.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/prospects/new"
              className="btn-primary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
            >
              Ajouter un prospect
            </Link>
            <Link
              href="/prospects"
              className="btn-secondary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
            >
              Voir tous les prospects
            </Link>
          </div>
        </section>
      ) : (
        <section aria-label="Liste des prospects à relancer">
          <ul className="divide-y divide-hairline border-b border-hairline">
            {dueProspects.map((p) => {
              const overdue = isFollowUpOverdue(p.followUpDate, today);
              return (
                <li
                  key={p.id}
                  className="row-interactive flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <p className="font-medium text-ink">{p.name}</p>
                      <span className="text-xs text-ink-muted">
                        {p.businessType}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                      <span className="tabular-nums">
                        {formatPhoneDisplay(p.phone)}
                      </span>
                      <span>
                        {STATUS_LABELS[p.status as ProspectStatus] ?? p.status}
                      </span>
                      <span
                        className={`tabular-nums ${
                          overdue ? "font-medium text-danger" : ""
                        }`}
                      >
                        {overdue ? "En retard : " : "Aujourd'hui : "}
                        {formatFrenchDate(p.followUpDate)}
                      </span>
                    </div>
                    {p.problemNote ? (
                      <p className="line-clamp-2 text-xs text-ink-muted">
                        {p.problemNote}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={buildWhatsAppUrl(p.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md px-3.5 text-sm font-medium sm:flex-none"
                    >
                      <IconBrandWhatsapp
                        size={18}
                        stroke={1.5}
                        aria-hidden="true"
                      />
                      <span>WhatsApp</span>
                    </a>
                    <Link
                      href={`/prospects/${p.id}`}
                      className="btn-secondary inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md px-3.5 text-sm font-medium sm:flex-none"
                    >
                      <IconPencil size={18} stroke={1.5} aria-hidden="true" />
                      <span>Mettre à jour</span>
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
