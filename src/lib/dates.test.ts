import { describe, expect, it } from "vitest";
import { getTodayAbidjan, isFollowUpDue, isFollowUpOverdue } from "./dates";

describe("Africa/Abidjan follow-up date helpers", () => {
  it("formats today in YYYY-MM-DD using Africa/Abidjan timezone", () => {
    // 2026-12-13T23:30:00Z is still 2026-12-13 in Africa/Abidjan (UTC+0)
    const ref = new Date("2026-12-13T23:30:00Z");
    expect(getTodayAbidjan(ref)).toBe("2026-12-13");
  });

  it("marks today and earlier dates as due, and strictly earlier dates as overdue", () => {
    const today = "2026-12-13";
    expect(isFollowUpDue("2026-12-12", today)).toBe(true);
    expect(isFollowUpOverdue("2026-12-12", today)).toBe(true);

    expect(isFollowUpDue("2026-12-13", today)).toBe(true);
    expect(isFollowUpOverdue("2026-12-13", today)).toBe(false);

    expect(isFollowUpDue("2026-12-14", today)).toBe(false);
    expect(isFollowUpOverdue("2026-12-14", today)).toBe(false);

    expect(isFollowUpDue(null, today)).toBe(false);
  });
});
