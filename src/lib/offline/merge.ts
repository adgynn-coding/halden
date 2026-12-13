import {
  resolveHighestStage,
  type FunnelStage,
  type ProspectStatus,
} from "@/lib/prospects/constants";
import type { CachedProspect, OutboxAction } from "./types";

/**
 * Purely applies queued offline outbox actions on top of server/cached prospects
 * so the UI reflects creates, edits, quick follow-up updates, and deletes immediately.
 */
export function applyOutboxToProspects(
  baseRows: readonly CachedProspect[],
  outbox: readonly OutboxAction[],
): CachedProspect[] {
  const byId = new Map<string, CachedProspect>();
  for (const row of baseRows) {
    byId.set(row.id, { ...row });
  }

  const ordered = [...outbox].sort((a, b) => a.createdAt - b.createdAt);

  for (const action of ordered) {
    const isoNow = new Date(action.createdAt).toISOString();

    if (action.kind === "create") {
      const highestStage = resolveHighestStage(
        "contacted",
        action.payload.status,
      );
      byId.set(action.tempId, {
        id: action.tempId,
        userId: "offline",
        name: action.payload.name,
        phone: action.payload.phone,
        businessType: action.payload.businessType,
        channel: action.payload.channel,
        status: action.payload.status,
        highestStage,
        problemNote: action.payload.problemNote,
        followUpDate: action.payload.followUpDate,
        createdAt: isoNow,
        updatedAt: isoNow,
        pendingSync: true,
      });
    } else if (action.kind === "update") {
      const current = byId.get(action.targetId);
      if (!current) continue;
      const highestStage = resolveHighestStage(
        current.highestStage as FunnelStage,
        action.payload.status,
      );
      byId.set(action.targetId, {
        ...current,
        name: action.payload.name,
        phone: action.payload.phone,
        businessType: action.payload.businessType,
        channel: action.payload.channel,
        status: action.payload.status,
        highestStage,
        problemNote: action.payload.problemNote,
        followUpDate: action.payload.followUpDate,
        updatedAt: isoNow,
        pendingSync: true,
      });
    } else if (action.kind === "quick") {
      const current = byId.get(action.targetId);
      if (!current) continue;
      const nextStatus: ProspectStatus =
        action.payload.status ?? (current.status as ProspectStatus);
      const highestStage = resolveHighestStage(
        current.highestStage as FunnelStage,
        nextStatus,
      );
      byId.set(action.targetId, {
        ...current,
        status: nextStatus,
        highestStage,
        followUpDate:
          action.payload.followUpDate !== undefined
            ? action.payload.followUpDate
            : current.followUpDate,
        updatedAt: isoNow,
        pendingSync: true,
      });
    } else if (action.kind === "delete") {
      byId.delete(action.targetId);
    }
  }

  return Array.from(byId.values()).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
}

/**
 * Filters merged prospects down to today/overdue follow-ups in Africa/Abidjan.
 */
export function selectDueFollowUps(
  rows: readonly CachedProspect[],
  todayAbidjan: string,
): CachedProspect[] {
  return rows
    .filter(
      (p) =>
        p.status !== "sold" &&
        p.status !== "lost" &&
        Boolean(p.followUpDate) &&
        p.followUpDate! <= todayAbidjan,
    )
    .sort((a, b) => {
      const dateCmp = (a.followUpDate ?? "").localeCompare(
        b.followUpDate ?? "",
      );
      return dateCmp !== 0 ? dateCmp : a.name.localeCompare(b.name);
    });
}
