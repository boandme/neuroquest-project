import { nelderMead } from "./optimize";
import { DEFAULT_PK, effectSite, hillEffect, unitPeak } from "./pk";
import { rng } from "./random";
import type { Dose, DoseSummary, FitError, FitResult, Interval, PDParams, PKSettings, TapTest } from "./types";

const H = 3600_000;
const DAY = 24 * H;
export const MIN_TESTS = 8;

/** Weakly informative priors (log scale), centred inside ranges reported by Holford & Nutt 2008, Table 1. */
export const PRIORS = {
  logTeq: { mu: Math.log(0.8), sd: 1.2 },
  logHill: { mu: Math.log(3), sd: 0.45 },
  logEc50Rel: { mu: Math.log(0.5), sd: 0.9 },
  logEmaxRel: { mu: Math.log(0.4), sd: 1.0 },
};

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export interface Prepared {
  doses: Dose[];
  tests: TapTest[];
  pk: PKSettings;
  t0: number;
  scale: number;
}

function unpack(theta: number[], prep: Prepared): PDParams {
  const teqH = clamp(Math.exp(theta[4]), 0.05, 8);
  return {
    e0: theta[0],
    emax: Math.exp(clamp(theta[1], -10, 8)),
    ec50: Math.exp(clamp(theta[2], -6, 4)) * unitPeak(prep.pk, teqH),
    hill: clamp(Math.exp(theta[3]), 0.5, 10),
    teqH,
    trendPerDay: theta[5],
  };
}

function penalty(theta: number[], scale: number): number {
  const sq = (x: number, p: { mu: number; sd: number }) => ((x - p.mu) / p.sd) ** 2 / 2;
  const teq = clamp(Math.exp(theta[4]), 0.05, 8);
  return (
    sq(Math.log(teq), PRIORS.logTeq) +
    sq(theta[3], PRIORS.logHill) +
    sq(theta[2], PRIORS.logEc50Rel) +
    sq(theta[1] - Math.log(scale), PRIORS.logEmaxRel) +
    (theta[5] / (0.03 * scale)) ** 2 / 2
  );
}

function predictAll(times: number[], p: PDParams, prep: Prepared): { y: number; drug: number }[] {
  return times.map((t) => {
    const drug = hillEffect(effectSite(t, prep.doses, prep.pk, p.teqH), p);
    return { y: p.e0 + p.trendPerDay * ((t - prep.t0) / DAY) + drug, drug };
  });
}

function objective(theta: number[], obs: number[], times: number[], prep: Prepared): number {
  const p = unpack(theta, prep);
  const pred = predictAll(times, p, prep);
  let ssr = 0;
  for (let i = 0; i < obs.length; i++) ssr += (obs[i] - pred[i].y) ** 2;
  const n = obs.length;
  return (n / 2) * Math.log(Math.max(ssr, 1e-9) / n) + penalty(theta, prep.scale);
}

function fitTheta(obs: number[], times: number[], prep: Prepared, starts: number[][]): { theta: number[]; value: number } {
  let best = { theta: starts[0], value: Infinity };
  for (const s of starts) {
    const r = nelderMead((x) => objective(x, obs, times, prep), s, { step: [prep.scale * 0.1, 0.5, 0.5, 0.4, 0.6, prep.scale * 0.01], maxIter: 1500 });
    if (r.value < best.value) best = { theta: r.x, value: r.value };
  }
  return best;
}

/** Ordinary least squares of y on [1, days]: the "no dose effect" model. */
function nullModel(obs: number[], times: number[], t0: number) {
  const x = times.map((t) => (t - t0) / DAY);
  const n = obs.length;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = obs.reduce((a, b) => a + b, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (x[i] - mx) ** 2;
    sxy += (x[i] - mx) * (obs[i] - my);
  }
  const b = sxx > 1e-12 ? sxy / sxx : 0;
  const a = my - b * mx;
  let ssr = 0;
  for (let i = 0; i < n; i++) ssr += (obs[i] - a - b * x[i]) ** 2;
  return { ssr, a, b };
}

function quantile(xs: number[], q: number): number {
  const s = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!s.length) return NaN;
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (pos - lo);
}

function median(xs: number[]): number {
  return quantile(xs, 0.5);
}

