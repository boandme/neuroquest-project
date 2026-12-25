import { describe, expect, it } from "vitest";
import { effectUnit, plasmaUnit, rates, DEFAULT_PK } from "@/lib/pk";
import { fitResponse } from "@/lib/fit";
import { PERSONAS, simulate } from "@/lib/simulate";
import { nelderMead } from "@/lib/optimize";

describe("pharmacokinetics", () => {
  it("effect-site solution matches numerical integration of dCe/dt = ke0 (C - Ce)", () => {
    const { ka, ke, ke0 } = rates(DEFAULT_PK, 0.5);
    let ce = 0;
    const dt = 1e-4;
    for (let t = 0; t < 3; t += dt) ce += dt * ke0 * (plasmaUnit(t, ka, ke) - ce);
    expect(effectUnit(3, ka, ke, ke0)).toBeCloseTo(ce, 3);
  });
  it("plasma peak lands under an hour and halves every 1.5 h at the tail", () => {
    const { ka, ke } = rates(DEFAULT_PK, 1);
    let peakT = 0;
    for (let t = 0; t < 4; t += 0.01) if (plasmaUnit(t, ka, ke) > plasmaUnit(peakT, ka, ke)) peakT = t;
    expect(peakT).toBeGreaterThan(0.3);
    expect(peakT).toBeLessThan(1);
    expect(plasmaUnit(8, ka, ke) / plasmaUnit(6.5, ka, ke)).toBeCloseTo(0.5, 2);
  });
});

describe("optimizer", () => {
  it("finds the Rosenbrock minimum", () => {
    const r = nelderMead(([x, y]) => (1 - x) ** 2 + 100 * (y - x * x) ** 2, [-1.2, 1], { maxIter: 5000, tol: 1e-12 });
    expect(r.x[0]).toBeCloseTo(1, 2);
    expect(r.x[1]).toBeCloseTo(1, 2);
  });
});

describe("fitting simulated people", () => {
  const A = PERSONAS[0];
  const B = PERSONAS[1];
  const simA = simulate(A, { seed: 3 });
  const fitA = fitResponse(simA.tests, simA.doses, { bootstrap: 20 });
  const simB = simulate(B, { seed: 3 });
  const fitB = fitResponse(simB.tests, simB.doses, { bootstrap: 20 });
  it("detects a dose effect", () => {
    if (!fitA.ok || !fitB.ok) throw new Error("fit failed");
    expect(fitA.effectDetected).toBe(true);
    expect(fitA.deltaBIC).toBeGreaterThan(10);
  });
  it("recovers baseline and size of effect roughly", () => {
    if (!fitA.ok) throw new Error();
    expect(fitA.params.e0).toBeGreaterThan(A.params.e0 - 5);
    expect(fitA.params.e0).toBeLessThan(A.params.e0 + 5);
    expect(fitA.residualSD).toBeLessThan(A.noiseSD * 1.6);
  });
  it("tells a fast, wearing-off responder from a smooth one", () => {
    if (!fitA.ok || !fitB.ok) throw new Error();
    expect(fitA.params.teqH).toBeLessThan(fitB.params.teqH);
    expect(fitA.typical.gapMin?.est ?? 0).toBeGreaterThan(fitB.typical.gapMin?.est ?? 0);
  });
  it("finds a wearing-off gap before the next dose for person A", () => {
    if (!fitA.ok) throw new Error();
    expect(fitA.typical.durationMin!.est).toBeGreaterThan(60);
    expect(fitA.typical.durationMin!.est).toBeLessThan(240);
    expect(fitA.typical.gapMin!.est).toBeGreaterThan(15);
  });
  it("gives intervals that contain the estimate and suggests a next test", () => {
    if (!fitA.ok) throw new Error();
    const d = fitA.typical.durationMin!;
    expect(d.lo).toBeLessThanOrEqual(d.est + 1);
    expect(d.hi).toBeGreaterThanOrEqual(d.est - 1);
    expect(fitA.nextTest).not.toBeNull();
  });
  it("never shows a range that leaves out its own estimate", () => {
    for (const f of [fitA, fitB]) {
      if (!f.ok) throw new Error();
      for (const i of [f.typical.onsetMin, f.typical.durationMin, f.typical.gapMin]) {
        if (!i) continue;
        expect(i.lo).toBeLessThanOrEqual(i.est);
        expect(i.hi).toBeGreaterThanOrEqual(i.est);
      }
    }
  });
});

describe("honesty checks", () => {
  it("refuses with too few tests", () => {
    const sim = simulate(PERSONAS[0], { seed: 1 });
    const r = fitResponse(sim.tests.slice(0, 5), sim.doses);
    expect(r.ok).toBe(false);
  });
  it("does not claim an effect when tapping is unrelated to doses", () => {
    const sim = simulate(PERSONAS[0], { seed: 5 });
    let s = 9;
    const noise = sim.tests.map((t) => {
      s = (s * 16807) % 2147483647;
      return { ...t, ks: 50 + ((s / 2147483647) - 0.5) * 8 };
    });
    const r = fitResponse(noise, sim.doses, { bootstrap: 5 });
    if (!r.ok) throw new Error();
    expect(r.effectDetected).toBe(false);
    expect(r.warnings.join(" ")).toMatch(/clear dose effect/);
  });
});

import { summariseDoses } from "@/lib/fit";
describe("recovery against the simulated truth", () => {
  it("estimates person A's duration and wearing-off gap within 25 minutes of the true curve", () => {
    for (const seed of [11, 42]) {
      const A = PERSONAS[0];
      const s = simulate(A, { seed });
      const fit = fitResponse(s.tests, s.doses, { bootstrap: 5 });
      if (!fit.ok) throw new Error();
      const truth = summariseDoses(A.params, { doses: s.doses, tests: s.tests, pk: DEFAULT_PK, t0: s.tests[0].t, scale: 50 }, s.doses[0].t, s.doses[s.doses.length - 1].t);
      const med = (k: "durationMin" | "gapBeforeNextMin") => {
        const xs = truth.doses.map((d) => d[k]).filter((x): x is number => x !== null).sort((a, b) => a - b);
        return xs[Math.floor(xs.length / 2)];
      };
      expect(Math.abs(fit.typical.durationMin!.est - med("durationMin"))).toBeLessThan(25);
      expect(Math.abs(fit.typical.gapMin!.est - med("gapBeforeNextMin"))).toBeLessThan(25);
    }
  });
});
