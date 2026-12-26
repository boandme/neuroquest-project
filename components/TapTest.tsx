"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { scoreTaps, type TapEvent, type TapScores, type Target } from "@/lib/tap";
import { useDiary } from "@/lib/store";
import type { Hand } from "@/lib/types";
import { testContext } from "@/lib/context";
import { MIN_TESTS } from "@/lib/fit";

const DURATION = 30_000;
type Phase = "idle" | "countdown" | "running" | "done";

export function TapTest() {
  const { addTest, diary } = useDiary();
  const [hand, setHand] = useState<Hand>("right");
  const [phase, setPhase] = useState<Phase>("idle");
  const [count, setCount] = useState(3);
  const [left, setLeft] = useState(DURATION);
  const [taps, setTaps] = useState(0);
  const [scores, setScores] = useState<TapScores | null>(null);
  const [saved, setSaved] = useState(false);
  const [interrupted, setInterrupted] = useState(false);
  const events = useRef<TapEvent[]>([]);
  const start = useRef(0);
  const open = useRef(new Map<string, TapEvent>());
  const areaRef = useRef<HTMLDivElement>(null);

  const finish = useCallback(() => {
    setPhase("done");
    setScores(scoreTaps(events.current, DURATION));
  }, []);

  useEffect(() => {
    if (phase !== "countdown") return;
    if (count === 0) {
      events.current = [];
      start.current = performance.now();
      setTaps(0);
      setPhase("running");
      areaRef.current?.focus();
      return;
    }
    const t = setTimeout(() => setCount((c) => c - 1), 800);
    return () => clearTimeout(t);
  }, [phase, count]);

  useEffect(() => {
    if (phase !== "running") return;
    const id = setInterval(() => {
      const rem = DURATION - (performance.now() - start.current);
      setLeft(Math.max(0, rem));
      if (rem <= 0) {
        clearInterval(id);
        finish();
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase, finish]);

  // Leaving the page mid-test (a call, another app, the screen locking) would save a run with a gap in it as a slow test.
  useEffect(() => {
    if (phase !== "running" && phase !== "countdown") return;
    const vis = () => {
      if (document.visibilityState === "hidden") {
        events.current = [];
        setInterrupted(true);
        setPhase("idle");
      }
    };
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, [phase]);

  const down = (key: string, target: Target | null) => {
    if (phase !== "running") return;
    const e: TapEvent = { down: performance.now() - start.current, target };
    events.current.push(e);
    open.current.set(key, e);
    setTaps((n) => n + 1);
  };
  const up = (key: string) => {
    const e = open.current.get(key);
    if (e) {
      e.up = performance.now() - start.current;
      open.current.delete(key);
    }
  };

  useEffect(() => {
    if (phase !== "running") return;
    const kd = (e: KeyboardEvent) => {
      if (e.repeat) return;
      e.preventDefault();
      const k = e.key.toLowerCase();
      down(`k${e.code}`, k === "s" ? "L" : k === ";" ? "R" : null);
    };
    const ku = (e: KeyboardEvent) => up(`k${e.code}`);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  });

  const begin = () => {
    setInterrupted(false);
    setScores(null);
    setSaved(false);
    setLeft(DURATION);
    setCount(3);
    setPhase("countdown");
  };

  const targetBtn = (t: Target, label: string) => (
    <div
      role="presentation"
      onPointerDown={(e) => {
        e.stopPropagation();
        e.preventDefault();
        down(`p${e.pointerId}`, t);
      }}
      onPointerUp={(e) => up(`p${e.pointerId}`)}
      className={`flex h-28 w-28 select-none items-center justify-center rounded-full text-3xl font-bold shadow-inner transition sm:h-36 sm:w-36 ${
        phase === "running" ? "bg-brand text-white active:scale-95" : "bg-brand-soft text-brand"
      }`}
    >
      {label}
    </div>
  );

  const todays = diary.tests.filter((t) => Date.now() - t.t < 86400e3).length;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <section className="card p-3 sm:p-5 lg:col-span-2" aria-labelledby="tt-h">
        <h2 id="tt-h" className="sr-only">Tapping area</h2>
        <div
          ref={areaRef}
          tabIndex={-1}
          aria-live="off"
          onPointerDown={(e) => {
            if (phase === "running") down(`p${e.pointerId}`, null);
          }}
          onPointerUp={(e) => up(`p${e.pointerId}`)}
          className="relative flex min-h-[340px] touch-none flex-col items-center justify-center gap-6 border-2 border-line bg-paper p-3 outline-none sm:p-6"
        >
          {phase === "idle" && (
            <div className="text-center">
              {interrupted && (
                <p className="mx-auto mb-3 max-w-md font-semibold" role="status">
                  The last test stopped because you left the page, so it was not saved. Start again when you are ready.
                </p>
              )}
              <p className="text-lg font-semibold">Ready when you are</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted">
                Using one index finger, alternate between the two targets as fast and accurately as you can for 30 seconds. On a
                keyboard, alternate the <kbd className="rounded border px-1">S</kbd> and <kbd className="rounded border px-1">;</kbd> keys.
              </p>
            </div>
          )}
          {phase === "countdown" && <p className="text-6xl font-semibold tabular text-brand" aria-live="assertive">{count || "Go"}</p>}
          {(phase === "running" || phase === "idle") && (
            <div className="flex items-center gap-6 sm:gap-16">
              {targetBtn("L", "S")}
              {targetBtn("R", ";")}
            </div>
          )}
          {phase === "running" && (
            <div className="w-full max-w-md">
              <div className="h-3 border border-line bg-white" aria-hidden="true">
                <div className="h-full bg-brand transition-[width]" style={{ width: `${(left / DURATION) * 100}%` }} />
              </div>
              <p className="mt-2 text-center text-sm text-muted tabular">{Math.ceil(left / 1000)} s left · {taps} taps</p>
            </div>
          )}
          {phase === "done" && scores && (
            <div className="w-full max-w-lg text-center" aria-live="polite">
              <p className="font-semibold text-muted">Kinesia score</p>
              <p className="text-6xl font-semibold tabular text-brand">{scores.ks}</p>
              <p className="text-sm text-muted">correct alternating taps in 30 seconds</p>
              <dl className="mt-5 grid grid-cols-3 gap-3 text-sm tabular">
                <div className="border border-line bg-white p-3"><dt className="text-muted">Dwell (akinesia)</dt><dd className="text-lg font-semibold">{scores.at ?? "–"} ms</dd></div>
                <div className="border border-line bg-white p-3"><dt className="text-muted">Rhythm SD</dt><dd className="text-lg font-semibold">{scores.is !== null ? Math.round(Math.sqrt(scores.is)) : "–"} ms</dd></div>
                <div className="border border-line bg-white p-3"><dt className="text-muted">Accuracy (1 = perfect)</dt><dd className="text-lg font-semibold">{scores.ds.toFixed(2)}</dd></div>
              </dl>
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {phase !== "running" && phase !== "countdown" && (
            <button className="btn btn-primary !px-6 !py-3 text-base" onClick={begin}>
              {phase === "done" ? "Test again" : "Start 30-second test"}
            </button>
          )}
          {phase === "running" && (
            <button className="btn btn-ghost" onClick={() => { setPhase("idle"); setScores(null); }}>Cancel</button>
          )}
          {phase === "done" && scores && (
            <button
              className="btn btn-ghost"
              disabled={saved || scores.ks === 0}
              onClick={() => {
                addTest({ t: Date.now(), hand, ks: scores.ks, at: scores.at ?? undefined, is: scores.is ?? undefined, ds: scores.ds, durationS: 30 });
                setSaved(true);
              }}
            >
              {saved ? "Saved to diary" : "Save to my diary"}
            </button>
          )}
          {saved && <Link className="font-semibold text-brand underline underline-offset-4 hover:decoration-2" href="/diary">Log a dose</Link>}
        </div>
        {phase === "done" && scores && (() => {
          const c = testContext(Date.now(), diary.doses, diary.tests, hand, MIN_TESTS);
          return (
            <div className={`mt-4 border-2 px-4 py-2 ${c.needsDose ? "border-warn bg-warn-soft" : "border-brand bg-brand-soft"}`} aria-live="polite">
              <p className="font-semibold">{c.dose}</p>
              {saved && <p className="mt-1 text-muted">{c.count}</p>}
            </div>
          );
        })()}
      </section>
      <aside className="space-y-5">
        <fieldset className="card p-5">
          <legend className="sr-only">Hand</legend>
          <p className="label">Hand</p>
          <div className="flex gap-2">
            {(["right", "left"] as const).map((h) => (
              <label key={h} className={`btn flex-1 cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-[#c77700] ${hand === h ? "btn-primary" : "btn-ghost"}`}>
                <input type="radio" name="hand" className="sr-only" checked={hand === h} onChange={() => setHand(h)} disabled={phase === "running"} />
                {h === "right" ? "Right" : "Left"}
              </label>
            ))}
          </div>
          <p className="mt-2 text-sm text-muted">Use the same hand every time. Your curve is fitted one hand at a time.</p>
        </fieldset>
        <div className="card p-5 text-sm">
          <h3 className="font-semibold">Getting a useful curve</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted">
            <li>Test 4–6 times a day for a few days: once before your first dose, then at different times between doses.</li>
            <li>Log every dose with its time in the diary.</li>
            <li>Sit the same way each time. The first few days usually get faster with practice; the model allows for that.</li>
          </ul>
          <p className="mt-3 text-sm text-muted tabular">{todays} test{todays === 1 ? "" : "s"} saved in the last 24 hours.</p>
        </div>
      </aside>
    </div>
  );
}
