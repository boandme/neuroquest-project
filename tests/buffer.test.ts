import { describe, expect, it } from "vitest";
import { axisPos, bufferBand } from "@/lib/buffer";

describe("effect-site half-time vs published groups", () => {
  it("places half an hour with fluctuating patients and 3 h with stable ones", () => {
    expect(bufferBand(0.5)).toBe("fluctuating");
    expect(bufferBand(3)).toBe("stable");
    expect(bufferBand(1.15)).toBe("between");
  });
  it("maps the axis ends to 0 and 1 and clamps", () => {
    expect(axisPos(5 / 60)).toBeCloseTo(0, 9);
    expect(axisPos(8)).toBeCloseTo(1, 9);
    expect(axisPos(100)).toBe(1);
  });
});
