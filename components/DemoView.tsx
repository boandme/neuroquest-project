"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useState } from "react";
import { CurveReport } from "./CurveReport";
import type { Dose, FitError, FitResult, PDParams, TapTest } from "@/lib/types";
import { fmtMin } from "@/lib/time";
import { useDiary } from "@/lib/store";
import Link from "next/link";

interface Demo {
  persona: { key: string; name: string; blurb: string; params: PDParams; noiseSD: number };
  doses: Dose[];
  tests: TapTest[];
}

const KEYS = [
  ["fluctuating", "Person A: wearing off"],
  ["stable", "Person B: smooth response"],
] as const;

export function DemoView({ initial = "fluctuating" }: { initial?: string }) {
  const [key, setKey] = useState(initial);
  const [seed, setSeed] = useState(42);
  const [demo, setDemo] = useState<Demo | null>(null);
  const [fit, setFit] = useState<FitResult | FitError | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const { diary, replace } = useDiary();

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    (async () => {
      try {
        const d: Demo = await apiFetch(`/api/demo?persona=${key}&seed=${seed}`, { signal: ctrl.signal }).then((r) => r.json());
        setDemo(d);
        const f = await apiFetch("/api/fit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tests: d.tests, doses: d.doses }),
          signal: ctrl.signal,
        }).then((r) => r.json());
        setFit(f);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setFit({ ok: false, error: "Couldn't load the demo." });
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    })();
    return () => ctrl.abort();
  }, [key, seed]);

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center gap-2">
        {KEYS.map(([k, label]) => (
          <button key={k} className={`btn ${key === k ? "btn-primary" : "btn-ghost"}`} aria-pressed={key === k} onClick={() => setKey(k)}>
            {label}
          </button>
        ))}
        <button className="btn btn-ghost" onClick={() => setSeed((s) => s + 1)}>New random week</button>
        <button
          className="btn btn-ghost"
          disabled={!demo}
          onClick={() => {
            if (!demo) return;
            if ((diary.doses.length || diary.tests.length) && !window.confirm("Replace the diary in this browser with this simulated week?")) return;
            replace({ doses: demo.doses, tests: demo.tests.map((t) => ({ ...t, simulated: true })) });
            setCopied(true);
          }}
        >
          Copy into my diary
        </button>
        {copied && <Link href="/diary" className="text-sm font-semibold text-brand underline">Open the diary to edit it</Link>}
        <span className="text-sm text-muted" aria-live="polite">{loading ? "Simulating and fitting…" : ""}</span>
      </div>
      {demo && (
        <div className="border-2 border-brand bg-brand-soft px-4 py-3 text-ink print:hidden">
          <strong>{demo.persona.name}.</strong> {demo.persona.blurb} {demo.tests.length} simulated tap tests over 5 days, with random
          noise (SD {demo.persona.noiseSD} taps) and a small practice effect. The true effect-site half-time is{" "}
          {fmtMin(demo.persona.params.teqH * 60)}; the fit below doesn&apos;t know that.
        </div>
      )}
      {fit && !fit.ok && <div role="alert" className="card p-6 text-coral">{fit.error}</div>}
      {fit && fit.ok && demo && <CurveReport result={fit} doses={demo.doses} tz="UTC" simulated />}
    </div>
  );
}
