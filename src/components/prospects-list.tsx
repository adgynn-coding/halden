"use client";

import {
  IconBrandWhatsapp,
  IconPencil,
  IconSearch,
  IconUpload,
} from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatFrenchDate, isFollowUpOverdue } from "@/lib/dates";
import { applyOutboxToProspects } from "@/lib/offline/merge";
import {
  readOutboxActions,
  saveCachedProspects,
  subscribeOutboxChanges,
} from "@/lib/offline/store";
import type { CachedProspect } from "@/lib/offline/types";
import { StatusSelectOptions } from "@/components/status-select-options";
import {
  CHANNEL_LABELS,
  CHANNELS,
  isClosedStatus,
  isLostStatus,
  STATUS_LABELS,
  STATUSES,
  type Channel,
  type ProspectStatus,
} from "@/lib/prospects/constants";
import { buildWhatsAppUrl, formatPhoneDisplay } from "@/lib/prospects/phone";

export function ProspectsList({
  prospects: serverProspects,
  todayAbidjan,
  initialStatusFilter,
}: {
  prospects: CachedProspect[];
  todayAbidjan: string;
  initialStatusFilter?: string;
}) {
  const validInitialStatus =
    initialStatusFilter &&
    (initialStatusFilter === "lost_all" ||
      (STATUSES as readonly string[]).includes(initialStatusFilter))
      ? initialStatusFilter
      : "all";

  const [mergedProspects, setMergedProspects] =
    useState<CachedProspect[]>(serverProspects);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(validInitialStatus);
  const [channelFilter, setChannelFilter] = useState<string>("all");

  useEffect(() => {
    let active = true;
    const syncLocalView = async () => {
      await saveCachedProspects(serverProspects);
      const outbox = await readOutboxActions();
      if (active) {
        setMergedProspects(applyOutboxToProspects(serverProspects, outbox));
      }
    };
    void syncLocalView();

    const unsubscribe = subscribeOutboxChanges(() => {
      void readOutboxActions().then((outbox) => {
        if (active) {
          setMergedProspects(applyOutboxToProspects(serverProspects, outbox));
        }
      });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [serverProspects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mergedProspects.filter((p) => {
      if (statusFilter === "lost_all") {
        if (!isLostStatus(p.status)) return false;
      } else if (statusFilter !== "all" && p.status !== statusFilter) {
        return false;
      }
      if (channelFilter !== "all" && p.channel !== channelFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.phone.includes(q.replace(/\s+/g, "")) ||
        p.businessType.toLowerCase().includes(q) ||
        p.problemNote.toLowerCase().includes(q)
      );
    });
  }, [mergedProspects, query, statusFilter, channelFilter]);

  if (mergedProspects.length === 0) {
    return (
      <section className="border-y border-hairline py-10">
        <h2 className="font-display text-lg font-bold text-ink">
          Aucun prospect
        </h2>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Ajoutez votre premier contact pour suivre vos relances.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/prospects/new"
            className="btn-primary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
          >
            Nouveau prospect
          </Link>
          <Link
            href="/prospects/import"
            className="btn-secondary inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-medium"
          >
            <IconUpload size={18} stroke={1.5} aria-hidden="true" />
            <span>Importer CSV</span>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <div className="grid grid-cols-1 gap-3 border-b border-hairline pb-5 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <IconSearch
            size={18}
            stroke={1.5}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <label htmlFor="prospect-search" className="sr-only">
            Rechercher un prospect
          </label>
          <input
            id="prospect-search"
            type="search"
            inputMode="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher (nom, numéro, activité)"
            className="min-h-11 w-full rounded-md border border-hairline bg-subtle pl-10 pr-3 text-ink placeholder:text-ink-muted"
          />
        </div>

        <div className="md:col-span-3">
          <label htmlFor="status-filter" className="sr-only">
            Filtrer par statut
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-11 w-full rounded-md border border-hairline bg-subtle px-3 text-ink"
          >
            <option value="all">Tous les statuts</option>
            <option value="lost_all">Tous les perdus</option>
            <StatusSelectOptions />
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="channel-filter" className="sr-only">
            Filtrer par canal
          </label>
          <select
            id="channel-filter"
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="min-h-11 w-full rounded-md border border-hairline bg-subtle px-3 text-ink"
          >
            <option value="all">Tous les canaux</option>
            {CHANNELS.map((c) => (
              <option key={c} value={c}>
                {CHANNEL_LABELS[c]}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <Link
            href="/prospects/import"
            className="btn-secondary inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium"
          >
            <IconUpload size={18} stroke={1.5} aria-hidden="true" />
            <span>Importer CSV</span>
          </Link>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-8 text-sm text-ink-secondary">
          Aucun résultat pour ces filtres.
        </p>
      ) : (
        <>
          {/* Desktop flat hairline table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-hairline text-xs font-medium text-ink-muted">
                  <th className="py-3 pr-4 font-medium">Prospect</th>
                  <th className="py-3 pr-4 font-medium">Téléphone</th>
                  <th className="py-3 pr-4 font-medium">Canal</th>
                  <th className="py-3 pr-4 font-medium">Statut</th>
                  <th className="py-3 pr-4 font-medium">Relance</th>
                  <th className="py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filtered.map((p) => {
                  const overdue =
                    !isClosedStatus(p.status) &&
                    isFollowUpOverdue(p.followUpDate, todayAbidjan);
                  const isTempOffline = p.id.startsWith("offline-");
                  return (
                    <tr key={p.id} className="row-interactive">
                      <td className="py-3.5 pr-4 align-top">
                        <div className="font-medium text-ink">{p.name}</div>
                        <div className="text-xs text-ink-muted">
                          {p.businessType}
                        </div>
                        {p.pendingSync ? (
                          <div className="mt-0.5 text-xs font-medium text-warning">
                            En attente de synchro
                          </div>
                        ) : null}
                      </td>
                      <td className="tabular-nums py-3.5 pr-4 align-top text-ink-secondary">
                        {formatPhoneDisplay(p.phone)}
                      </td>
                      <td className="py-3.5 pr-4 align-top text-ink-secondary">
                        {CHANNEL_LABELS[p.channel as Channel] ?? p.channel}
                      </td>
                      <td className="py-3.5 pr-4 align-top font-medium text-ink">
                        {STATUS_LABELS[p.status as ProspectStatus] ?? p.status}
                      </td>
                      <td
                        className={`tabular-nums py-3.5 pr-4 align-top ${
                          overdue
                            ? "font-medium text-danger"
                            : "text-ink-secondary"
                        }`}
                      >
                        {formatFrenchDate(p.followUpDate)}
                      </td>
                      <td className="py-3.5 text-right align-top">
                        <div className="inline-flex items-center gap-2">
                          <a
                            href={buildWhatsAppUrl(p.phone)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-secondary inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium"
                          >
                            <IconBrandWhatsapp
                              size={16}
                              stroke={1.5}
                              aria-hidden="true"
                            />
                            <span>WhatsApp</span>
                          </a>
                          {!isTempOffline ? (
                            <Link
                              href={`/prospects/${p.id}`}
                              className="btn-secondary inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium"
                            >
                              <IconPencil
                                size={16}
                                stroke={1.5}
                                aria-hidden="true"
                              />
                              <span>Modifier</span>
                            </Link>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked hairline list */}
          <ul className="divide-y divide-hairline border-y border-hairline md:hidden">
            {filtered.map((p) => {
              const overdue =
                !isClosedStatus(p.status) &&
                isFollowUpOverdue(p.followUpDate, todayAbidjan);
              const isTempOffline = p.id.startsWith("offline-");
              return (
                <li key={p.id} className="space-y-3 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{p.name}</p>
                      <p className="truncate text-xs text-ink-muted">
                        {p.businessType}
                      </p>
                      {p.pendingSync ? (
                        <p className="mt-0.5 text-xs font-medium text-warning">
                          En attente de synchro
                        </p>
                      ) : null}
                    </div>
                    <span className="shrink-0 text-xs font-medium text-ink">
                      {STATUS_LABELS[p.status as ProspectStatus] ?? p.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
                    <span className="tabular-nums">
                      {formatPhoneDisplay(p.phone)}
                    </span>
                    <span className={overdue ? "font-medium text-danger" : ""}>
                      Relance : {formatFrenchDate(p.followUpDate)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={buildWhatsAppUrl(p.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium"
                    >
                      <IconBrandWhatsapp
                        size={18}
                        stroke={1.5}
                        aria-hidden="true"
                      />
                      <span>WhatsApp</span>
                    </a>
                    {!isTempOffline ? (
                      <Link
                        href={`/prospects/${p.id}`}
                        className="btn-secondary inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium"
                      >
                        <IconPencil size={18} stroke={1.5} aria-hidden="true" />
                        <span>Modifier</span>
                      </Link>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
