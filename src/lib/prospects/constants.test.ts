import { describe, expect, it } from "vitest";
import {
  getStatusGroup,
  getStatusGroupId,
  isClosedStatus,
  isLostStatus,
  isStatusGroupId,
  resolveHighestStage,
  STATUS_GROUP_DEFAULT_STATUS,
  STATUS_GROUPS,
  STATUSES,
} from "./constants";

describe("resolveHighestStage", () => {
  it("keeps newly created to_contact prospects pre-funnel until contacted", () => {
    expect(resolveHighestStage(null, "to_contact")).toBe("to_contact");
    expect(resolveHighestStage("to_contact", "contacted")).toBe("contacted");
    expect(resolveHighestStage("to_contact", "no_answer")).toBe("contacted");
    expect(resolveHighestStage("to_contact", "decision_maker_absent")).toBe(
      "contacted",
    );
  });

  it("advances highest_stage when status moves forward through the 6 funnel stages", () => {
    expect(resolveHighestStage("contacted", "replied")).toBe("replied");
    expect(resolveHighestStage("replied", "demo_scheduled")).toBe(
      "problem_discussed",
    );
    expect(resolveHighestStage("problem_discussed", "demo")).toBe("demo");
    expect(resolveHighestStage("demo", "proposal_sent")).toBe("proposal_sent");
    expect(resolveHighestStage("proposal_sent", "sold")).toBe("sold");
  });

  it("preserves highest_stage when marked with any lost or lateral status", () => {
    expect(resolveHighestStage("demo", "lost")).toBe("demo");
    expect(resolveHighestStage("proposal_sent", "lost_budget")).toBe(
      "proposal_sent",
    );
    expect(resolveHighestStage("problem_discussed", "lost_not_interested")).toBe(
      "problem_discussed",
    );
    expect(resolveHighestStage("replied", "lost_no_response")).toBe("replied");
    expect(resolveHighestStage("proposal_sent", "callback_later")).toBe(
      "proposal_sent",
    );
  });

  it("never lowers highest_stage if status is edited backwards", () => {
    expect(resolveHighestStage("demo", "replied")).toBe("demo");
    expect(resolveHighestStage("proposal_sent", "to_contact")).toBe(
      "proposal_sent",
    );
  });
});

describe("status classification helpers", () => {
  it("groups cover every status exactly once", () => {
    const grouped = STATUS_GROUPS.flatMap((g) => [...g.statuses]);
    expect(grouped).toEqual([...STATUSES]);
  });

  it("identifies lost and closed statuses accurately", () => {
    expect(isLostStatus("lost")).toBe(true);
    expect(isLostStatus("lost_budget")).toBe(true);
    expect(isLostStatus("lost_not_interested")).toBe(true);
    expect(isLostStatus("lost_no_response")).toBe(true);
    expect(isLostStatus("sold")).toBe(false);
    expect(isLostStatus("callback_later")).toBe(false);

    expect(isClosedStatus("sold")).toBe(true);
    expect(isClosedStatus("lost_budget")).toBe(true);
    expect(isClosedStatus("to_contact")).toBe(false);
    expect(isClosedStatus("proposal_sent")).toBe(false);
  });

  it("maps statuses to their separated phase group and defaults", () => {
    expect(getStatusGroupId("no_answer")).toBe("contact");
    expect(getStatusGroupId("demo_scheduled")).toBe("discussion");
    expect(getStatusGroupId("callback_later")).toBe("offer");
    expect(getStatusGroupId("lost_budget")).toBe("closed");
    expect(getStatusGroup("proposal_sent").label).toBe("Offre & Décision");

    expect(isStatusGroupId("contact")).toBe(true);
    expect(isStatusGroupId("unknown")).toBe(false);

    for (const group of STATUS_GROUPS) {
      const fallback = STATUS_GROUP_DEFAULT_STATUS[group.id];
      expect((group.statuses as readonly string[]).includes(fallback)).toBe(
        true,
      );
    }
  });
});
