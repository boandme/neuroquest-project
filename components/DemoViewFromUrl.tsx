"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { DemoView } from "./DemoView";

function Inner() {
  const value = useSearchParams().get("persona") ?? undefined;
  return <DemoView initial={value === "stable" ? "stable" : "fluctuating"} />;
}

/** DemoView, starting from the ?persona= value in the URL when there is one. */
export function DemoViewFromUrl() {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Inner />
    </Suspense>
  );
}
