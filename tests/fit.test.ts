import { describe, expect, it } from "vitest";
import { fitResponse } from "@/lib/fit";

describe("tests that don't follow any dose", () => {
  it("refuses instead of fitting a curve to tests that all come before the only dose", () => {
    const t0 = Date.UTC(2026, 11, 20, 13), H = 3600e3;
    const tests = Array.from({ length: 20 }, (_, i) => ({ t: t0 + i * H, ks: 100 + (i % 4) * 8, hand: "right" as const }));
    const r = fitResponse(tests, [{ t: t0 + 30 * H, amount: 1 }], { hand: "right" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/within 8 hours after a logged dose \(you have 0\)/);
  });
});
