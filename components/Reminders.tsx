"use client";
import { useState } from "react";
import { reminderTimes, remindersIcs } from "@/lib/reminders";

const DAYS = 3;

/** Tests only help if they happen at varied times, so put them in the person's own calendar. Nothing leaves the browser. */
export function Reminders() {
  const [first, setFirst] = useState("08:00");
  const [saved, setSaved] = useState(false);
  const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d; };
  const day = reminderTimes(first, 1, new Date(2026, 0, 1));
  const clock = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "\u00a0");
  const save = () => {
    const url = new URL("./", window.location.href);
    const ics = remindersIcs(reminderTimes(first, DAYS, tomorrow()), url.origin + url.pathname, new Date());
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "tap-test-reminders.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    setSaved(true);
  };
  return (
    <section className="card mt-8 p-5 sm:p-6" aria-labelledby="remind-h">
      <h2 id="remind-h" className="text-2xl font-bold">Get reminded to test</h2>
      <p className="mt-2 max-w-2xl text-muted">
        Puts up to five short alerts a day in your calendar for {DAYS} days, starting tomorrow. The times shift a little each day so your tests catch every part of
        a dose.
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <div className="w-44">
          <label className="label" htmlFor="first-dose">First dose of the day</label>
          <input id="first-dose" type="time" className="field" value={first} onChange={(e) => { setFirst(e.target.value); setSaved(false); }} />
        </div>
        <button type="button" className="btn btn-primary" onClick={save} disabled={day.length === 0}>Add reminders to my calendar</button>
      </div>
      {day.length > 0 && <p className="mt-4 tabular"><span className="font-semibold">Day 1:</span> {day.map(clock).join(", ")}</p>}
      <p className="mt-2 text-sm text-muted" role="status">
        {saved
          ? "Saved as tap-test-reminders.ics. Open the file to add the alerts to your calendar."
          : "Keep taking your doses at your usual times. The alerts say only \u201cTap test\u201d, with a link to this page."}
      </p>
    </section>
  );
}
