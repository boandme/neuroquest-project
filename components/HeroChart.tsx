"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useState } from "react";
import { ResponseChart } from "./ResponseChart";
import type { Dose, FitResult } from "@/lib/types";
import { fmtMin } from "@/lib/time";

export function HeroChart() {
  const [data, setData] = useState<{ fit: FitResult; doses: Dose[] } | null>(null);
  useEffect(() => {
    (async () => {
      const d = await apiFetch("/api/demo?persona=fluctuating&seed=42").then((r) => r.json());
      const fit = await apiFetch("/api/fit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) }).then((r) => r.json());
      if (fit.ok) setData({ fit, doses: d.doses });
    })().catch(() => {});
  }, []);
  if (!data) return <div className="card flex h-[300px] items-center justify-center p-4 text-sm text-muted">Simulating a week of tests…</div>;
  const last = data.fit.curve[data.fit.curve.length - 1].t;
  return (
    <div className="card p-4 shadow-sm">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Simulated person · one day</p>
      <ResponseChart result={data.fit} doses={data.doses} tz="UTC" from={last - 15.5 * 3600e3} to={last - 1.5 * 3600e3} compact />
      <p className="mt-2 text-sm">
        Each dose switches on after about <strong>{fmtMin(data.fit.typical.onsetMin?.est)}</strong>, lasts{" "}
        <strong>{fmtMin(data.fit.typical.durationMin?.est)}</strong>, and leaves{" "}
        <strong className="text-coral">{fmtMin(data.fit.typical.gapMin?.est)}</strong> below threshold before the next one.
      </p>
    </div>
  );
}
