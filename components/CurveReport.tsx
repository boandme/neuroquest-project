"use client";
import { useState } from "react";
import { ResponseChart } from "./ResponseChart";
import { fmtDay, fmtMin, fmtTime } from "@/lib/time";
import type { Dose, FitResult, Interval } from "@/lib/types";

function Stat({ label, value, sub, tone = "brand" }: { label: string; value: string; sub?: string; tone?: "brand" | "coral" | "sage" }) {
  const color = tone === "coral" ? "text-coral" : tone === "sage" ? "text-sage" : "text-brand";
  return (
    <div className="card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className={`mt-1 text-3xl font-semibold tabular ${color}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-muted tabular">{sub}</p>}
    </div>
  );
}

const range = (i: Interval | null) => (i ? `80% range ${fmtMin(i.lo)} – ${fmtMin(i.hi)}` : "not enough data");

export function CurveReport({ result, doses, tz, simulated }: { result: FitResult; doses: Dose[]; tz?: string; simulated?: boolean }) {
  const lastT = result.curve[result.curve.length - 1].t;
  const [view, setView] = useState<"day" | "all">("day");
  const recent = doses.filter((d) => d.t > lastT - 26 * 3600e3 && d.t <= lastT);
  const dayFrom = recent.length ? Math.min(...recent.map((d) => d.t)) - 1.5 * 3600e3 : lastT - 26 * 3600e3;
  const dayTo = recent.length ? Math.min(lastT, Math.max(...recent.map((d) => d.t)) + 4.5 * 3600e3) : undefined;
  const gap = result.typical.gapMin;
  const wearing = gap && gap.est >= 20;
  return (
    <div className="space-y-5">
      {!result.effectDetected && (
        <div role="status" className="rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-sm text-warn">
          <strong>No clear dose effect yet.</strong> The summaries below are shown for completeness but shouldn&apos;t be relied on.
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Switches on after" value={fmtMin(result.typical.onsetMin?.est)} sub={range(result.typical.onsetMin)} />
        <Stat label="Each dose lasts" value={fmtMin(result.typical.durationMin?.est)} sub={range(result.typical.durationMin)} tone="sage" />
        <Stat
          label="Below threshold before next dose"
          value={fmtMin(gap?.est)}
          sub={range(gap)}
          tone={wearing ? "coral" : "brand"}
        />
      </div>

      <section className="card p-4 sm:p-5" aria-labelledby="chart-h">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="chart-h" className="text-lg font-semibold">Response curve{simulated ? " (simulated person)" : ""}</h2>
          <div className="no-print flex gap-1" role="group" aria-label="Chart range">
            <button className={`btn text-xs !py-1.5 ${view === "day" ? "btn-primary" : "btn-ghost"}`} aria-pressed={view === "day"} onClick={() => setView("day")}>Last day</button>
            <button className={`btn text-xs !py-1.5 ${view === "all" ? "btn-primary" : "btn-ghost"}`} aria-pressed={view === "all"} onClick={() => setView("all")}>Last 3 days</button>
          </div>
        </div>
        <ResponseChart result={result} doses={doses} tz={tz} from={view === "day" ? dayFrom : undefined} to={view === "day" ? dayTo : undefined} />
      </section>

      <div className="grid gap-5 lg:grid-cols-5">
        <section className="card overflow-hidden lg:col-span-3" aria-labelledby="dose-h">
          <h2 id="dose-h" className="border-b border-line px-5 py-3 text-lg font-semibold">Dose by dose</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular">
              <caption className="sr-only">Modelled onset, peak, duration and time below threshold for each dose</caption>
              <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th scope="col" className="px-5 py-2">Dose</th>
                  <th scope="col" className="px-3 py-2">On after</th>
                  <th scope="col" className="px-3 py-2">Peak</th>
                  <th scope="col" className="px-3 py-2">Lasts</th>
                  <th scope="col" className="px-3 py-2">Off before next</th>
                </tr>
              </thead>
              <tbody>
                {result.doses.slice(-8).map((d) => (
                  <tr key={d.doseT} className="border-t border-line">
                    <th scope="row" className="px-5 py-2 text-left font-medium">{fmtDay(d.doseT, tz)}, {fmtTime(d.doseT, tz)}</th>
                    <td className="px-3 py-2">{d.durationMin !== null && d.durationMin < 20 ? "–" : fmtMin(d.onsetMin)}</td>
                    <td className="px-3 py-2">{fmtMin(d.peakMin)}</td>
                    <td className="px-3 py-2">
                      {d.durationMin === null || d.durationMin < 20 ? <span className="text-warn">weak or no ON</span> : fmtMin(d.durationMin)}
                    </td>
                    <td className={`px-3 py-2 ${d.gapBeforeNextMin && d.gapBeforeNextMin >= 20 ? "font-semibold text-coral" : ""}`}>
                      {d.nextDoseT === null ? "last dose of the day" : fmtMin(d.gapBeforeNextMin)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <aside className="space-y-5 lg:col-span-2">
          {result.nextTest && (
            <section className="card p-5" aria-labelledby="next-h">
              <h2 id="next-h" className="text-lg font-semibold">Most useful next test</h2>
              <p className="mt-1 text-2xl font-semibold text-brand tabular">{fmtTime(result.nextTest.t, tz)}</p>
              <p className="mt-1 text-sm text-muted">{result.nextTest.reason}</p>
            </section>
          )}
          <section className="card p-5" aria-labelledby="q-h">
            <h2 id="q-h" className="text-lg font-semibold">Questions to take to your neurologist</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
              {wearing && <li>My tapping drops below half of its benefit about {fmtMin(gap!.est)} before my next dose. Is this wearing-off?</li>}
              {result.doses.some((d) => d.durationMin === null || d.durationMin < 20) && (
                <li>Some doses (often the first of the day) barely reach the ON threshold in my curve. Is that worth looking into?</li>
              )}
              <li>Does the time it takes each dose to work ({fmtMin(result.typical.onsetMin?.est)}) match how I feel?</li>
              <li>Are there times of day I should test more often so the picture is clearer?</li>
              <li>Could meals or other medicines be affecting how my doses work?</li>
            </ul>
            <p className="mt-3 text-xs text-muted">Don&apos;t change doses or timing based on this page. Bring it to your appointment instead.</p>
          </section>
        </aside>
      </div>

      <section className="card p-5 text-sm" aria-labelledby="fit-h">
        <h2 id="fit-h" className="text-lg font-semibold">How well the model fits</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-4 tabular">
          <div><dt className="text-muted">Tests used</dt><dd className="text-lg font-semibold">{result.n}</dd></div>
          <div><dt className="text-muted">Variance explained (R²)</dt><dd className="text-lg font-semibold">{result.r2.toFixed(2)}</dd></div>
          <div><dt className="text-muted">Typical miss</dt><dd className="text-lg font-semibold">±{result.residualSD.toFixed(1)} taps</dd></div>
          <div><dt className="text-muted">Evidence for a dose effect (ΔBIC)</dt><dd className="text-lg font-semibold">{result.deltaBIC.toFixed(1)}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-muted">
          Effect-site equilibration half-time {fmtMin(result.params.teqH * 60)}, baseline {result.params.e0.toFixed(0)} taps, maximum gain{" "}
          {result.params.emax.toFixed(0)} taps, learning trend {result.params.trendPerDay >= 0 ? "+" : ""}
          {result.params.trendPerDay.toFixed(1)} taps/day. ΔBIC above 2 is positive evidence and above 10 strong evidence that doses explain
          the tapping better than no dose effect.
        </p>
        {result.warnings.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm text-warn">
            {result.warnings.map((w) => (
              <li key={w}>• {w}</li>
            ))}
          </ul>
        )}
        <button className="btn btn-ghost no-print mt-4" onClick={() => window.print()}>Print this report</button>
      </section>
    </div>
  );
}
