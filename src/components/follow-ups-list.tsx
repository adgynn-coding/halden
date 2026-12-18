"use client";

import { IconBrandWhatsapp, IconPencil } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  addDaysToIsoDate,
  formatFrenchDate,
  isFollowUpOverdue,
} from "@/lib/dates";
import { applyOutboxToProspects, selectDueFollowUps } from "@/lib/offline/merge";
import {
  enqueueOutboxAction,
  readOutboxActions,
  subscribeOutboxChanges,
} from "@/lib/offline/store";
import type { CachedProspect } from "@/lib/offline/types";
import { StatusSelectOptions } from "@/components/status-select-options";
import {
  getStatusGroup,
  isClosedStatus,
  STATUS_LABELS,
  type ProspectStatus,
} from "@/lib/prospects/constants";
import { buildWhatsAppUrl, formatPhoneDisplay } from "@/lib/prospects/phone";

const QUICK_RESCHEDULE_DAYS = [1, 3, 7] as const;

export function FollowUpsList({
  initialProspects,
  todayAbidjan,
}: {
  initialProspects: CachedProspect[];
  todayAbidjan: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<CachedProspect[]>(initialProspects);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const applyPending = async () => {
      const outbox = await readOutboxActions();
      if (!active) return;
      if (outbox.length === 0) {
        setItems(initialProspects);
        return;
      }
      const merged = applyOutboxToProspects(initialProspects, outbox);
      setItems(selectDueFollowUps(merged, todayAbidjan));
    };
    void applyPending();

    const unsubscribe = subscribeOutboxChanges(() => {
      void applyPending();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [initialProspects, todayAbidjan]);

  const overdueCount = items.filter((p) =>
    isFollowUpOverdue(p.followUpDate, todayAbidjan),
  ).length;
  const dueTodayCount = items.length - overdueCount;

  const queueOfflineQuick = async (
    prospect: CachedProspect,
    payload: { status?: ProspectStatus; followUpDate?: string | null },
    successMessage: string,
  ) => {
    await enqueueOutboxAction({
      id: crypto.randomUUID(),
      kind: "quick",
      targetId: prospect.id,
      payload,
      createdAt: Date.now(),
    });
    setFeedback({
      tone: "success",
      text: `${successMessage} (en attente de synchro)`,
    });
  };

  const handleQuickPatch = async (
    prospect: CachedProspect,
    payload: { status?: ProspectStatus; followUpDate?: string | null },
    successMessage: string,
  ) => {
    setBusyId(prospect.id);
    setFeedback(null);

    try {
      if (
        (typeof navigator !== "undefined" && !navigator.onLine) ||
        prospect.id.startsWith("offline-")
      ) {
        await queueOfflineQuick(prospect, payload, successMessage);
        return;
      }

      const response = await fetch(`/api/prospects/${prospect.id}/quick`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        setFeedback({
          tone: "error",
          text: `Échec de la mise à jour pour ${prospect.name}.`,
        });
        return;
      }

      const data = (await response.json()) as {
        prospect: CachedProspect;
      };
      const updated = data.prospect;

      const stillDue =
        !isClosedStatus(updated.status) &&
        Boolean(updated.followUpDate) &&
        updated.followUpDate! <= todayAbidjan;

      setItems((prev) =>
        stillDue
          ? prev.map((row) => (row.id === updated.id ? updated : row))
          : prev.filter((row) => row.id !== updated.id),
      );
      setFeedback({ tone: "success", text: successMessage });
      router.refresh();
    } catch {
      await queueOfflineQuick(prospect, payload, successMessage);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Flat summary strip separated by 1px vertical hairline */}
      <section
        aria-label="Résumé des relances"
        className="grid grid-cols-2 border-y border-hairline"
      >
        <div className="py-5 pr-4">
          <p className="text-xs font-medium text-ink-muted">Aujourd&apos;hui</p>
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

      {feedback ? (
        <p
          role={feedback.tone === "error" ? "alert" : "status"}
          className={`border-l-2 py-1 pl-3 text-sm font-medium ${
            feedback.tone === "error"
              ? "border-danger text-danger"
              : "border-success text-success"
          }`}
        >
          {feedback.text}
        </p>
      ) : null}

      {items.length === 0 ? (
        <section className="border-b border-hairline pb-10">
          <h2 className="font-display text-lg font-bold text-ink">
            Aucune relance pour le {formatFrenchDate(todayAbidjan)}
          </h2>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Ajoutez un prospect ou planifiez une date depuis votre liste.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/prospects/new"
              className="btn-primary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
            >
              Nouveau prospect
            </Link>
            <Link
              href="/prospects"
              className="btn-secondary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
            >
              Voir les prospects
            </Link>
          </div>
        </section>
      ) : (
        <section aria-label="Prospects à relancer">
          <ul className="divide-y divide-hairline border-b border-hairline">
            {items.map((p) => {
              const overdue = isFollowUpOverdue(p.followUpDate, todayAbidjan);
              const isBusy = busyId === p.id;
              const isTempOffline = p.id.startsWith("offline-");
              const phase = getStatusGroup(p.status);
              return (
                <li key={p.id} className="row-interactive space-y-3 py-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                        <p className="font-medium text-ink">{p.name}</p>
                        <span className="text-xs text-ink-muted">
                          {p.businessType}
                        </span>
                        <span className="text-xs text-ink-muted">
                          {phase.label}
                        </span>
                        {p.pendingSync ? (
                          <span className="text-xs font-medium text-warning">
                            En attente de synchro
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                        <span className="tabular-nums">
                          {formatPhoneDisplay(p.phone)}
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

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={buildWhatsAppUrl(p.phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md px-3.5 text-sm font-medium"
                      >
                        <IconBrandWhatsapp
                          size={18}
                          stroke={1.5}
                          aria-hidden="true"
                        />
                        <span>WhatsApp</span>
                      </a>

                      <label htmlFor={`status-${p.id}`} className="sr-only">
                        Statut de {p.name}
                      </label>
                      <select
                        id={`status-${p.id}`}
                        value={p.status}
                        disabled={isBusy}
                        onChange={(e) => {
                          const nextStatus = e.target.value as ProspectStatus;
                          void handleQuickPatch(
                            p,
                            { status: nextStatus },
                            `${p.name} : ${STATUS_LABELS[nextStatus]}.`,
                          );
                        }}
                        className="min-h-11 rounded-md border border-hairline bg-subtle px-2.5 text-sm text-ink disabled:opacity-60"
                      >
                        <StatusSelectOptions />
                      </select>

                      <div
                        className="inline-flex items-center gap-1.5"
                        role="group"
                        aria-label={`Reporter la relance de ${p.name}`}
                      >
                        {QUICK_RESCHEDULE_DAYS.map((days) => {
                          const targetDate = addDaysToIsoDate(
                            todayAbidjan,
                            days,
                          );
                          return (
                            <button
                              key={days}
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                void handleQuickPatch(
                                  p,
                                  { followUpDate: targetDate },
                                  `${p.name} reporté au ${formatFrenchDate(targetDate)}.`,
                                );
                              }}
                              className="btn-secondary tabular-nums min-h-11 min-w-11 rounded-md px-2.5 text-xs font-medium disabled:opacity-60"
                            >
                              +{days}j
                            </button>
                          );
                        })}
                      </div>

                      {!isTempOffline ? (
                        <Link
                          href={`/prospects/${p.id}`}
                          aria-label={`Modifier ${p.name}`}
                          className="btn-secondary inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium"
                        >
                          <IconPencil
                            size={16}
                            stroke={1.5}
                            aria-hidden="true"
                          />
                          <span className="hidden sm:inline">Modifier</span>
                        </Link>
                      ) : null}
                    </div>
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
