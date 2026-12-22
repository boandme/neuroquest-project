import { NextResponse } from "next/server";
import { PERSONAS, simulate } from "@/lib/simulate";

/** Returns a simulated diary (doses + tap tests) for a demo persona. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const key = url.searchParams.get("persona") ?? PERSONAS[0].key;
  const seed = Number(url.searchParams.get("seed") ?? 42);
  const persona = PERSONAS.find((p) => p.key === key);
  if (!persona) return NextResponse.json({ ok: false, error: "Unknown persona." }, { status: 404 });
  const { doses, tests } = simulate(persona, { seed: Number.isFinite(seed) ? seed : 42 });
  return NextResponse.json({
    ok: true,
    persona: { key: persona.key, name: persona.name, blurb: persona.blurb, params: persona.params, noiseSD: persona.noiseSD },
    doses,
    tests,
  });
}
