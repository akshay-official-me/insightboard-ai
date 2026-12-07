import { describe, expect, it } from "vitest";
import { headline } from "@/lib/insights";
import { niceTicks } from "@/lib/chart";

const text = (c: string[], r: unknown[][]) => { const h = headline(c, r); return h.lead + h.mark + h.tail; };

describe("headline", () => {
  it("names the leader of a category result", () => expect(text(["region", "revenue"], [["South", 10], ["North", 1200]])).toBe("North has the highest revenue: 1,200."));
  it("marks money only when asked", () => expect(headline(["region", "revenue"], [["South", 413855], ["North", 2]], true).tail).toBe(" has the highest revenue: $413,855."));
  it("states the change of a monthly series", () => expect(text(["month", "revenue"], [["2025-01", 100], ["2025-02", 125]])).toBe("Revenue rose 25%, from 100 in Jan 2025 to 125 in Feb 2025."));
  it("does not call a re-sorted month list a trend", () => expect(text(["month", "revenue"], [["2025-05", 300], ["2025-02", 125]])).toBe("May 2025 and Feb 2025 had the highest revenue: 300, 125."));
  it("handles a single value, no numbers and no rows", () => {
    expect(text(["order_count"], [[42]])).toBe("order count: 42");
    expect(text(["name"], [["a"], ["b"]])).toBe("The query returned 2 rows.");
    expect(text(["name"], [])).toBe("No rows matched this question.");
  });
});

describe("niceTicks", () => {
  it("covers the data with round steps", () => {
    expect(niceTicks(0, 413855)).toEqual([0, 200000, 400000, 600000]);
    expect(niceTicks(0, 3, 4, true)).toEqual([0, 1, 2, 3]);
  });
});
