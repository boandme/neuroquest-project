/**
 * Calendar reminders for tap tests. Each day has one test just before the first dose and four spread through the
 * day; the four move later from one day to the next, so the tests land at different times after each dose, which is
 * what pins down the curve.
 */
const BASE_MIN = [90, 240, 420, 630];
const DAY_SHIFT_MIN = 35;
export const BEFORE_FIRST_DOSE_MIN = 10;

/** Local test times, starting on the calendar day of `start`. `firstDose` is "HH:MM". */
export function reminderTimes(firstDose: string, days: number, start: Date): Date[] {
  const m = /^(\d{1,2}):(\d{2})/.exec(firstDose);
  if (!m) return [];
  const first = Number(m[1]) * 60 + Number(m[2]);
  const at = (day: number, min: number) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + day, 0, min);
  // a late first dose would push the last tests to 11 PM or later: those are left out rather than waking someone up
  return Array.from({ length: days }, (_, d) => [
    at(d, first - BEFORE_FIRST_DOSE_MIN),
    ...BASE_MIN.map((b) => at(d, first + b + (d % 3) * DAY_SHIFT_MIN)).filter((t) => t.getTime() < at(d, 23 * 60).getTime()),
  ]).flat();
}

const two = (n: number) => String(n).padStart(2, "0");
/** Local time without a zone, so a reminder stays at the same clock time if the person travels. */
const stamp = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;

/** An iCalendar file (RFC 5545) with a five-minute event and an alert for each time. */
export function remindersIcs(times: Date[], url: string, now: Date): string {
  const made = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TapCurve//Tap test reminders//EN", "CALSCALE:GREGORIAN"];
  for (const t of times) {
    lines.push(
      "BEGIN:VEVENT", `UID:${stamp(t)}-taptest@tapcurve`, `DTSTAMP:${made}`, `DTSTART:${stamp(t)}`, "DURATION:PT5M",
      "SUMMARY:Tap test (30 seconds)", `URL:${url}`, `DESCRIPTION:${url}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Tap test (30 seconds)", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT",
    );
  }
  return [...lines, "END:VCALENDAR"].join("\r\n") + "\r\n";
}
