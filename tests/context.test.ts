import { describe, expect, it } from "vitest";
import { testContext } from "@/lib/context";

const H = 3600e3;
const now = Date.UTC(2026, 0, 5, 12, 0);
const t = (hand: "left" | "right") => ({ t: now - H, hand, ks: 50 });

describe("context line after a tap test", () => {
  it("says how long after the last dose the test was", () => {
    const c = testContext(now, [{ t: now - 2 * H - 10 * 60_000, amount: 1 }, { t: now - 6 * H, amount: 1 }], [], "right", 8, "UTC");
    expect(c.dose).toBe("This test was 2 h 10 min after your 9:50 AM dose.");
    expect(c.needsDose).toBe(false);
  });
  it("asks for the dose when none is logged in the last 12 hours, and ignores future doses", () => {
    const c = testContext(now, [{ t: now - 13 * H, amount: 1 }, { t: now + H, amount: 1 }], [], "right", 8);
    expect(c.needsDose).toBe(true);
    expect(c.dose).toMatch(/^No dose is logged/);
  });
  it("counts tests for the chosen hand only", () => {
    expect(testContext(now, [], [t("right"), t("right"), t("left")], "right", 8).count).toBe("2 of 8 right-hand tests saved; 6 more before a curve can be fitted.");
    expect(testContext(now, [], Array.from({ length: 8 }, () => t("left")), "left", 8).count).toBe("8 left-hand tests saved, enough for a curve.");
  });
});