/** Onset, peak, duration and pre-dose gap for each dose in [from, to]. */
export function summariseDoses(p: PDParams, prep: Prepared, from: number, to: number): { doses: DoseSummary[]; threshold: number } {
  const window = prep.doses.filter((d) => d.t >= from - 6 * H && d.t <= to);
  if (!window.length) return { doses: [], threshold: 0 };
  const grid: number[] = [];
  for (let t = window[0].t; t <= Math.max(to, window[window.length - 1].t + 6 * H); t += 2 * 60_000) grid.push(t);
  const drug = predictAll(grid, p, prep).map((v) => v.drug);
  const maxBenefit = Math.max(...drug);
  const thr = 0.5 * maxBenefit;
  const out: DoseSummary[] = [];
  window.forEach((d, k) => {
    const nt = window[k + 1]?.t;
    // an overnight interval is not a dose-to-dose interval
    const next = nt !== undefined && nt - d.t <= 8 * H ? nt : null;
    const end = next ?? d.t + 6 * H;
    const i0 = Math.round((d.t - grid[0]) / 120_000);
    const i1 = Math.min(grid.length - 1, Math.round((end - grid[0]) / 120_000));
    let onset: number | null = null;
    let last: number | null = null;
    let peakI = i0;
    for (let i = i0; i <= i1; i++) {
      if (drug[i] > drug[peakI]) peakI = i;
      if (drug[i] >= thr) {
        if (onset === null) onset = i;
        last = i;
      } else if (onset !== null && last !== null && i > last + 1) break;
    }
    const min = (i: number | null) => (i === null ? null : ((grid[i] - d.t) / 60_000));
    const gap = next !== null && last !== null && drug[i1] < thr ? (next - grid[last]) / 60_000 : next !== null && last !== null ? 0 : null;
    out.push({
      doseT: d.t,
      onsetMin: min(onset),
      peakMin: maxBenefit > 0 ? min(peakI) : null,
      durationMin: onset !== null && last !== null ? (grid[last] - grid[onset]) / 60_000 : null,
      gapBeforeNextMin: gap,
      nextDoseT: next,
    });
  });
  return { doses: out, threshold: thr };
}

/** A fit needs this many tests within AFTER_DOSE_H hours after some logged dose. */
export const MIN_AFTER_DOSE = 4;
export const AFTER_DOSE_H = 8;

