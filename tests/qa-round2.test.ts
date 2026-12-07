import { describe, expect, it } from "vitest";
import { headline } from "@/lib/insights";
import { busiestDays, nameDays, usageTrend } from "@/lib/usage";
import { entries } from "@/lib/landing-data";

describe("Design QA round 2", () => {
  it("answers a three-month question with three months", () => {
    const h = headline(["month", "revenue"], [["2025-12", 169230], ["2025-10", 157175], ["2025-08", 153615]], true);
    expect(h.mark).toBe("Dec 2025, Oct 2025 and Aug 2025");
    expect(h.tail).toBe(" had the highest revenue: $169,230, $157,175, $153,615.");
  });
  it("gives the same three months on the landing page", () => expect(entries()[1].mark).toBe("Dec 2025, Oct 2025 and Aug 2025"));
  it("reports tied busiest days", () => {
    const b = busiestDays([["a", 8], ["b", 1], ["c", 8], ["d", 8], ["e", 8], ["f", 8]])!;
    expect(b.days).toHaveLength(5);
    expect(nameDays(b.days)).toBe("a, c, d and 2 more");
  });
  it("answers whether use went up", () => expect(usageTrend([["a", 1], ["b", 2], ["c", 9], ["d", 3], ["e", 4]])).toBe("Yes: 7 queries in the last 2 days, against 3 in the 2 days before."));
});
