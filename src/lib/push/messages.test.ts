import { describe, expect, it } from "vitest";
import { buildFollowUpReminderPayload } from "./messages";

describe("buildFollowUpReminderPayload", () => {
  it("returns null when no follow-ups are due", () => {
    expect(buildFollowUpReminderPayload(0, 0)).toBeNull();
  });

  it("formats singular and plural follow-up counts in French", () => {
    const single = buildFollowUpReminderPayload(1, 0);
    expect(single?.title).toBe("1 relance à faire aujourd'hui");
    expect(single?.url).toBe("/");

    const mixed = buildFollowUpReminderPayload(2, 1);
    expect(mixed?.title).toBe("3 relances à faire aujourd'hui");
    expect(mixed?.body).toContain("1 en retard");
    expect(mixed?.body).toContain("2 prévues aujourd'hui");
  });
});
