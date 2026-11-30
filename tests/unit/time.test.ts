import { describe, expect, it } from "vitest";
import { parseBusTime, parseTrainTime } from "@/lib/time";

describe("Chicago time parsing", () => {
  it("parses bus time in winter (CST, UTC-6)", () => {
    expect(new Date(parseBusTime("20261130 14:25")).toISOString()).toBe(
      "2026-11-30T20:25:00.000Z",
    );
  });

  it("parses bus time with seconds in summer (CDT, UTC-5)", () => {
    expect(new Date(parseBusTime("20260715 08:00:30")).toISOString()).toBe(
      "2026-07-15T13:00:30.000Z",
    );
  });

  it("parses train time", () => {
    expect(new Date(parseTrainTime("2026-11-30T14:23:00")).toISOString()).toBe(
      "2026-11-30T20:23:00.000Z",
    );
  });

  it("rejects garbage", () => {
    expect(() => parseBusTime("nope")).toThrow();
  });
});
