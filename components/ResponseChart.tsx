"use client";
import { fmtDay, fmtTime } from "@/lib/time";
import type { Dose, FitResult } from "@/lib/types";

const M = { l: 52, r: 16, t: 18, b: 52 };

function hourIn(t: number, tz?: string): number {
  return Number(new Date(t).toLocaleString("en-US", { hour: "numeric", hourCycle: "h23", timeZone: tz }));
}

export function ResponseChart({
  result,
  doses,
  tz,
  from,
  to,
  title = "Tapping score over time",
  compact = false,
}: {
  compact?: boolean;
  result: FitResult;
  doses: Dose[];
  tz?: string;
  from?: number;
  to?: number;
  title?: string;
}) {
  const W = compact ? 620 : 1000;
  const H = compact ? 300 : 340;
  const x0 = from ?? result.curve[0].t;
  const x1 = to ?? result.curve[result.curve.length - 1].t;
  const curve = result.curve.filter((c) => c.t >= x0 && c.t <= x1);
  const pts = result.fitted.filter((p) => p.t >= x0 && p.t <= x1);
  const ds = doses.filter((d) => d.t >= x0 && d.t <= x1);
  const ys = [...curve.flatMap((c) => [c.lo, c.hi, c.y]), ...pts.map((p) => p.obs)].filter(Number.isFinite);
  const yMin = Math.floor((Math.min(...ys) - 3) / 5) * 5;
  const yMax = Math.ceil((Math.max(...ys) + 3) / 5) * 5;
  const sx = (t: number) => M.l + ((t - x0) / (x1 - x0)) * (W - M.l - M.r);
  const sy = (y: number) => H - M.b - ((y - yMin) / (yMax - yMin)) * (H - M.t - M.b);
  const line = curve.map((c, i) => `${i ? "L" : "M"}${sx(c.t).toFixed(1)} ${sy(c.y).toFixed(1)}`).join("");
  const band =
    curve.map((c, i) => `${i ? "L" : "M"}${sx(c.t).toFixed(1)} ${sy(c.hi).toFixed(1)}`).join("") +
    [...curve].reverse().map((c) => `L${sx(c.t).toFixed(1)} ${sy(c.lo).toFixed(1)}`).join("") +
    "Z";
  const span = x1 - x0;
  const stepH = span > 2.5 * 86400e3 ? 6 : span > 30 * 3600e3 ? 4 : 2;
  const ticks: number[] = [];
  const start = Math.ceil(x0 / 3600e3) * 3600e3;
  for (let t = start; t <= x1; t += 3600e3) if (hourIn(t, tz) % stepH === 0) ticks.push(t);
  const yTicks: number[] = [];
  for (let y = yMin; y <= yMax; y += (yMax - yMin) > 40 ? 10 : 5) yTicks.push(y);
  const thr = result.thresholdTaps;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-labelledby="chart-t chart-d">
        <title id="chart-t">{title}</title>
        <desc id="chart-d">
          {`${pts.length} tap tests and ${ds.length} doses. The line is the fitted response; the shaded band is the 80% bootstrap range.`}
        </desc>
        {yTicks.map((y) => (
          <g key={y}>
            <line x1={M.l} x2={W - M.r} y1={sy(y)} y2={sy(y)} stroke="#e6eaf0" />
            <text x={M.l - 8} y={sy(y) + 4} textAnchor="end" fontSize="12" fill="#4d5a6b" className="tabular">{y}</text>
          </g>
        ))}
        {ticks.map((t) => {
          const midnight = hourIn(t, tz) === 0;
          return (
            <g key={t}>
              <line x1={sx(t)} x2={sx(t)} y1={M.t} y2={H - M.b} stroke={midnight ? "#c3ccd8" : "#f0f2f5"} />
              <text x={sx(t)} y={H - M.b + 18} textAnchor="middle" fontSize="12" fill="#4d5a6b">
                {fmtTime(t, tz).replace(":00", "")}
              </text>
              {midnight && (
                <text x={sx(t) + 4} y={M.t + 12} fontSize="12" fontWeight="600" fill="#16202e">{fmtDay(t, tz)}</text>
              )}
            </g>
          );
        })}
        {Number.isFinite(thr) && thr > yMin && thr < yMax && (
          <g>
            <line x1={M.l} x2={W - M.r} y1={sy(thr)} y2={sy(thr)} stroke="#2f7a5b" strokeDasharray="6 5" strokeWidth="1.5" />
            <text x={W - M.r - 4} y={sy(thr) - 6} textAnchor="end" fontSize="12" fill="#2f7a5b" fontWeight="600">ON threshold</text>
          </g>
        )}
        <path d={band} fill="#3a3f9e" opacity="0.13" />
        <path d={line} fill="none" stroke="#3a3f9e" strokeWidth="2.5" />
        {ds.map((d) => (
          <g key={d.t}>
            <line x1={sx(d.t)} x2={sx(d.t)} y1={M.t} y2={H - M.b} stroke="#c2492f" strokeWidth="1" opacity="0.35" />
            <path d={`M${sx(d.t)} ${H - M.b - 2} l-6 -11 h12 z`} fill="#c2492f" />
          </g>
        ))}
        {pts.map((p) => (
          <circle key={p.t} cx={sx(p.t)} cy={sy(p.obs)} r="4.5" fill="#fff" stroke="#16202e" strokeWidth="1.8" />
        ))}
        <text x={14} y={(H - M.b + M.t) / 2} transform={`rotate(-90 14 ${(H - M.b + M.t) / 2})`} textAnchor="middle" fontSize="12" fill="#4d5a6b">
          taps per 30 s
        </text>
        <text x={(W + M.l) / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="#4d5a6b">time of day</text>
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5"><svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4.5" fill="#fff" stroke="#16202e" strokeWidth="1.6" /></svg>tap test</span>
        <span className="flex items-center gap-1.5"><svg width="18" height="10" aria-hidden="true"><path d="M0 5h18" stroke="#3a3f9e" strokeWidth="2.5" /></svg>fitted response</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-4 rounded-sm bg-brand/15" />80% range</span>
        <span className="flex items-center gap-1.5"><svg width="12" height="11" aria-hidden="true"><path d="M6 11 L0 0 H12 Z" fill="#c2492f" /></svg>dose</span>
        <span className="flex items-center gap-1.5"><svg width="18" height="10" aria-hidden="true"><path d="M0 5h18" stroke="#2f7a5b" strokeDasharray="4 3" strokeWidth="1.5" /></svg>half of the full dose benefit</span>
      </figcaption>
    </figure>
  );
}
