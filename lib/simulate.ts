import { predict, DEFAULT_PK } from "./pk";
import { rng } from "./random";
import type { Dose, PDParams, TapTest } from "./types";

const H = 3600_000;

export interface Persona {
  key: string;
  name: string;
  blurb: string;
  params: PDParams;
  doseHours: number[];
  noiseSD: number;
  testsPerDay: number;
  days: number;
}

/**
 * Simulated people. Parameters are chosen inside the ranges in Holford & Nutt 2008 (Table 1):
 * stable responders have a slow effect-site equilibration (Teq of hours) and shallow curve,
 * fluctuating responders a fast one (about half an hour) and a steep curve. Scores are taps per 30 s.
 */
export const PERSONAS: Persona[] = [
  {
    key: "fluctuating",
    name: "Simulated person A: wearing off",
    blurb: "Four doses a day. Each dose switches on quickly and fades before the next one is due.",
    params: { e0: 46, emax: 24, ec50: 0.55, hill: 6, teqH: 0.5, trendPerDay: 0.6 },
    doseHours: [7, 11, 15, 19],
    noiseSD: 2.6,
    testsPerDay: 5,
    days: 5,
  },
  {
    key: "stable",
    name: "Simulated person B: smooth response",
    blurb: "Three doses a day. The effect builds slowly and stays fairly level across the day.",
    params: { e0: 52, emax: 20, ec50: 0.35, hill: 2.5, teqH: 2.5, trendPerDay: 0.4 },
    doseHours: [8, 13, 18],
    noiseSD: 2.6,
    testsPerDay: 4,
    days: 5,
  },
];

export function simulate(persona: Persona, opts: { seed?: number; start?: number } = {}) {
  const R = rng(opts.seed ?? 42);
  const start = opts.start ?? Date.UTC(2026, 11, 14, 0, 0, 0);
  const doses: Dose[] = [];
  for (let d = 0; d < persona.days; d++)
    for (const h of persona.doseHours) doses.push({ t: start + d * 24 * H + h * H + Math.round(R.normal() * 10) * 60_000, amount: 1 });
  doses.sort((a, b) => a.t - b.t);
  const tests: TapTest[] = [];
  const first = persona.doseHours[0];
  const last = persona.doseHours[persona.doseHours.length - 1] + 3.5;
  for (let d = 0; d < persona.days; d++) {
    // one morning test before the first dose, the rest spread through the day
    const hours = [first - 0.4];
    for (let k = 1; k < persona.testsPerDay; k++) hours.push(first + 0.3 + R.next() * (last - first - 0.3));
    for (const h of hours) {
      const t = start + d * 24 * H + h * H;
      const y = predict(t, doses, DEFAULT_PK, persona.params, start + (first - 0.4) * H) + R.normal() * persona.noiseSD;
      tests.push({ t: Math.round(t), hand: "right", ks: Math.max(5, Math.round(y)), simulated: true });
    }
  }
  tests.sort((a, b) => a.t - b.t);
  return { doses, tests };
}
