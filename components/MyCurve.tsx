"use client";
import { apiFetch } from "@/lib/api-client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CurveReport } from "./CurveReport";
import { useDiary } from "@/lib/store";
import type { FitError, FitResult, Hand } from "@/lib/types";
import { MIN_TESTS } from "@/lib/fit";

export function MyCurve() {
  const { diary } = useDiary();
  const [hand, setHand] = useState<Hand>("right");
  const [res, setRes] = useState<FitResult | FitError | null>(null);
  const [loading, setLoading] = useState(false);
  const count = diary.tests.filter((t) => t.hand === hand).length;

  useEffect(() => {
    if (count < MIN_TESTS || !diary.doses.length) {
      setRes(null);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    apiFetch("/api/fit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tests: diary.tests, doses: diary.doses, hand }),
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then(setRes)
      .catch((e) => e.name !== "AbortError" && setRes({ ok: false, error: "Couldn't reach the fitting service. Try again." }))
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [diary, hand, count]);

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center gap-2" role="group" aria-label="Hand">
        {(["right", "left"] as const).map((h) => (
          <button key={h} className={`btn ${hand === h ? "btn-primary" : "btn-ghost"}`} aria-pressed={hand === h} onClick={() => setHand(h)}>
            {h === "right" ? "Right hand" : "Left hand"}
          </button>
        ))}
        {loading && <span className="text-sm text-muted" aria-live="polite">Fitting your curve…</span>}
      </div>
      {count < MIN_TESTS || !diary.doses.length ? (
        <div className="card p-6">
          <h2 className="text-lg font-semibold">Not enough data yet</h2>
          <div className="mt-3 h-3 max-w-md border border-line bg-paper" aria-hidden="true">
            <div className="h-full bg-brand" style={{ width: `${Math.min(100, (count / MIN_TESTS) * 100)}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted tabular">
            {count} of {MIN_TESTS} {hand}-hand tests · {diary.doses.length} dose{diary.doses.length === 1 ? "" : "s"} logged
          </p>
          <p className="mt-3 text-sm">
            Take the <Link className="text-brand underline" href="/test">tap test</Link> at different times between doses and log each
            dose in the <Link className="text-brand underline" href="/diary">diary</Link>. Want to see what you&apos;ll get?{" "}
            <Link className="text-brand underline" href="/demo">Open a simulated example</Link>.
          </p>
        </div>
      ) : res && !res.ok ? (
        <div role="alert" className="card p-6 text-coral">{res.error}</div>
      ) : res && res.ok ? (
        <CurveReport result={res} doses={diary.doses} simulated={diary.tests.some((t) => t.simulated)} />
      ) : null}
    </div>
  );
}
