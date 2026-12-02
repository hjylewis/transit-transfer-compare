import { describe, expect, it } from "vitest";
import { nextStopAlong } from "@/lib/cta/next-stop";

const stops = [
  { name: "Damen", pdist: 1000 },
  { name: "Wood", pdist: 2300 },
  { name: "Ashland", pdist: 3600 },
];

describe("nextStopAlong", () => {
  it("returns the first stop past the vehicle", () => {
    expect(nextStopAlong(stops, 1500)?.name).toBe("Wood");
  });
  it("treats a vehicle at a stop as having reached it", () => {
    expect(nextStopAlong(stops, 2300)?.name).toBe("Ashland");
  });
  it("returns the first stop before the route starts", () => {
    expect(nextStopAlong(stops, 0)?.name).toBe("Damen");
  });
  it("returns null past the last stop or without data", () => {
    expect(nextStopAlong(stops, 4000)).toBeNull();
    expect(nextStopAlong(stops, null)).toBeNull();
  });
});
