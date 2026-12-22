import type { Metadata } from "next";
import { MyCurve } from "@/components/MyCurve";

export const metadata: Metadata = { title: "My curve · TapCurve" };

export default function CurvePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">My response curve</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Your tap tests and doses, fitted to a model of how levodopa reaches its site of action. Bring this page to your neurologist.
      </p>
      <div className="mt-6">
        <MyCurve />
      </div>
    </div>
  );
}
