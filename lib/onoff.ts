import type { Dose, FitResult } from "./types";

/**
 * The fitted curve, read like the paper ON/OFF home diary clinics use: half-hour boxes across the waking day,
 * each marked ON (the modelled tapping is at or above the ON threshold, half of the full dose benefit) or OFF.
 * Waking hours are not logged, so each day runs from 1 hour before its first dose to 4 hours after its last.
 */
export const SLOT_MIN = 30;
const SLOT = SLOT_MIN * 60_000;
const H = 3600e3;

export type SlotState = "on" | "off";
export interface DayStrip {
  key: string;
  start: number;
  end: number;
  slots: { t: number; state: SlotState }[];
  doses: number[];
  onMin: number;
  offMin: number;
  /** true when the curve doesn't cover the whole waking window (first or last day of the diary) */
  partial: boolean;
}

export function dayKey(t: number, tz?: string) {
  return new Date(t).toLocaleDateString("en-CA", { timeZone: tz });
}

/** Linear interpolation of the fitted curve at time t; NaN outside it. */
export function curveAt(curve: FitResult["curve"], t: number): number {
  if (!curve.length || t < curve[0].t || t > curve[curve.length - 1].t) return NaN;
  let lo = 0, hi = curve.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (curve[mid].t <= t) lo = mid; else hi = mid;
  }
  const a = curve[lo], b = curve[hi];
  return b.t === a.t ? a.y : a.y + ((b.y - a.y) * (t - a.t)) / (b.t - a.t);
}

export function dayStrips(result: Pick<FitResult, "curve" | "thresholdTaps">, doses: Dose[], tz?: string): DayStrip[] {
  const { curve, thresholdTaps } = result;
  if (!curve.length || !doses.length) return [];
  const c0 = curve[0].t, c1 = curve[curve.length - 1].t;
  const byDay = new Map<string, number[]>();
  for (const d of [...doses].sort((a, b) => a.t - b.t)) {
    const k = dayKey(d.t, tz);
    byDay.set(k, [...(byDay.get(k) ?? []), d.t]);
  }
  const out: DayStrip[] = [];
  for (const [key, ts] of byDay) {
    const wantStart = Math.floor((ts[0] - H) / SLOT) * SLOT;
    const wantEnd = Math.ceil((ts[ts.length - 1] + 4 * H) / SLOT) * SLOT;
    const start = Math.max(wantStart, Math.ceil(c0 / SLOT) * SLOT);
    const end = Math.min(wantEnd, Math.floor(c1 / SLOT) * SLOT);
    if (end - start < 2 * H) continue;
    const slots: DayStrip["slots"] = [];
    for (let t = start; t < end; t += SLOT) {
      const y = curveAt(curve, t + SLOT / 2);
      slots.push({ t, state: y >= thresholdTaps ? "on" : "off" });
    }
    const onMin = slots.filter((s) => s.state === "on").length * SLOT_MIN;
    out.push({ key, start, end, slots, doses: ts, onMin, offMin: slots.length * SLOT_MIN - onMin, partial: start > wantStart || end < wantEnd });
  }
  return out;
}

/** Mean OFF and ON minutes per day over the complete days (falls back to all days if none is complete). */
export function typicalDay(strips: DayStrip[]) {
  const full = strips.filter((s) => !s.partial);
  const use = full.length ? full : strips;
  if (!use.length) return null;
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  return { days: use.length, complete: full.length > 0, offMin: mean(use.map((s) => s.offMin)), onMin: mean(use.map((s) => s.onMin)) };
}
