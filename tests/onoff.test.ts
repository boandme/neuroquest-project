import { describe, expect, it } from "vitest";
import { curveAt, dayStrips, typicalDay } from "@/lib/onoff";

const H = 3600e3;
const day0 = Date.UTC(2026, 0, 5, 0, 0);
// a square-wave curve: ON for 2 h after each dose, OFF otherwise
const doses = [8, 12, 16].map((h) => ({ t: day0 + h * H, amount: 1 }));
const onAt = (t: number) => doses.some((d) => t >= d.t + 0.5 * H && t < d.t + 2.5 * H);
const curve = Array.from({ length: 24 * 12 + 1 }, (_, i) => {
  const t = day0 + i * 5 * 60_000;
  const y = onAt(t) ? 70 : 50;
  return { t, y, lo: y, hi: y };
});

describe("ON/OFF diary strip", () => {
  it("interpolates the curve and is NaN outside it", () => {
    expect(curveAt(curve, day0 + 9 * H)).toBe(70);
    expect(curveAt(curve, day0 - 1)).toBeNaN();
    expect(curveAt([{ t: 0, y: 0, lo: 0, hi: 0 }, { t: 10, y: 10, lo: 0, hi: 0 }], 2.5)).toBeCloseTo(2.5);
  });
  it("runs from 1 h before the first dose to 4 h after the last, in half-hour boxes", () => {
    const [s] = dayStrips({ curve, thresholdTaps: 60 }, doses, "UTC");
    expect(s.start).toBe(day0 + 7 * H);
    expect(s.end).toBe(day0 + 20 * H);
    expect(s.slots).toHaveLength(26);
    expect(s.partial).toBe(false);
  });
  it("counts ON and OFF time from the threshold", () => {
    const [s] = dayStrips({ curve, thresholdTaps: 60 }, doses, "UTC");
    expect(s.onMin).toBe(3 * 120);
    expect(s.offMin).toBe(13 * 60 - 360);
    expect(typicalDay([s])).toEqual({ days: 1, complete: true, offMin: 420, onMin: 360 });
  });
  it("marks a day the curve only partly covers, and skips one it barely touches", () => {
    const short = curve.filter((c) => c.t <= day0 + 17 * H);
    const [s] = dayStrips({ curve: short, thresholdTaps: 60 }, doses, "UTC");
    expect(s.partial).toBe(true);
    expect(dayStrips({ curve: short.slice(0, 2), thresholdTaps: 60 }, doses, "UTC")).toEqual([]);
    expect(typicalDay([])).toBeNull();
  });
});
