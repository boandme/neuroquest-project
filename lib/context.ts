import type { Dose, Hand, TapTest } from "./types";
import { fmtMin, fmtTime } from "./time";

/**
 * One plain sentence after a tap test: how it sits against the last logged dose, and how many more tests the
 * curve needs. A test only helps the curve if the dose before it is in the diary.
 */
export function testContext(now: number, doses: Dose[], tests: TapTest[], hand: Hand, minTests: number, tz?: string) {
  const last = [...doses].filter((d) => d.t <= now).sort((a, b) => b.t - a.t)[0];
  const since = last ? (now - last.t) / 60_000 : null;
  const dose =
    since === null || since > 12 * 60
      ? "No dose is logged in the last 12 hours. If you took one, log it so this test counts."
      : `This test was ${fmtMin(since)} after your ${fmtTime(last.t, tz)} dose.`;
  const have = tests.filter((t) => t.hand === hand).length;
  const need = Math.max(0, minTests - have);
  const count = need > 0 ? `${have} of ${minTests} ${hand}-hand tests saved; ${need} more before a curve can be fitted.` : `${have} ${hand}-hand tests saved, enough for a curve.`;
  return { dose, count, needsDose: since === null || since > 12 * 60 };
}
