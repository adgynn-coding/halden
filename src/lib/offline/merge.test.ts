import { describe, expect, it } from "vitest";
import { applyOutboxToProspects, selectDueFollowUps } from "./merge";
import type { CachedProspect, OutboxAction } from "./types";

const BASE_PROSPECT: CachedProspect = {
  id: "p-1",
  userId: "u-1",
  name: "Pharmacie Plateau",
  phone: "0701020304",
  businessType: "Pharmacie",
  channel: "visit",
  status: "contacted",
  highestStage: "contacted",
  problemNote: "",
  followUpDate: "2026-12-13",
  createdAt: "2026-12-10T10:00:00.000Z",
  updatedAt: "2026-12-10T10:00:00.000Z",
};

describe("applyOutboxToProspects", () => {
  it("adds offline-created prospects with pendingSync=true and supports follow-up edits", () => {
    const outbox: OutboxAction[] = [
      {
        id: "act-1",
        kind: "create",
        tempId: "offline-1",
        createdAt: 1797193200000,
        payload: {
          name: "Salon Cocody",
          phone: "0512345678",
          businessType: "Coiffure",
          channel: "whatsapp",
          status: "replied",
          problemNote: "Rendez-vous",
          followUpDate: "2026-12-13",
        },
      },
      {
        id: "act-2",
        kind: "quick",
        targetId: "offline-1",
        createdAt: 1797193260000,
        payload: { status: "demo", followUpDate: "2026-12-16" },
      },
    ];

    const merged = applyOutboxToProspects([BASE_PROSPECT], outbox);
    expect(merged).toHaveLength(2);
    const created = merged.find((p) => p.id === "offline-1");
    expect(created).toMatchObject({
      name: "Salon Cocody",
      status: "demo",
      highestStage: "demo",
      followUpDate: "2026-12-16",
      pendingSync: true,
    });
  });

  it("preserves highest_stage on offline quick mark-as-lost and removes deleted prospects", () => {
    const outbox: OutboxAction[] = [
      {
        id: "act-1",
        kind: "quick",
        targetId: "p-1",
        createdAt: 1797193200000,
        payload: { status: "demo" },
      },
      {
        id: "act-2",
        kind: "quick",
        targetId: "p-1",
        createdAt: 1797193210000,
        payload: { status: "lost" },
      },
    ];

    const merged = applyOutboxToProspects([BASE_PROSPECT], outbox);
    expect(merged[0].status).toBe("lost");
    expect(merged[0].highestStage).toBe("demo");
    expect(merged[0].pendingSync).toBe(true);

    const afterDelete = applyOutboxToProspects(merged, [
      {
        id: "act-3",
        kind: "delete",
        targetId: "p-1",
        createdAt: 1797193220000,
      },
    ]);
    expect(afterDelete).toHaveLength(0);
  });

  it("filters due follow-ups accurately from merged offline state", () => {
    const due = selectDueFollowUps(
      [
        BASE_PROSPECT,
        { ...BASE_PROSPECT, id: "p-2", followUpDate: "2026-12-20" },
        { ...BASE_PROSPECT, id: "p-3", status: "sold", followUpDate: "2026-12-12" },
        {
          ...BASE_PROSPECT,
          id: "p-4",
          status: "lost_budget",
          followUpDate: "2026-12-12",
        },
        {
          ...BASE_PROSPECT,
          id: "p-5",
          status: "decision_maker_absent",
          followUpDate: "2026-12-13",
        },
      ],
      "2026-12-13",
    );
    expect(due.map((p) => p.id)).toEqual(["p-1", "p-5"]);
  });
});
