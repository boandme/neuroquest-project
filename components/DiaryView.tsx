"use client";
import { diaryCsv } from "@/lib/csv";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useDiary } from "@/lib/store";
import { fmtDay, fmtTime } from "@/lib/time";
import type { Hand } from "@/lib/types";

function localInput(t: number) {
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function DiaryView() {
  const { diary, addDose, addTest, removeDose, removeTest, replace } = useDiary();
  const [doseAt, setDoseAt] = useState(() => localInput(Date.now()));
  const [amount, setAmount] = useState(1);
  const [note, setNote] = useState("");
  const [testAt, setTestAt] = useState(() => localInput(Date.now()));
  const [ks, setKs] = useState("");
  const [hand, setHand] = useState<Hand>("right");
  const [msg, setMsg] = useState<string | null>(null);

  const days = useMemo(() => {
    const items = [
      ...diary.doses.map((d) => ({ kind: "dose" as const, t: d.t, d })),
      ...diary.tests.map((x) => ({ kind: "test" as const, t: x.t, x })),
    ].sort((a, b) => b.t - a.t);
    const groups = new Map<string, typeof items>();
    for (const it of items) {
      const k = fmtDay(it.t);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(it);
    }
    return [...groups.entries()];
  }, [diary]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-5">
        <form
          className="card p-5 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const t = new Date(doseAt).getTime();
            if (!Number.isFinite(t)) return setMsg("Enter a valid date and time for the dose.");
            if (t > Date.now() + 5 * 60_000) return setMsg("Log doses you have taken, not future doses.");
            addDose({ t, amount, note: note.trim() || undefined });
            setNote("");
            setMsg("Dose logged.");
          }}
          aria-labelledby="dose-h"
        >
          <h2 id="dose-h" className="text-lg font-semibold">Log a dose</h2>
          <div>
            <label className="label" htmlFor="dose-at">Taken at</label>
            <input id="dose-at" type="datetime-local" className="field" value={doseAt} onChange={(e) => setDoseAt(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="dose-amt">Size compared with your usual dose</label>
            <select id="dose-amt" className="field" value={amount} onChange={(e) => setAmount(Number(e.target.value))}>
              <option value={0.5}>Half of usual</option>
              <option value={1}>Usual dose</option>
              <option value={1.5}>One and a half</option>
              <option value={2}>Double</option>
            </select>
            <p className="mt-1 text-sm text-muted">Record what you were prescribed and actually took. TapCurve never suggests doses.</p>
          </div>
          <div>
            <label className="label" htmlFor="dose-note">Note (optional)</label>
            <input id="dose-note" className="field" maxLength={60} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. taken with breakfast" />
          </div>
          <div className="flex gap-2">
            <button className="btn btn-primary" type="submit">Add dose</button>
            <button className="btn btn-ghost" type="button" onClick={() => setDoseAt(localInput(Date.now()))}>Now</button>
          </div>
        </form>

        <form
          className="card p-5 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const t = new Date(testAt).getTime();
            const v = Number(ks);
            if (!Number.isFinite(t) || !Number.isInteger(v) || v <= 0 || v > 400) return setMsg("Enter a time and a whole tap count between 1 and 400.");
            if (t > Date.now() + 5 * 60_000) return setMsg("Add tests you have done, not future ones.");
            addTest({ t, ks: v, hand });
            setKs("");
            setMsg("Test result added.");
          }}
          aria-labelledby="man-h"
        >
          <h2 id="man-h" className="text-lg font-semibold">Add a result by hand</h2>
          <p className="text-sm text-muted">If you did the test on paper or in another tool. Otherwise use the <Link className="underline" href="/test">tap test</Link>.</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="label" htmlFor="test-at">Time</label>
              <input id="test-at" type="datetime-local" className="field" value={testAt} onChange={(e) => setTestAt(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="test-ks">Taps in 30 s</label>
              <input id="test-ks" inputMode="numeric" className="field tabular" value={ks} onChange={(e) => setKs(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="test-hand">Hand</label>
              <select id="test-hand" className="field" value={hand} onChange={(e) => setHand(e.target.value as Hand)}>
                <option value="right">Right</option>
                <option value="left">Left</option>
              </select>
            </div>
          </div>
          <button className="btn btn-ghost" type="submit">Add result</button>
        </form>
        {msg && <p role="status" className="text-sm text-sage">{msg}</p>}
      </div>

      <section className="card lg:col-span-2" aria-labelledby="tl-h">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
          <h2 id="tl-h" className="text-lg font-semibold">
            Your diary <span className="text-sm font-normal text-muted tabular">· {diary.doses.length} doses, {diary.tests.length} tests</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link href="/curve" className="btn btn-primary text-sm">See my curve</Link>
            <button
              className="btn btn-ghost text-sm"
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(new Blob([JSON.stringify(diary, null, 2)], { type: "application/json" }));
                a.download = "tapcurve-diary.json";
                a.click();
              }}
            >
              Export (backup)
            </button>
            <button
              className="btn btn-ghost text-sm"
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(new Blob([diaryCsv(diary)], { type: "text/csv" }));
                a.download = "tapcurve-diary.csv";
                a.click();
              }}
            >
              Spreadsheet (CSV)
            </button>
            <label className="btn btn-ghost text-sm cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-[#c77700]">
              Import
              <input
                type="file"
                accept=".json,application/json"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    const d = JSON.parse(await f.text());
                    if (!Array.isArray(d.doses) || !Array.isArray(d.tests)) throw new Error();
                    // the same ranges the curve fit accepts, so an imported diary can always be fitted
                    const ok = (v: unknown, lo: number, hi: number) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
                    const doses = d.doses.filter((x: { t: unknown; amount: unknown }) => x && ok(x.t, 0, 1e14) && ok(x.amount, 0.1, 5));
                    const tests = d.tests.filter((x: { t: unknown; ks: unknown }) => x && ok(x.t, 0, 1e14) && ok(x.ks, 0, 400));
                    const skipped = d.doses.length + d.tests.length - doses.length - tests.length;
                    const has = diary.doses.length + diary.tests.length;
                    if (has && !window.confirm(`Replace the ${has} entries in this browser with the ${doses.length + tests.length} in the file?`)) { setMsg("Import cancelled. Your diary is unchanged."); return; }
                    replace({ doses, tests });
                    setMsg(`Imported ${doses.length} ${doses.length === 1 ? "dose" : "doses"} and ${tests.length} ${tests.length === 1 ? "test" : "tests"}.${skipped ? ` ${skipped} entries with missing or out-of-range values were left out.` : ""}`);
                  } catch {
                    setMsg("That file isn't a TapCurve diary.");
                  }
                }}
              />
            </label>
            <button
              className="btn btn-ghost text-sm !text-coral"
              disabled={!diary.doses.length && !diary.tests.length}
              onClick={() => {
                if (window.confirm("Delete every dose and test in this browser? This can't be undone.")) replace({ doses: [], tests: [] });
              }}
            >
              Clear all
            </button>
          </div>
        </div>
        {days.length === 0 ? (
          <div className="p-8 text-center text-muted">
            <p className="font-medium text-ink">Nothing logged yet.</p>
            <p className="mt-1 text-sm">
              Log your doses here and take the <Link className="text-brand underline" href="/test">tap test</Link> a few times a day.
              Or explore a <Link className="text-brand underline" href="/demo">simulated diary</Link> first.
            </p>
          </div>
        ) : (
          <ol className="divide-y divide-line">
            {days.map(([day, items]) => (
              <li key={day} className="px-5 py-3">
                <h3 className="text-sm font-semibold text-muted">{day}</h3>
                <ul className="mt-2 space-y-1.5">
                  {items.map((it) => (
                    <li key={`${it.kind}${it.t}`} className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex items-center gap-3">
                        <span className="w-20 shrink-0 text-muted tabular">{fmtTime(it.t)}</span>
                        {it.kind === "dose" ? (
                          <span><span className="mr-2 inline-block bg-coral-soft px-1.5 py-0.5 text-sm font-semibold text-coral">Dose</span>{it.d.amount === 1 ? "usual dose" : `${it.d.amount}× usual`}{it.d.note ? ` · ${it.d.note}` : ""}</span>
                        ) : (
                          <span className="tabular"><span className="mr-2 inline-block bg-brand-soft px-1.5 py-0.5 text-sm font-semibold text-brand">Test</span>{it.x.ks} taps · {it.x.hand} hand</span>
                        )}
                      </span>
                      <button
                        className="px-2 py-1 text-sm text-muted underline-offset-2 hover:underline"
                        aria-label={`Delete ${it.kind} at ${fmtTime(it.t)}`}
                        onClick={() => (it.kind === "dose" ? removeDose(it.t) : removeTest(it.t))}
                      >
                        Delete
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
