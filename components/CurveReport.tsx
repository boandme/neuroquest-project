"use client";
import { useState } from "react";
import { ResponseChart } from "./ResponseChart";
import { fmtDay, fmtMin, fmtTime } from "@/lib/time";
import type { Dose, FitResult, Interval } from "@/lib/types";
import { AXIS, axisPos, bufferBand, TEQ_REF } from "@/lib/buffer";
import { dayStrips, typicalDay } from "@/lib/onoff";
import { DiaryStrip } from "./DiaryStrip";

function Stat({ label, value, sub, tone = "brand" }: { label: string; value: string; sub?: string; tone?: "brand" | "coral" | "sage" }) {
  const color = tone === "coral" ? "text-coral" : tone === "sage" ? "text-sage" : "text-brand";
  return (
    <div className="bg-white px-4 py-3">
      <dt className="font-medium text-muted">{label}</dt>
      <dd className={`tabular mt-1 text-3xl font-bold ${color}`}>{value}</dd>
      {sub && <dd className="text-sm text-muted tabular">{sub}</dd>}
    </div>
  );
}

const range = (i: Interval | null) => (i ? `80% range ${fmtMin(i.lo)} to ${fmtMin(i.hi)}` : "not enough data");

export function CurveReport({ result, doses, tz, simulated }: { result: FitResult; doses: Dose[]; tz?: string; simulated?: boolean }) {
  const lastT = result.curve[result.curve.length - 1].t;
  const [view, setView] = useState<"day" | "all">("day");
  const recent = doses.filter((d) => d.t > lastT - 26 * 3600e3 && d.t <= lastT);
  const dayFrom = recent.length ? Math.min(...recent.map((d) => d.t)) - 1.5 * 3600e3 : lastT - 26 * 3600e3;
  const dayTo = recent.length ? Math.min(lastT, Math.max(...recent.map((d) => d.t)) + 4.5 * 3600e3) : undefined;
  const gap = result.typical.gapMin;
  const wearing = gap && gap.est >= 20;
  const typ = typicalDay(dayStrips(result, doses, tz));
  return (
    <div className="space-y-5">
      {!result.effectDetected && (
        <div role="status" className="border-2 border-warn bg-warn-soft px-4 py-3 text-warn">
          <strong>No clear dose effect yet.</strong> The summaries below are shown for completeness but shouldn&apos;t be relied on.
        </div>
      )}
      <div className="print-only border-b-2 border-ink pb-2">
        <p className="text-xl font-bold">TapCurve visit summary{simulated ? " (simulated person)" : ""}</p>
        <p>Prepared {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })} from {result.n} home tap tests. Educational prototype, not a medical device.</p>
        <p className="mt-2">Name: ______________________________ &nbsp; Appointment: ________________</p>
      </div>
      <section className="card p-4 sm:p-6" aria-labelledby="sum-h">
        <h2 id="sum-h" className="text-2xl font-bold">
          {result.effectDetected
            ? wearing
              ? `Each dose fades about ${fmtMin(gap!.est)} before the next one is due.`
              : "Each dose lasts until the next one, in this curve."
            : "Keep testing: there is no clear dose effect yet."}
        </h2>
        {typ && result.effectDetected && (
          <p className="mt-2 text-lg">
            That adds up to about <strong className="text-coral">{fmtMin(typ.offMin)} OFF</strong> on a typical waking day. OFF time per day is the main
            measure in studies of wearing-off (Hauser et al., 2000), so it is worth bringing to your next visit.
            {!wearing && " In this curve most of it falls before the first dose of the morning and after the last one at night."}
          </p>
        )}
        <dl className="mt-4 grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-3">
          <Stat label="Switches on after" value={fmtMin(result.typical.onsetMin?.est)} sub={range(result.typical.onsetMin)} />
          <Stat label="Each dose lasts" value={fmtMin(result.typical.durationMin?.est)} sub={range(result.typical.durationMin)} />
          <Stat label="OFF before the next dose" value={fmtMin(gap?.est)} sub={range(gap)} tone={wearing ? "coral" : "brand"} />
        </dl>
        <button className="btn btn-primary no-print mt-4" onClick={() => window.print()}>Print a one-page summary for your visit</button>
      </section>

      <DiaryStrip result={result} doses={doses} tz={tz} />
      {recent.length > 0 && (
        <p className="print-only">
          <strong>Doses logged on {fmtDay(recent[recent.length - 1].t, tz)}:</strong>{" "}
          {recent.filter((d) => fmtDay(d.t, tz) === fmtDay(recent[recent.length - 1].t, tz)).map((d) => `${fmtTime(d.t, tz)}${d.amount !== 1 ? ` (${d.amount}× usual)` : ""}`).join(", ")}
        </p>
      )}

      <section className="card p-4 sm:p-6 print:hidden" aria-labelledby="chart-h">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="chart-h" className="text-xl font-semibold">Response curve{simulated ? " (simulated person)" : ""}</h2>
          <div className="no-print flex gap-1" role="group" aria-label="Chart range">
            <button className={`btn btn-ghost !min-h-10 text-sm ${view === "day" ? "!bg-ink !text-white" : ""}`} aria-pressed={view === "day"} onClick={() => setView("day")}>Last day</button>
            <button className={`btn btn-ghost !min-h-10 text-sm ${view === "all" ? "!bg-ink !text-white" : ""}`} aria-pressed={view === "all"} onClick={() => setView("all")}>Last 3 days</button>
          </div>
        </div>
        <ResponseChart result={result} doses={doses} tz={tz} from={view === "day" ? dayFrom : undefined} to={view === "day" ? dayTo : undefined} />
      </section>

      {result.effectDetected && <BrainCard teqH={result.params.teqH} />}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5 print:grid-cols-1">
        <section className="card overflow-hidden lg:col-span-3 print:hidden" aria-labelledby="dose-h">
          <h2 id="dose-h" className="px-5 py-3 text-xl font-semibold">Dose by dose</h2>
          {/* on a phone each dose is one block, so the OFF time before the next dose is never off-screen */}
          <ul className="tabular border-t-2 border-ink sm:hidden">
            {result.doses.slice(-8).map((d) => (
              <li key={d.doseT} className="border-t border-line px-5 py-2">
                <p className="font-medium"><span className="text-sm font-normal text-muted">{fmtDay(d.doseT, tz)}, </span>{fmtTime(d.doseT, tz)}</p>
                <p className="text-sm">
                  {d.durationMin === null || d.durationMin < 20
                    ? <span className="text-warn">Weak or no ON</span>
                    : <>On after {fmtMin(d.onsetMin)}, lasts {fmtMin(d.durationMin)}</>}
                  {", "}peak {fmtMin(d.peakMin)}
                </p>
                <p className={`text-sm ${d.gapBeforeNextMin && d.gapBeforeNextMin >= 20 ? "font-semibold text-coral" : "text-muted"}`}>
                  {d.nextDoseT === null ? "Last dose of the day" : d.gapBeforeNextMin === null ? "" : <>Off before next: {fmtMin(d.gapBeforeNextMin)}</>}
                </p>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto sm:block" tabIndex={0} role="region" aria-label="Dose by dose table">
            <table className="tabular w-full sm:[&_td]:whitespace-nowrap">
              <caption className="sr-only">Modelled onset, peak, duration and time below threshold for each dose</caption>
              <thead className="border-b-2 border-ink text-left text-sm">
                <tr>
                  <th scope="col" className="px-5 py-2">Dose</th>
                  <th scope="col" className="px-3 py-2">On after</th>
                  <th scope="col" className="px-3 py-2">Peak</th>
                  <th scope="col" className="px-3 py-2">Lasts</th>
                  <th scope="col" className="px-3 py-2">Off before next</th>
                </tr>
              </thead>
              <tbody>
                {result.doses.slice(-8).map((d, i, all) => (
                  <tr key={d.doseT} className={`border-t border-line ${i < all.length - 4 ? "print:hidden" : ""}`}>
                    <th scope="row" className="px-5 py-2 text-left font-medium">
                      <span className="block text-sm font-normal text-muted">{fmtDay(d.doseT, tz)}</span>
                      <span className="whitespace-nowrap">{fmtTime(d.doseT, tz)}</span>
                    </th>
                    <td className="px-3 py-2">{d.durationMin !== null && d.durationMin < 20 ? "n/a" : fmtMin(d.onsetMin)}</td>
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
        <aside className="space-y-5 lg:col-span-2 print:col-span-1">
          {result.nextTest && (
            <section className="card p-5 print:hidden" aria-labelledby="next-h">
              <h2 id="next-h" className="text-lg font-semibold">Most useful next test</h2>
              <p className="tabular mt-1 text-3xl font-bold text-brand">{fmtTime(result.nextTest.t, tz)}</p>
              <p className="mt-1 text-sm text-muted">{result.nextTest.reason}</p>
            </section>
          )}
          <section className="card p-5" aria-labelledby="q-h">
            <h2 id="q-h" className="text-lg font-semibold">Questions to take to your neurologist</h2>
            <ul className="mt-2 list-disc space-y-2 pl-5">
              {typ && result.effectDetected && <li>The model puts me at about {fmtMin(typ.offMin)} OFF on a typical day. Does that match my experience?</li>}
              {wearing && <li>My tapping drops below half of its benefit about {fmtMin(gap!.est)} before my next dose. Is this wearing-off?</li>}
              {result.doses.some((d) => d.durationMin === null || d.durationMin < 20) && (
                <li>Some doses (often the first of the day) barely reach the ON threshold in my curve. Is that worth looking into?</li>
              )}
              <li>Does the time it takes each dose to work ({fmtMin(result.typical.onsetMin?.est)}) match how I feel?</li>
              <li>Are there times of day I should test more often so the picture is clearer?</li>
              <li>Could meals or other medicines be affecting how my doses work?</li>
            </ul>
            <p className="mt-3 text-sm text-muted">Don&apos;t change doses or timing based on this page. Bring it to your appointment instead.</p>
          </section>
        </aside>
      </div>

      <section className="card p-5 text-sm print:hidden" aria-labelledby="fit-h">
        <h2 id="fit-h" className="text-lg font-semibold">How well the model fits</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-4 tabular">
          <div><dt className="text-muted">Tests used</dt><dd className="text-lg font-semibold">{result.n}</dd></div>
          <div><dt className="text-muted">Variance explained (R²)</dt><dd className="text-lg font-semibold">{result.r2.toFixed(2)}</dd></div>
          <div><dt className="text-muted">Typical miss</dt><dd className="text-lg font-semibold">±{result.residualSD.toFixed(1)} taps</dd></div>
          <div><dt className="text-muted">Evidence for a dose effect (ΔBIC)</dt><dd className="text-lg font-semibold">{result.deltaBIC.toFixed(1)}</dd></div>
        </dl>
        <p className="mt-3 text-sm text-muted">
          Effect-site equilibration half-time {fmtMin(result.params.teqH * 60)}, baseline {result.params.e0.toFixed(0)} taps, maximum gain{" "}
          {result.params.emax.toFixed(0)} taps, learning trend {result.params.trendPerDay >= 0 ? "+" : ""}
          {result.params.trendPerDay.toFixed(1)} taps/day. ΔBIC above 2 is positive evidence and above 10 strong evidence that doses explain
          the tapping better than no dose effect.
        </p>
        {result.warnings.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-warn">
            {result.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        )}
        
      </section>
    </div>
  );
}

function BrainCard({ teqH }: { teqH: number }) {
  const band = bufferBand(teqH);
  const ticks = [10 / 60, 0.5, 1, 2, 4];
  const tl = (h: number) => (h < 1 ? `${Math.round(h * 60)} min` : `${h} h`);
  return (
    <section className="card p-5 print:hidden" aria-labelledby="brain-h">
      <h2 id="brain-h" className="text-xl font-semibold">What the curve says about the brain</h2>
      <p className="mt-1 max-w-3xl text-muted">
        The fitted effect-site half-time is how long the tapping response takes to catch up with levodopa in the blood. Surviving dopamine
        neurons buffer that response; Holford &amp; Nutt (2008) link the loss of those neurons to a shorter half-time, so each dose&apos;s
        effect follows the blood level more closely and fades with it.
      </p>
      <div className="relative mx-2 mb-8 mt-6" role="img" aria-label={`Fitted half-time ${tl(+teqH.toFixed(2))}, on a scale from 5 minutes to 8 hours, with published group averages: fluctuating patients 29 minutes, stable responders 2.7 hours.`}>
        <div className="h-4 bg-paper ring-1 ring-line" />
        {[
          { g: TEQ_REF.fluctuating, cls: "bg-coral/50" },
          { g: TEQ_REF.stable, cls: "bg-sage/50" },
        ].map(({ g, cls }) => (
          <div key={g.meanH} className={`absolute top-0 h-4 ${cls}`} style={{ left: `${axisPos(Math.max(AXIS.minH, g.meanH - g.sdH)) * 100}%`, width: `${(axisPos(g.meanH + g.sdH) - axisPos(Math.max(AXIS.minH, g.meanH - g.sdH))) * 100}%` }} />
        ))}
        <div className="absolute top-1/2 h-6 w-2 -translate-x-1/2 -translate-y-1/2 bg-ink" style={{ left: `${axisPos(teqH) * 100}%` }} />
        {ticks.map((h) => (
          <div key={h} className="absolute top-5 -translate-x-1/2 whitespace-nowrap clock text-sm text-muted" style={{ left: `${axisPos(h) * 100}%` }}>{tl(h)}</div>
        ))}
      </div>
      <p className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        <span className="flex items-center gap-1.5"><span className="h-3 w-5 bg-coral/50" aria-hidden="true" />patients with motor fluctuations: 29 ± 21 min</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-5 bg-sage/50" aria-hidden="true" />stable responders: 2.7 ± 1.2 h</span>
        <span className="flex items-center gap-1.5"><span className="h-4 w-1.5 bg-ink" aria-hidden="true" />this curve</span>
      </p>
      <p className="text-sm">
        <strong>This curve: {fmtMin(teqH * 60)}</strong>
        {band === "fluctuating" && ", closer to the people with motor fluctuations in that study than to stable responders."}
        {band === "stable" && ", closer to the stable responders in that study: the response is well buffered."}
        {band === "between" && ", between the two published groups."}{" "}
        <span className="text-muted">Group averages ± SD from one small study; a comparison, not a diagnosis.</span>
      </p>
    </section>
  );
}
