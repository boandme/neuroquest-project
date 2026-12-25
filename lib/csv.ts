import type { Dose, TapTest } from "./types";

/** The diary as a spreadsheet a clinician or family member can open: one row per dose or test, oldest first. */
export function diaryCsv(diary: { doses: Dose[]; tests: TapTest[] }, tz?: string): string {
  const date = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: tz });
  const time = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz });
  const q = (v: string | number | undefined) => {
    const s = v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows: [number, string[]][] = [
    ...diary.doses.map((d) => [d.t, [date(d.t), time(d.t), "dose", String(d.amount), "", "", "", d.note ?? ""]] as [number, string[]]),
    ...diary.tests.map((x) => [x.t, [date(x.t), time(x.t), "tap test", "", String(x.ks), x.hand, x.at !== undefined ? String(x.at) : "", x.simulated ? "simulated" : ""]] as [number, string[]]),
  ].sort((a, b) => a[0] - b[0]);
  const head = ["date", "time", "entry", "dose (1 = usual)", "taps in 30 s", "hand", "dwell ms", "note"];
  return [head, ...rows.map((r) => r[1])].map((r) => r.map(q).join(",")).join("\n") + "\n";
}
