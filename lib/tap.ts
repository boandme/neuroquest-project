/** BRAIN-test-style scoring of an alternating two-target tapping run (Noyce et al. 2014). */
export type Target = "L" | "R";

export interface TapEvent {
  /** ms since start */
  down: number;
  up?: number;
  /** which target was hit, or null for a miss (touch outside both targets / wrong key) */
  target: Target | null;
}

export interface TapScores {
  /** kinesia score: taps that alternate correctly, scaled to 30 s */
  ks: number;
  /** akinesia time: mean dwell in ms */
  at: number | null;
  /** incoordination: variance of inter-tap intervals, ms^2 */
  is: number | null;
  /** accuracy, 1 = perfect; 2 for a repeated target, 3 for a miss (weights after BRAIN's dysmetria score) */
  ds: number;
  total: number;
}

export function scoreTaps(events: TapEvent[], durationMs = 30_000): TapScores {
  const inWindow = events.filter((e) => e.down >= 0 && e.down <= durationMs);
  let prev: Target | null = null;
  let correct = 0;
  let weight = 0;
  for (const e of inWindow) {
    if (e.target === null) weight += 3;
    else if (e.target === prev) weight += 2;
    else {
      weight += 1;
      correct++;
    }
    if (e.target) prev = e.target;
  }
  const dwell = inWindow.filter((e) => e.up !== undefined && e.up >= e.down).map((e) => e.up! - e.down);
  const downs = inWindow.map((e) => e.down);
  const iti: number[] = [];
  for (let i = 1; i < downs.length; i++) iti.push(downs[i] - downs[i - 1]);
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const variance = (xs: number[]) => {
    const m = mean(xs);
    return xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1);
  };
  return {
    ks: Math.round((correct * 30_000) / durationMs),
    at: dwell.length ? Math.round(mean(dwell)) : null,
    is: iti.length > 1 ? Math.round(variance(iti)) : null,
    ds: inWindow.length ? Math.round((weight / inWindow.length) * 100) / 100 : 1,
    total: inWindow.length,
  };
}
