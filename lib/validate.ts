import type { Dose, PKSettings, TapTest } from "./types";

const MAX = 2000;
const num = (x: unknown, lo: number, hi: number) => (typeof x === "number" && Number.isFinite(x) && x >= lo && x <= hi ? x : null);

export function parseFitRequest(body: unknown): { tests: TapTest[]; doses: Dose[]; hand?: TapTest["hand"]; pk?: PKSettings } | string {
  if (!body || typeof body !== "object") return "Expected JSON with tests and doses.";
  const b = body as Record<string, unknown>;
  if (!Array.isArray(b.tests) || !Array.isArray(b.doses)) return "Expected arrays `tests` and `doses`.";
  if (b.tests.length > MAX || b.doses.length > MAX) return `At most ${MAX} tests and ${MAX} doses.`;
  const tests: TapTest[] = [];
  for (const r of b.tests as Record<string, unknown>[]) {
    const t = num(r?.t, 0, 1e14);
    const ks = num(r?.ks, 0, 400);
    if (t === null || ks === null) return "Each test needs a time and a tap count between 0 and 400.";
    const hand = r.hand === "left" ? "left" : "right";
    tests.push({ t, ks, hand });
  }
  const doses: Dose[] = [];
  for (const r of b.doses as Record<string, unknown>[]) {
    const t = num(r?.t, 0, 1e14);
    const amount = num(r?.amount ?? 1, 0.1, 5);
    if (t === null || amount === null) return "Each dose needs a time and a relative amount between 0.1 and 5.";
    doses.push({ t, amount });
  }
  let pk: PKSettings | undefined;
  if (b.pk && typeof b.pk === "object") {
    const p = b.pk as Record<string, unknown>;
    const hl = num(p.halfLifeH, 0.5, 4);
    const ab = num(p.absorptionHalfLifeH, 0.05, 2);
    if (hl === null || ab === null) return "Half-life must be 0.5-4 h and absorption half-life 0.05-2 h.";
    pk = { halfLifeH: hl, absorptionHalfLifeH: ab };
  }
  const hand = b.hand === "left" || b.hand === "right" ? b.hand : undefined;
  return { tests, doses, hand, pk };
}
