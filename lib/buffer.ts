/**
 * Where a fitted effect-site equilibration half-time sits relative to published groups.
 * Reference means: Holford & Nutt 2008, Table 1 (row [24], levodopa and tapping):
 * stable responders Teqf 2.72 ± 1.17 h, fluctuating patients 0.48 ± 0.35 h.
 */
export const TEQ_REF = {
  fluctuating: { meanH: 0.48, sdH: 0.35 },
  stable: { meanH: 2.72, sdH: 1.17 },
};

/** Axis of the strip: 5 minutes to 8 hours, log scale. */
export const AXIS = { minH: 5 / 60, maxH: 8 };

export function axisPos(h: number): number {
  const c = Math.min(AXIS.maxH, Math.max(AXIS.minH, h));
  return Math.log(c / AXIS.minH) / Math.log(AXIS.maxH / AXIS.minH);
}

export type BufferBand = "fluctuating" | "stable" | "between";

/** Which group's mean the fitted value is closer to on a log scale; "between" when it is near the midpoint. */
export function bufferBand(teqH: number): BufferBand {
  const lf = Math.log(TEQ_REF.fluctuating.meanH);
  const ls = Math.log(TEQ_REF.stable.meanH);
  const x = Math.log(teqH);
  const frac = (x - lf) / (ls - lf); // 0 at fluctuating mean, 1 at stable mean
  if (frac < 0.35) return "fluctuating";
  if (frac > 0.65) return "stable";
  return "between";
}
