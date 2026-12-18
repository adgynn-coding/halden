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
import {
  CHANNEL_LABELS,
  CHANNELS,
  getStatusGroup,
  getStatusGroupById,
  getStatusGroupId,
  isClosedStatus,
  isLostStatus,
  isStatusGroupId,
  STATUS_GROUPS,
  STATUS_LABELS,
  STATUSES,
  type Channel,
  type ProspectStatus,
  type StatusGroupId,
} from "@/lib/prospects/constants";
import { buildWhatsAppUrl, formatPhoneDisplay } from "@/lib/prospects/phone";

type GroupFilter = "all" | StatusGroupId;

function resolveInitialFilters(
  initialGroupFilter?: string,
  initialStatusFilter?: string,
): { group: GroupFilter; status: string } {
  if (initialStatusFilter === "lost_all") {
    return { group: "closed", status: "lost_all" };
  }
  if (
    initialStatusFilter &&
    (STATUSES as readonly string[]).includes(initialStatusFilter)
  ) {
    return {
      group: getStatusGroupId(initialStatusFilter),
      status: initialStatusFilter,
    };
  }
  if (initialGroupFilter && isStatusGroupId(initialGroupFilter)) {
    return { group: initialGroupFilter, status: "all" };
  }
  return { group: "all", status: "all" };
}

function getStatusToneClass(status: string): string {
  if (status === "sold") return "text-success";
  if (isLostStatus(status)) return "text-danger";
  return "text-ink";
}

