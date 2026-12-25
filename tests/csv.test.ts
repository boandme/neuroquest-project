import { describe, expect, it } from "vitest";
import { diaryCsv } from "@/lib/csv";

const t0 = Date.UTC(2026, 0, 5, 8, 5);
describe("diary spreadsheet export", () => {
  it("lists doses and tests in time order with a header", () => {
    const csv = diaryCsv({ doses: [{ t: t0, amount: 1, note: "with breakfast, as usual" }], tests: [{ t: t0 - 30 * 60_000, hand: "right", ks: 48, at: 120 }] }, "UTC");
    expect(csv.split("\n")).toEqual([
      "date,time,entry,dose (1 = usual),taps in 30 s,hand,dwell ms,note",
      "2026-01-05,07:35,tap test,,48,right,120,",
      '2026-01-05,08:05,dose,1,,,,"with breakfast, as usual"',
      "",
    ]);
  });
  it("escapes quotes and marks simulated tests", () => {
    const csv = diaryCsv({ doses: [{ t: t0, amount: 0.5, note: 'half "small" dose' }], tests: [{ t: t0 + 1, hand: "left", ks: 40, simulated: true }] }, "UTC");
    expect(csv).toContain('"half ""small"" dose"');
    expect(csv).toContain("tap test,,40,left,,simulated");
  });
});
