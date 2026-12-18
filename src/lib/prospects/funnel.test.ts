import { describe, expect, it } from "vitest";
import { computeFunnelSummary } from "./funnel";

describe("computeFunnelSummary", () => {
  it("returns zeroed counts when there are no prospects", () => {
    const summary = computeFunnelSummary([]);
    expect(summary.totalProspects).toBe(0);
    expect(summary.activeCount).toBe(0);
    expect(summary.soldCount).toBe(0);
    expect(summary.lostCount).toBe(0);
    expect(summary.overallConversionRate).toBe(0);
    expect(summary.biggestDropOff).toBeNull();
    expect(summary.stages.map((s) => s.count)).toEqual([0, 0, 0, 0, 0]);
    expect(summary.stages.map((s) => s.currentCount)).toEqual([0, 0, 0, 0, 0]);
    expect(summary.stages[0].conversionFromPrevious).toBeNull();
    expect(summary.stages[0].droppedFromPrevious).toBeNull();
    expect(summary.stages[1].conversionFromPrevious).toBe(0);
  });

  it("counts lost prospects in every stage up to their highest_stage and tracks current counts", () => {
    const summary = computeFunnelSummary([
      { status: "contacted", highestStage: "contacted" },
      { status: "replied", highestStage: "replied" },
      { status: "lost", highestStage: "demo" },
      { status: "sold", highestStage: "sold" },
    ]);

    expect(summary.totalProspects).toBe(4);
    expect(summary.activeCount).toBe(2);
    expect(summary.soldCount).toBe(1);
    expect(summary.lostCount).toBe(1);
    expect(summary.overallConversionRate).toBe(25);

    // Cumulative: Contacted 4, Replied 3, Problem discussed 2, Demo 2, Sold 1
    expect(summary.stages.map((s) => s.count)).toEqual([4, 3, 2, 2, 1]);
    // Currently active/sold at each stage (lost excluded from currentCount)
    expect(summary.stages.map((s) => s.currentCount)).toEqual([1, 1, 0, 0, 1]);
    expect(summary.stages.map((s) => s.droppedFromPrevious)).toEqual([
      null,
      1,
      1,
      0,
      1,
    ]);
    expect(summary.stages.map((s) => s.percentOfTotal)).toEqual([
      100, 75, 50, 50, 25,
    ]);
    expect(summary.stages.map((s) => s.conversionFromPrevious)).toEqual([
      null,
      75,
      67,
      100,
      50,
    ]);
  });

  it("identifies the transition with the largest drop-off", () => {
    const summary = computeFunnelSummary([
      { status: "contacted", highestStage: "contacted" },
      { status: "contacted", highestStage: "contacted" },
      { status: "contacted", highestStage: "contacted" },
      { status: "demo", highestStage: "demo" },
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