export function ProspectsList({
  prospects: serverProspects,
  todayAbidjan,
  initialGroupFilter,
  initialStatusFilter,
}: {
  prospects: CachedProspect[];
  todayAbidjan: string;
  initialGroupFilter?: string;
  initialStatusFilter?: string;
}) {
  const initialFilters = resolveInitialFilters(
    initialGroupFilter,
    initialStatusFilter,
  );

  const [mergedProspects, setMergedProspects] =
    useState<CachedProspect[]>(serverProspects);
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState<GroupFilter>(
    initialFilters.group,
  );
  const [statusFilter, setStatusFilter] = useState<string>(
    initialFilters.status,
  );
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

  // Base list filtered by search + channel so phase/status tab counts stay live
  const searchAndChannelFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mergedProspects.filter((p) => {
      if (channelFilter !== "all" && p.channel !== channelFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.phone.includes(q.replace(/\s+/g, "")) ||
        p.businessType.toLowerCase().includes(q) ||
        p.problemNote.toLowerCase().includes(q)
      );
    });
  }, [mergedProspects, query, channelFilter]);

  const counts = useMemo(() => {
    const byGroup: Record<StatusGroupId, number> = {
      contact: 0,
      discussion: 0,
      offer: 0,
      closed: 0,
    };
    const byStatus = new Map<string, number>();
    let lostTotal = 0;

    for (const p of searchAndChannelFiltered) {
      const gId = getStatusGroupId(p.status);
      byGroup[gId] += 1;
      byStatus.set(p.status, (byStatus.get(p.status) ?? 0) + 1);
      if (isLostStatus(p.status)) {
        lostTotal += 1;
      }
    }

    return {
      total: searchAndChannelFiltered.length,
      byGroup,
      byStatus,
      lostTotal,
    };
  }, [searchAndChannelFiltered]);

  const filtered = useMemo(() => {
    return searchAndChannelFiltered.filter((p) => {
      if (groupFilter !== "all" && getStatusGroupId(p.status) !== groupFilter) {
        return false;
      }
      if (statusFilter === "lost_all") {
        return isLostStatus(p.status);
      }
      if (statusFilter !== "all" && p.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [searchAndChannelFiltered, groupFilter, statusFilter]);

  const activeGroup =
    groupFilter !== "all" ? getStatusGroupById(groupFilter) : undefined;

  const handleSelectGroup = (nextGroup: GroupFilter) => {
    setGroupFilter(nextGroup);
    setStatusFilter("all");
  };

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
    <div className="space-y-5">
      {/* Phase navigation tabs (separated context groups) */}
      <nav
        aria-label="Filtrer par phase"
        className="-mx-1 overflow-x-auto border-b border-hairline px-1 [touch-action:pan-x]"
      >
        <div role="tablist" className="flex min-w-max items-center gap-1">
          <button
            type="button"
            role="tab"
            aria-selected={groupFilter === "all"}
            onClick={() => handleSelectGroup("all")}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3.5 text-sm transition-[border-color,color] duration-150 ease-out ${
              groupFilter === "all"
                ? "border-accent font-medium text-ink"
                : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            <span>Tous</span>
            <span className="tabular-nums text-xs text-ink-muted">
              {counts.total}
            </span>
          </button>

          {STATUS_GROUPS.map((group) => {
            const isSelected = groupFilter === group.id;
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectGroup(group.id)}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3.5 text-sm transition-[border-color,color] duration-150 ease-out ${
                  isSelected
                    ? "border-accent font-medium text-ink"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                <span>{group.label}</span>
                <span className="tabular-nums text-xs text-ink-muted">
                  {counts.byGroup[group.id]}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Contextual sub-filters for the selected phase */}
      {activeGroup ? (
        <div
          role="group"
          aria-label={`Statuts dans ${activeGroup.label}`}
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            aria-pressed={statusFilter === "all"}
            onClick={() => setStatusFilter("all")}
            className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-xs transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] ${
              statusFilter === "all"
                ? "border-accent bg-surface-hover font-medium text-ink"
                : "border-hairline bg-canvas text-ink-secondary hover:bg-surface-hover hover:text-ink"
            }`}
          >
            <span>Tout dans {activeGroup.label}</span>
            <span className="tabular-nums text-ink-muted">
              {counts.byGroup[activeGroup.id]}
            </span>
          </button>

          {activeGroup.id === "closed" ? (
            <button
              type="button"
              aria-pressed={statusFilter === "lost_all"}
              onClick={() => setStatusFilter("lost_all")}
              className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-xs transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] ${
                statusFilter === "lost_all"
                  ? "border-danger bg-subtle font-medium text-danger"
                  : "border-hairline bg-canvas text-ink-secondary hover:bg-surface-hover hover:text-ink"
              }`}
            >
              <span>Tous les perdus</span>
              <span className="tabular-nums text-ink-muted">
                {counts.lostTotal}
              </span>
            </button>
          ) : null}

          {activeGroup.statuses.map((s) => {
            const isActive = statusFilter === s;
            const count = counts.byStatus.get(s) ?? 0;
            const activeClass =
              s === "sold"
                ? "border-success bg-subtle font-medium text-success"
                : isLostStatus(s)
                  ? "border-danger bg-subtle font-medium text-danger"
                  : "border-accent bg-surface-hover font-medium text-ink";

            return (
              <button
                key={s}
                type="button"
                aria-pressed={isActive}
                onClick={() => setStatusFilter(s)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-xs transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] ${
                  isActive
                    ? activeClass
                    : "border-hairline bg-canvas text-ink-secondary hover:bg-surface-hover hover:text-ink"
                }`}
              >
                <span>{STATUS_LABELS[s]}</span>
                <span className="tabular-nums text-ink-muted">{count}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Search, channel filter, and CSV import */}
      <div className="grid grid-cols-1 gap-3 border-b border-hairline pb-5 md:grid-cols-12">
        <div className="relative md:col-span-7">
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
        <div className="space-y-3 py-8">
          <p className="text-sm text-ink-secondary">
            Aucun prospect dans cette sélection.
          </p>
          {groupFilter !== "all" ||
          statusFilter !== "all" ||
          channelFilter !== "all" ||
          query.trim().length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setGroupFilter("all");
                setStatusFilter("all");
                setChannelFilter("all");
                setQuery("");
              }}
              className="btn-secondary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
            >
              Réinitialiser les filtres
            </button>
          ) : null}
        </div>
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
                  <th className="py-3 pr-4 font-medium">Phase et statut</th>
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
                  const phase = getStatusGroup(p.status);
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
                      <td className="py-3.5 pr-4 align-top">
                        <div
                          className={`font-medium ${getStatusToneClass(p.status)}`}
                        >
                          {STATUS_LABELS[p.status as ProspectStatus] ?? p.status}
                        </div>
                        <div className="text-xs text-ink-muted">
                          {phase.label}
                        </div>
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
              const phase = getStatusGroup(p.status);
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
                    <div className="shrink-0 text-right">
                      <p
                        className={`text-xs font-medium ${getStatusToneClass(p.status)}`}
                      >
                        {STATUS_LABELS[p.status as ProspectStatus] ?? p.status}
                      </p>
                      <p className="text-xs text-ink-muted">{phase.label}</p>
                    </div>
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
