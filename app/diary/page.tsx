import type { Metadata } from "next";
import { DiaryView } from "@/components/DiaryView";

export const metadata: Metadata = { title: "Diary · TapCurve" };

export default function DiaryPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold sm:text-4xl">Dose and test diary</h1>
      <p className="mt-2 max-w-2xl text-lg text-muted">Stored only in this browser. Export it to keep a copy or move it to another device.</p>
      <div className="mt-6">
        <DiaryView />
      </div>
    </div>
  );
}
