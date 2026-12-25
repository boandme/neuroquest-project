import type { Metadata } from "next";
import { MyCurve } from "@/components/MyCurve";

export const metadata: Metadata = { title: "My curve · TapCurve" };

export default function CurvePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="print:hidden text-3xl font-bold sm:text-4xl">My response curve</h1>
      <p className="print:hidden mt-2 max-w-2xl text-lg text-muted">
        Your tap tests and doses, fitted to a model of how levodopa reaches its site of action. Print the one-page summary and bring it to your neurologist.
      </p>
      <div className="mt-6 print:mt-0">
        <MyCurve />
      </div>
    </div>
  );
}
