export type Hand = "right" | "left";

export interface Dose {
  /** epoch ms */
  t: number;
  /** Relative amount: 1 = the person's usual single dose. */
  amount: number;
  note?: string;
}

export interface TapTest {
  t: number;
  hand: Hand;
  /** Kinesia score: correct alternating taps in 30 s */
  ks: number;
  /** Akinesia time: mean dwell (ms) */
  at?: number;
  /** Incoordination: variance of inter-tap intervals (ms^2) */
  is?: number;
  /** Dysmetria-style accuracy score, 1 = perfect */
  ds?: number;
  durationS?: number;
  simulated?: boolean;
}

export interface PKSettings {
  /** plasma elimination half-life, hours */
  halfLifeH: number;
  /** absorption half-life, hours */
  absorptionHalfLifeH: number;
}

export interface PDParams {
  e0: number;
  emax: number;
  ec50: number;
  hill: number;
  /** effect-site equilibration half-time, hours */
  teqH: number;
  /** change in baseline per day (learning effect) */
  trendPerDay: number;
}

export interface DoseSummary {
  doseT: number;
  onsetMin: number | null;
  peakMin: number | null;
  durationMin: number | null;
  /** minutes spent below the ON threshold before the next dose */
  gapBeforeNextMin: number | null;
  nextDoseT: number | null;
}

export interface Interval {
  est: number;
  lo: number;
  hi: number;
}

export interface FitResult {
  ok: true;
  params: PDParams;
  n: number;
  residualSD: number;
  r2: number;
  deltaBIC: number;
  effectDetected: boolean;
  thresholdTaps: number;
  curve: { t: number; y: number; lo: number; hi: number }[];
  fitted: { t: number; y: number; obs: number }[];
  doses: DoseSummary[];
  typical: {
    durationMin: Interval | null;
    onsetMin: Interval | null;
    gapMin: Interval | null;
  };
  nextTest: { t: number; reason: string } | null;
  warnings: string[];
  ms: number;
}

export interface FitError {
  ok: false;
  error: string;
}
