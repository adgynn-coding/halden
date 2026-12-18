import { describe, expect, it } from "vitest";
import { computeFunnelSummary } from "./funnel";

describe("computeFunnelSummary", () => {
  it("returns zeroed counts when there are no prospects", () => {
    const summary = computeFunnelSummary([]);
    expect(summary.totalProspects).toBe(0);
    expect(summary.toContactCount).toBe(0);
    expect(summary.contactedCount).toBe(0);
    expect(summary.activeCount).toBe(0);
    expect(summary.soldCount).toBe(0);
    expect(summary.lostCount).toBe(0);
    expect(summary.overallConversionRate).toBe(0);
    expect(summary.biggestDropOff).toBeNull();
    expect(summary.stages.map((s) => s.count)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(summary.stages.map((s) => s.currentCount)).toEqual([
      0, 0, 0, 0, 0, 0,
    ]);
    expect(summary.stages[0].conversionFromPrevious).toBeNull();
    expect(summary.stages[0].droppedFromPrevious).toBeNull();
    expect(summary.stages[1].conversionFromPrevious).toBe(0);
  });

  it("counts all lost reasons in every reached stage and excludes to_contact from contacted conversion rates", () => {
    const summary = computeFunnelSummary([
      { status: "to_contact", highestStage: "to_contact" },
      { status: "no_answer", highestStage: "contacted" },
      { status: "replied", highestStage: "replied" },
      { status: "lost_budget", highestStage: "proposal_sent" },
      { status: "sold", highestStage: "sold" },
    ]);

    expect(summary.totalProspects).toBe(5);
    expect(summary.toContactCount).toBe(1);
    expect(summary.contactedCount).toBe(4);
    expect(summary.activeCount).toBe(3);
    expect(summary.soldCount).toBe(1);
    expect(summary.lostCount).toBe(1);
    expect(summary.overallConversionRate).toBe(25);

    // Cumulative: Contacted 4, Replied 3, Problem discussed 2, Demo 2, Proposal sent 2, Sold 1
    expect(summary.stages.map((s) => s.count)).toEqual([4, 3, 2, 2, 2, 1]);
    // Currently active/sold mapped per stage (lost_budget and to_contact excluded)
    expect(summary.stages.map((s) => s.currentCount)).toEqual([
      1, 1, 0, 0, 0, 1,
    ]);
    expect(summary.stages.map((s) => s.droppedFromPrevious)).toEqual([
      null,
      1,
      1,
      0,
      0,
      1,
    ]);
    expect(summary.stages.map((s) => s.percentOfTotal)).toEqual([
      100, 75, 50, 50, 50, 25,
    ]);
    expect(summary.stages.map((s) => s.conversionFromPrevious)).toEqual([
      null,
      75,
      67,
      100,
      100,
      50,
    ]);

    // 4 separated phase breakdowns
    expect(
      summary.groups.map((g) => ({
        id: g.id,
        total: g.total,
        percentOfAll: g.percentOfAll,
      })),
    ).toEqual([
      { id: "contact", total: 2, percentOfAll: 40 },
      { id: "discussion", total: 1, percentOfAll: 20 },
      { id: "offer", total: 0, percentOfAll: 0 },
      { id: "closed", total: 2, percentOfAll: 40 },
    ]);

    const closedGroup = summary.groups.find((g) => g.id === "closed")!;
    expect(
      closedGroup.statuses
        .filter((s) => s.count > 0)
        .map((s) => ({ status: s.status, count: s.count, pct: s.percentOfGroup })),
    ).toEqual([
      { status: "sold", count: 1, pct: 50 },
      { status: "lost_budget", count: 1, pct: 50 },
    ]);
  });

  it("identifies the transition with the largest drop-off", () => {
    const summary = computeFunnelSummary([
      { status: "contacted", highestStage: "contacted" },
      { status: "decision_maker_absent", highestStage: "contacted" },
      { status: "contacted", highestStage: "contacted" },
      { status: "proposal_sent", highestStage: "proposal_sent" },
      { status: "sold", highestStage: "sold" },
    ]);

    expect(summary.biggestDropOff).toEqual({
      fromStage: "contacted",
      toStage: "replied",
      fromLabel: "Contacté",
      toLabel: "A répondu",
      dropped: 3,
    });
  });
});
