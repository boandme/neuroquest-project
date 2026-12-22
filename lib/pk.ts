import type { Dose, PDParams, PKSettings } from "./types";

export const DEFAULT_PK: PKSettings = { halfLifeH: 1.5, absorptionHalfLifeH: 0.25 };
const H = 3600_000;

/**
 * Effect-site amount (relative units) at time t after a unit oral dose, for a one-compartment
 * model with first-order absorption (ka), elimination (ke) and an effect compartment (ke0).
 * Ce(t) = ka*ke0 * sum over the three exponentials (Bateman-type solution). Normalised so that
 * the plasma curve C(t) = ka/(ka-ke) (e^-ke t - e^-ka t).
 */
export function effectUnit(tH: number, ka: number, ke: number, ke0: number): number {
  if (tH <= 0) return 0;
  // nudge equal rate constants apart to avoid division by zero
  if (Math.abs(ke0 - ke) < 1e-6) ke0 = ke * 1.000001;
  if (Math.abs(ke0 - ka) < 1e-6) ke0 = ka * 1.000001;
  if (Math.abs(ka - ke) < 1e-6) ka = ke * 1.000001;
  const a = Math.exp(-ka * tH) / ((ke - ka) * (ke0 - ka));
  const b = Math.exp(-ke * tH) / ((ka - ke) * (ke0 - ke));
  const c = Math.exp(-ke0 * tH) / ((ka - ke0) * (ke - ke0));
  return Math.max(0, ka * ke0 * (a + b + c));
}

export function plasmaUnit(tH: number, ka: number, ke: number): number {
  if (tH <= 0) return 0;
  if (Math.abs(ka - ke) < 1e-6) ka = ke * 1.000001;
  return (ka / (ka - ke)) * (Math.exp(-ke * tH) - Math.exp(-ka * tH));
}

export function rates(pk: PKSettings, teqH: number) {
  return { ka: Math.LN2 / pk.absorptionHalfLifeH, ke: Math.LN2 / pk.halfLifeH, ke0: Math.LN2 / teqH };
}

/** Effect-site amount from every earlier dose (superposition). Doses must be sorted by time. */
export function effectSite(t: number, doses: Dose[], pk: PKSettings, teqH: number): number {
  const { ka, ke, ke0 } = rates(pk, teqH);
  let s = 0;
  for (const d of doses) {
    if (d.t >= t) break;
    const dt = (t - d.t) / H;
    if (dt > 24) continue;
    s += d.amount * effectUnit(dt, ka, ke, ke0);
  }
  return s;
}

export function hillEffect(ce: number, p: PDParams): number {
  if (ce <= 0) return 0;
  const x = Math.pow(ce / p.ec50, p.hill);
  return (p.emax * x) / (1 + x);
}

/** Predicted tapping score at time t. `t0` anchors the learning-effect trend (first test time). */
export function predict(t: number, doses: Dose[], pk: PKSettings, p: PDParams, t0: number): number {
  const days = (t - t0) / (24 * H);
  return p.e0 + p.trendPerDay * days + hillEffect(effectSite(t, doses, pk, p.teqH), p);
}

/** Peak effect-site amount after a single unit dose, used to scale EC50 priors. */
export function unitPeak(pk: PKSettings, teqH: number): number {
  const { ka, ke, ke0 } = rates(pk, teqH);
  let best = 0;
  for (let m = 1; m <= 600; m += 2) best = Math.max(best, effectUnit(m / 60, ka, ke, ke0));
  return best;
}
