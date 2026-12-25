"use client";
import { fmtDay, fmtMin, fmtTime } from "@/lib/time";
import { dayStrips, SLOT_MIN, typicalDay } from "@/lib/onoff";
import type { Dose, FitResult } from "@/lib/types";
import { useWidth } from "./useWidth";

const ON = "#1a4f9c", OFF = "#a33a1f";

/** The fitted curve as the paper ON/OFF diary: one row of half-hour boxes per day. */
export function DiaryStrip({ result, doses, tz, days = 3, title = true }: { result: FitResult; doses: Dose[]; tz?: string; days?: number; title?: boolean }) {
  const [ref, w] = useWidth<HTMLDivElement>(900);
  const strips = dayStrips(result, doses, tz).slice(-days);
  const typ = typicalDay(dayStrips(result, doses, tz));
  if (!strips.length || !typ) return null;
  const narrow = w < 640;
  const labelW = narrow ? 0 : 110, sumW = narrow ? 0 : 120;
  // one shared clock axis so the rows line up hour by hour
  const hourOf = (t: number) => { const d = new Date(t); const p = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "numeric", hourCycle: "h23", timeZone: tz }).formatToParts(d); return +p.find((x) => x.type === "hour")!.value + +p.find((x) => x.type === "minute")!.value / 60; };
  const h0 = Math.floor(Math.min(...strips.map((s) => hourOf(s.start))));
  const h1 = Math.ceil(Math.max(...strips.map((s) => hourOf(s.start) + (s.end - s.start) / 3600e3)));
  const gridW = w - labelW - sumW;
  const sx = (h: number) => labelW + ((h - h0) / (h1 - h0)) * gridW;
  const box = (gridW / (h1 - h0)) * (SLOT_MIN / 60);
  const rowH = narrow ? 78 : 44, top = 18;
  const H = top + strips.length * rowH + 26;
  const ticks = Array.from({ length: h1 - h0 + 1 }, (_, i) => h0 + i).filter((h) => h % (narrow ? 4 : 2) === 0);
  const hl = (h: number) => fmtTime(Date.UTC(2026, 0, 1, h % 24), "UTC").replace(":00", "");
  return (
    <section className="card p-4 sm:p-6" aria-labelledby="diary-h">
      {title && (
        <>
          <h2 id="diary-h" className="text-xl font-semibold">Your days as an ON/OFF diary</h2>
          <p className="mt-1 max-w-3xl text-muted">
            The layout of the Parkinson&apos;s home diary (Hauser et al., 2000): half-hour boxes across the waking day, ON when the fitted tapping is above
            the ON threshold. About <strong className="text-coral">{fmtMin(typ.offMin)} OFF</strong> and <strong className="text-brand">{fmtMin(typ.onMin)} ON</strong>{" "}
            on a typical day{typ.complete ? "" : " (no complete day yet)"}.
          </p>
        </>
      )}
      <div ref={ref} className="mt-4">
        <svg viewBox={`0 0 ${w} ${H}`} className="h-auto w-full" role="img" aria-label={strips.map((s) => `${fmtDay(s.start, tz)}: ${fmtMin(s.offMin)} OFF, ${fmtMin(s.onMin)} ON`).join("; ")}>
          <defs>
            <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill={OFF} /><line x1="0" y1="0" x2="0" y2="6" stroke="#fff" strokeWidth="1.6" opacity="0.55" />
            </pattern>
          </defs>
          {ticks.map((h) => (
            <g key={h}>
              {strips.map((_, r) => {
                const y = top + r * rowH + (narrow ? 32 : 0);
                return <line key={r} x1={sx(h)} x2={sx(h)} y1={y - 3} y2={y + (narrow ? 30 : 28) + 3} stroke="#c5ccd6" />;
              })}
              <text x={sx(h)} y={H - 6} textAnchor="middle" fontSize="13" fill="#3f4a5c" fontFamily="var(--font-mono)">{hl(h)}</text>
            </g>
          ))}
          {strips.map((s, r) => {
            const y = top + r * rowH + (narrow ? 32 : 0);
            const bh = narrow ? 30 : 28;
            const off0 = hourOf(s.start);
            return (
              <g key={s.key}>
                {narrow ? (
                  <text x={0} y={y - 15} fontSize="14" fontWeight="600" fill="#121a2b">{fmtDay(s.start, tz)} <tspan fontWeight="400" fill="#3f4a5c">· OFF {fmtMin(s.offMin)}</tspan></text>
                ) : (
                  <text x={0} y={y + bh / 2 + 5} fontSize="14" fontWeight="600" fill="#121a2b">{fmtDay(s.start, tz)}</text>
                )}
                {s.slots.map((sl, i) => (
                  <rect key={sl.t} x={sx(off0 + (i * SLOT_MIN) / 60) + 1} y={y} width={Math.max(1, box - 2)} height={bh} fill={sl.state === "on" ? ON : "url(#hatch)"} />
                ))}
                {s.doses.map((d) => {
                  const x = sx(hourOf(d));
                  return <path key={d} d={`M${x} ${y - 1} l-6 -9 h12 z`} fill="#121a2b" />;
                })}
                {!narrow && (
                  <text x={w - sumW + 12} y={y + bh / 2 + 5} fontSize="14" fill="#121a2b">
                    <tspan fontWeight="700" fill={OFF}>OFF {fmtMin(s.offMin)}</tspan>
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        <span className="flex items-center gap-1.5"><svg width="16" height="16" aria-hidden="true"><rect width="16" height="16" fill={ON} /></svg>ON</span>
        <span className="flex items-center gap-1.5"><svg width="16" height="16" aria-hidden="true"><rect width="16" height="16" fill={OFF} /><path d="M0 16L16 0" stroke="#fff" strokeWidth="1.6" opacity=".55" /></svg>OFF</span>
        <span className="flex items-center gap-1.5"><svg width="12" height="10" aria-hidden="true"><path d="M0 0h12L6 10z" fill="#121a2b" /></svg>dose</span>
        <span>Each day runs from an hour before its first dose to four hours after its last. Modelled from your tests, not a record of how you felt.</span>
      </p>
    </section>
  );
}
