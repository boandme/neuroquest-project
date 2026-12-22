"use client";
import { useCallback, useSyncExternalStore } from "react";
import type { Dose, TapTest } from "./types";

const KEY = "tapcurve.v1";
export interface Diary {
  doses: Dose[];
  tests: TapTest[];
}
const EMPTY: Diary = { doses: [], tests: [] };
let cache: Diary | null = null;
const listeners = new Set<() => void>();

function read(): Diary {
  if (cache) return cache;
  try {
    const raw = typeof window === "undefined" ? null : window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Diary) : EMPTY;
    cache = { doses: Array.isArray(parsed.doses) ? parsed.doses : [], tests: Array.isArray(parsed.tests) ? parsed.tests : [] };
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(d: Diary) {
  cache = { doses: [...d.doses].sort((a, b) => a.t - b.t), tests: [...d.tests].sort((a, b) => a.t - b.t) };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* storage full or blocked: keep in memory */
  }
  listeners.forEach((l) => l());
}

export function useDiary() {
  const diary = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) {
          cache = null;
          cb();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(cb);
        window.removeEventListener("storage", onStorage);
      };
    },
    read,
    () => EMPTY,
  );
  const set = useCallback((d: Diary) => write(d), []);
  return {
    diary,
    addDose: (d: Dose) => write({ ...read(), doses: [...read().doses, d] }),
    addTest: (t: TapTest) => write({ ...read(), tests: [...read().tests, t] }),
    removeDose: (t: number) => write({ ...read(), doses: read().doses.filter((d) => d.t !== t) }),
    removeTest: (t: number) => write({ ...read(), tests: read().tests.filter((x) => x.t !== t) }),
    replace: set,
  };
}
