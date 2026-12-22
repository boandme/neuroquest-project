import { NextResponse } from "next/server";
import { fitResponse } from "@/lib/fit";
import { parseFitRequest } from "@/lib/validate";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Request body must be JSON." }, { status: 400 });
  }
  const parsed = parseFitRequest(body);
  if (typeof parsed === "string") return NextResponse.json({ ok: false, error: parsed }, { status: 400 });
  const result = fitResponse(parsed.tests, parsed.doses, { hand: parsed.hand, pk: parsed.pk });
  return NextResponse.json(result, { status: result.ok ? 200 : 422, headers: { "Cache-Control": "no-store" } });
}
