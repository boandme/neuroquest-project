import { describe, expect, it } from "vitest";
import { scoreTaps, type TapEvent } from "@/lib/tap";

describe("tap scoring", () => {
  it("counts alternating taps, dwell and rhythm", () => {
    const ev: TapEvent[] = [];
    for (let i = 0; i < 60; i++) ev.push({ down: i * 500, up: i * 500 + 100, target: i % 2 ? "R" : "L" });
    const s = scoreTaps(ev);
    expect(s.ks).toBe(60);
    expect(s.at).toBe(100);
    expect(s.is).toBe(0);
    expect(s.ds).toBe(1);
  });
  it("doesn't credit repeated or missed targets and weights them like BRAIN's dysmetria score", () => {
    const ev: TapEvent[] = [
      { down: 0, target: "L" },
      { down: 200, target: "L" },
      { down: 400, target: null },
      { down: 600, target: "R" },
    ];
    const s = scoreTaps(ev);
    expect(s.ks).toBe(2);
    expect(s.ds).toBeCloseTo((1 + 2 + 3 + 1) / 4, 2);
  });
  it("scales a shorter run to 30 s and ignores taps after time is up", () => {
    const ev: TapEvent[] = [];
    for (let i = 0; i < 40; i++) ev.push({ down: i * 500, target: i % 2 ? "R" : "L" });
    expect(scoreTaps(ev, 15_000).ks).toBe(62);
  });
});

import { parseFitRequest } from "@/lib/validate";
describe("API validation", () => {
  it("rejects bad input and accepts a clean request", () => {
    expect(typeof parseFitRequest(null)).toBe("string");
    expect(typeof parseFitRequest({ tests: [{ t: 1, ks: 9999 }], doses: [] })).toBe("string");
    const ok = parseFitRequest({ tests: [{ t: 1, ks: 50, hand: "left" }], doses: [{ t: 0, amount: 1 }] });
    expect(typeof ok).toBe("object");
  });
});
