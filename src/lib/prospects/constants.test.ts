import { describe, expect, it } from "vitest";
import { resolveHighestStage } from "./constants";

describe("resolveHighestStage", () => {
  it("advances highest_stage when status moves forward", () => {
    expect(resolveHighestStage("contacted", "replied")).toBe("replied");
    expect(resolveHighestStage("replied", "demo")).toBe("demo");
    expect(resolveHighestStage("demo", "sold")).toBe("sold");
  });

  it("preserves highest_stage when a prospect is marked lost", () => {
    expect(resolveHighestStage("demo", "lost")).toBe("demo");
    expect(resolveHighestStage("problem_discussed", "lost")).toBe(
      "problem_discussed",
    );
  });

  it("never lowers highest_stage if status is edited backwards", () => {
    expect(resolveHighestStage("demo", "replied")).toBe("demo");
  });
});
