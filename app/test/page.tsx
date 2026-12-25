import type { Metadata } from "next";
import { Reminders } from "@/components/Reminders";
import { TapTest } from "@/components/TapTest";

export const metadata: Metadata = { title: "Tap test · TapCurve" };

export default function TestPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold sm:text-4xl">30-second tap test</h1>
      <p className="mt-2 max-w-2xl text-lg text-muted">
        Based on the BRAIN test, an alternating two-key tapping test validated as an online measure of upper-limb motor function in
        Parkinson&apos;s disease (Noyce et al., 2014).
      </p>
      <div className="mt-6">
        <TapTest />
      </div>
      <Reminders />
    </div>
  );
}