export function fitResponse(
  testsIn: TapTest[],
  dosesIn: Dose[],
  opts: { pk?: PKSettings; hand?: TapTest["hand"]; bootstrap?: number; seed?: number; windowDays?: number } = {},
): FitResult | FitError {
  const t0ms = Date.now();
  const pk = opts.pk ?? DEFAULT_PK;
  const tests = testsIn.filter((x) => !opts.hand || x.hand === opts.hand).sort((a, b) => a.t - b.t);
  const doses = [...dosesIn].sort((a, b) => a.t - b.t);
  if (tests.length < MIN_TESTS)
    return { ok: false, error: `Need at least ${MIN_TESTS} tap tests with this hand to fit a curve (you have ${tests.length}).` };
  if (!doses.length) return { ok: false, error: "Log at least one dose so the tests can be lined up with it." };
  // tests that all come before the logged doses (or long after them) say nothing about the response to a dose
  const afterDose = tests.filter((x) => doses.some((d) => x.t >= d.t && x.t - d.t <= AFTER_DOSE_H * 3600e3)).length;
  if (afterDose < MIN_AFTER_DOSE)
    return { ok: false, error: `Need at least ${MIN_AFTER_DOSE} tap tests within ${AFTER_DOSE_H} hours after a logged dose (you have ${afterDose}). Check the dose times, then test after the next doses.` };
  const obs = tests.map((x) => x.ks);
  const times = tests.map((x) => x.t);
  const minObs = Math.min(...obs);
  const maxObs = Math.max(...obs);
  const scale = Math.max(1, median(obs));
  const prep: Prepared = { doses, tests, pk, t0: times[0], scale };
  const starts: number[][] = [];
  for (const teq of [0.3, 0.8, 2.5])
    for (const hill of [1.5, 5])
      starts.push([minObs, Math.log(Math.max(1, maxObs - minObs)), Math.log(0.5), Math.log(hill), Math.log(teq), 0]);
  const best = fitTheta(obs, times, prep, starts);
  const params = unpack(best.theta, prep);
  const pred = predictAll(times, params, prep).map((v) => v.y);
  const resid = obs.map((o, i) => o - pred[i]);
  const ssr = resid.reduce((s, r) => s + r * r, 0);
  const n = obs.length;
  const my = obs.reduce((a, b) => a + b, 0) / n;
  const sst = obs.reduce((s, o) => s + (o - my) ** 2, 0);
  const nul = nullModel(obs, times, prep.t0);
  const bic = (s: number, k: number) => n * Math.log(Math.max(s, 1e-9) / n) + k * Math.log(n);
  const deltaBIC = bic(nul.ssr, 2) - bic(ssr, 6);
  const residualSD = Math.sqrt(ssr / Math.max(1, n - 6));
  const effectDetected = deltaBIC > 2 && params.emax > residualSD;

  // display window: last `windowDays` days of data
  const lastT = Math.max(times[n - 1], doses[doses.length - 1].t);
  const from = Math.max(Math.min(times[0], doses[0].t), lastT - (opts.windowDays ?? 3) * DAY);
  const to = lastT + 2 * H;
  const grid: number[] = [];
  for (let t = from; t <= to; t += 10 * 60_000) grid.push(t);
  const main = summariseDoses(params, prep, from, to);

  // residual bootstrap
  const B = opts.bootstrap ?? 40;
  const R = rng(opts.seed ?? 7);
  const curves: number[][] = [];
  const durs: number[] = [];
  const onsets: number[] = [];
  const gaps: number[] = [];
  const centered = resid.map((r) => r - resid.reduce((a, b) => a + b, 0) / n);
  for (let b = 0; b < B; b++) {
    const yb = pred.map((p) => p + centered[R.int(n)]);
    const fb = fitTheta(yb, times, prep, [best.theta]);
    const pb = unpack(fb.theta, prep);
    curves.push(predictAll(grid, pb, prep).map((v) => v.y));
    const sb = summariseDoses(pb, prep, from, to);
    const dd = sb.doses.map((d) => d.durationMin).filter((x): x is number => x !== null);
    const oo = sb.doses.map((d) => d.onsetMin).filter((x): x is number => x !== null);
    const gg = sb.doses.map((d) => d.gapBeforeNextMin).filter((x): x is number => x !== null);
    if (dd.length) durs.push(median(dd));
    if (oo.length) onsets.push(median(oo));
    if (gg.length) gaps.push(median(gg));
  }
  const mainCurve = predictAll(grid, params, prep).map((v) => v.y);
  const curve = grid.map((t, i) => {
    const col = curves.map((c) => c[i]);
    return { t, y: mainCurve[i], lo: quantile(col, 0.1), hi: quantile(col, 0.9) };
  });
  const interval = (est: number | null, xs: number[]): Interval | null =>
    // the 80% bootstrap range is widened to contain the point estimate, so a skewed bootstrap never shows a range that leaves it out
    est === null || !Number.isFinite(est)
      ? null
      : { est, lo: Math.min(est, xs.length ? quantile(xs, 0.1) : est), hi: Math.max(est, xs.length ? quantile(xs, 0.9) : est) };
  const md = (k: "durationMin" | "onsetMin" | "gapBeforeNextMin") => {
    const xs = main.doses.map((d) => d[k]).filter((x): x is number => x !== null);
    return xs.length ? median(xs) : null;
  };

  // next most informative test: widest band during the last 24 h of the window, shifted to the next day
  let nextTest: FitResult["nextTest"] = null;
  const nearDose = (t: number) => doses.some((d) => t >= d.t - H && t <= d.t + 5 * H);
  const lastDayIdx = curve.map((c, i) => i).filter((i) => curve[i].t >= lastT - DAY && curve[i].t <= lastT && nearDose(curve[i].t));
  if (lastDayIdx.length) {
    let bi = lastDayIdx[0];
    for (const i of lastDayIdx) if (curve[i].hi - curve[i].lo > curve[bi].hi - curve[bi].lo) bi = i;
    const t = curve[bi].t;
    const prevDose = [...doses].reverse().find((d) => d.t <= t);
    const nextDose = doses.find((d) => d.t > t);
    const after = prevDose ? Math.round((t - prevDose.t) / 60_000) : null;
    const before = nextDose ? Math.round((nextDose.t - t) / 60_000) : null;
    const reason =
      before !== null && before < 120
        ? `The curve is least certain about ${before} minutes before a dose. A test then shows whether the dose is wearing off.`
        : after !== null
          ? `The curve is least certain about ${after} minutes after a dose. A test then pins down how long the dose lasts.`
          : "The curve is least certain here.";
    nextTest = { t: t + DAY, reason };
  }

  const warnings: string[] = [];
  const sinceDose = times.map((t) => {
    const d = [...doses].reverse().find((x) => x.t <= t);
    return d ? (t - d.t) / H : Infinity;
  });
  if (!sinceDose.some((h) => h <= 1.5)) warnings.push("No tests in the first 90 minutes after a dose, so the time to switch ON is uncertain.");
  if (!sinceDose.some((h) => h >= 2.5 && Number.isFinite(h))) warnings.push("No tests 2.5 hours or more after a dose, so wearing-off can't be seen yet.");
  if (times.some((t) => t < doses[0].t - 12 * H)) warnings.push("Some tests come before the first logged dose; add earlier doses if you took them.");
  if (!effectDetected)
    warnings.push("The tests don't yet show a clear dose effect over random variation. Keep testing at different times around doses.");
  const spanDays = (times[n - 1] - times[0]) / DAY;
  if (spanDays < 2) warnings.push("Tests span less than two days. Day-to-day learning effects can't be separated from dose effects yet.");

  return {
    ok: true,
    params,
    n,
    residualSD,
    r2: sst > 0 ? 1 - ssr / sst : 0,
    deltaBIC,
    effectDetected,
    thresholdTaps: params.e0 + main.threshold,
    curve,
    fitted: tests.map((x, i) => ({ t: x.t, y: pred[i], obs: obs[i] })),
    doses: main.doses,
    typical: {
      durationMin: interval(md("durationMin"), durs),
      onsetMin: interval(md("onsetMin"), onsets),
      gapMin: interval(md("gapBeforeNextMin"), gaps),
    },
    nextTest,
    warnings,
    ms: Date.now() - t0ms,
  };
}
