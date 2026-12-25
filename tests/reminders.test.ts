import { describe, expect, it } from "vitest";
import { reminderTimes, remindersIcs } from "@/lib/reminders";

const start = new Date(2026, 11, 30, 15, 20);
const hm = (d: Date) => `${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;

describe("tap test reminders", () => {
  it("puts one test before the first dose and four through the day", () => {
    expect(reminderTimes("08:00", 1, start).map(hm)).toEqual(["30 7:50", "30 9:30", "30 12:00", "30 15:00", "30 18:30"]);
  });
  it("moves the later tests from day to day and crosses the month end", () => {
    const t = reminderTimes("08:00", 3, start).map(hm);
    expect(t).toHaveLength(15);
    expect(t.slice(5, 7)).toEqual(["31 7:50", "31 10:05"]);
    expect(t.slice(10, 12)).toEqual(["1 7:50", "1 10:40"]);
  });
  it("reaches at least the eight tests a curve needs in two days", () => {
    expect(reminderTimes("06:30", 2, start).length).toBeGreaterThanOrEqual(8);
  });
  it("returns nothing for an empty time", () => {
    expect(reminderTimes("", 3, start)).toEqual([]);
  });
  it("writes a valid calendar: one alert per event, CRLF, short lines, unique ids", () => {
    const ics = remindersIcs(reminderTimes("08:00", 3, start), "https://boandme.github.io/tapcurve/test/", start);
    const lines = ics.split("\r\n");
    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(lines.filter((l) => l === "BEGIN:VEVENT")).toHaveLength(15);
    expect(lines.filter((l) => l === "TRIGGER:PT0M")).toHaveLength(15);
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    expect(Math.max(...lines.map((l) => l.length))).toBeLessThanOrEqual(75);
    expect(new Set(lines.filter((l) => l.startsWith("UID:"))).size).toBe(15);
    expect(ics).toContain("DTSTART:20261230T075000");
  });
});

describe("late first dose", () => {
  it("drops tests that would fall at 11 PM or later instead of waking someone up", () => {
    const t = reminderTimes("13:00", 3, new Date(2026, 0, 1));
    for (const d of t) expect(d.getHours() < 23 && d.getHours() >= 5).toBe(true);
    expect(t.length).toBeLessThan(15);
    expect(reminderTimes("08:00", 3, new Date(2026, 0, 1))).toHaveLength(15);
  });
});
