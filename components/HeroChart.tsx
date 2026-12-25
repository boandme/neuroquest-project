"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useState } from "react";
import { DiaryStrip } from "./DiaryStrip";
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
  if (!data) return <div className="card flex h-[320px] items-center justify-center p-4 text-muted">Simulating a week of tests</div>;
  return (
    <figure className="space-y-3">
      <DiaryStrip result={data.fit} doses={data.doses} tz="UTC" days={3} title={false} />
      <figcaption className="text-lg">
        <strong>A simulated person on four doses a day.</strong> Each dose switches on after{" "}
        <strong className="tabular">{fmtMin(data.fit.typical.onsetMin?.est)}</strong>, lasts <strong className="tabular">{fmtMin(data.fit.typical.durationMin?.est)}</strong>, and
        leaves <strong className="tabular text-coral">{fmtMin(data.fit.typical.gapMin?.est)}</strong> OFF before the next one.
      </figcaption>
    </figure>
  );
}
