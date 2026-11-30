import { describe, expect, it } from "vitest";
import {
  type Arrival,
  evaluateOption,
  findTransferPoints,
  type StopPoint,
  type UpcomingStop,
} from "@/lib/transfer/compute";

const NOW = Date.UTC(2026, 10, 30, 20, 0, 0);
const min = (m: number) => NOW + m * 60_000;

// Rider heading north along a street; ~0.0045° lat ≈ 500 m between stops.
const upcoming: UpcomingStop[] = [
  { id: "m1", name: "Lake", lat: 41.885, lon: -87.666, eta: min(3) },
  { id: "m2", name: "Randolph", lat: 41.8895, lon: -87.666, eta: min(5) },
  { id: "m3", name: "Grand", lat: 41.894, lon: -87.666, eta: min(8) },
];

// Transfer route stops: one ~110 m east of each rider stop, plus one far away.
const target: StopPoint[] = [
  { id: "t1", name: "T-Lake", lat: 41.885, lon: -87.6647 },
  { id: "t2", name: "T-Randolph", lat: 41.8895, lon: -87.6647 },
  { id: "t3", name: "T-Grand", lat: 41.894, lon: -87.6647 },
  { id: "far", name: "Far away", lat: 41.95, lon: -87.7 },
];

const arr = (time: number, vehicle = "v"): Arrival => ({
  time,
  vehicle,
  destination: "Downtown",
});

describe("findTransferPoints", () => {
  it("pairs each upcoming stop with nearby boarding stops and skips far ones", () => {
    const c = findTransferPoints(upcoming, target, 300);
    expect(c.map((x) => x.board.id)).toEqual(["t1", "t2", "t3"]);
    expect(c[0].distanceM).toBeGreaterThan(80);
    expect(c[0].distanceM).toBeLessThan(140);
    expect(c[0].walkS).toBeGreaterThan(60);
  });

  it("returns nothing when nothing is within walking distance", () => {
    expect(findTransferPoints(upcoming, target, 50)).toEqual([]);
  });

  it("keeps the closest rider stop when several map to one boarding stop", () => {
    const one = [target[1]];
    const c = findTransferPoints(upcoming, one, 1000);
    expect(c).toHaveLength(1);
    expect(c[0].alight.id).toBe("m2");
  });
});

describe("evaluateOption", () => {
  const candidates = findTransferPoints(upcoming, target, 300);
  const opts = { now: NOW, minBufferS: 120 };

  it("picks the connection with the shortest wait", () => {
    const arrivals = new Map([
      ["t1", [arr(min(12), "a")]], // long wait
      ["t2", [arr(min(9.5), "b")]], // ready ~6.8 → wait ~2.7 min
      ["t3", [arr(min(20), "c")]],
    ]);
    const r = evaluateOption(candidates, arrivals, opts);
    expect(r.best?.board.id).toBe("t2");
    expect(r.best?.catch?.vehicle).toBe("b");
    expect(r.alternatives).toHaveLength(2);
    expect(r.noTransferPoints).toBe(false);
  });

  it("skips a vehicle that arrives inside the buffer and takes the next one", () => {
    // Ready at t1 ≈ 4.4 min. Vehicle at 5 min is inside the 2-min buffer.
    const arrivals = new Map([
      ["t1", [arr(min(5), "too-close"), arr(min(15), "next")]],
    ]);
    const r = evaluateOption(candidates.slice(0, 1), arrivals, opts);
    expect(r.best?.catch?.vehicle).toBe("next");
  });

  it("lists the next vehicles after the one you catch as backups", () => {
    const arrivals = new Map([
      [
        "t1",
        [
          arr(min(5), "too-close"), // inside buffer: never a backup
          arr(min(23), "third"),
          arr(min(10), "catch"),
          arr(min(13), "second"),
          arr(min(40), "fourth"),
        ],
      ],
    ]);
    const r = evaluateOption(candidates.slice(0, 1), arrivals, opts);
    expect(r.best?.catch?.vehicle).toBe("catch");
    expect(r.best?.backups.map((a) => a.vehicle)).toEqual(["second", "third"]);
  });

  it("has no backups when only one vehicle is predicted", () => {
    const arrivals = new Map([["t1", [arr(min(10))]]]);
    const r = evaluateOption(candidates.slice(0, 1), arrivals, opts);
    expect(r.best?.backups).toEqual([]);
  });

  it("flags tight connections", () => {
    // Ready ≈ 4.4 min; buffer 2 → earliest 6.4; arrive 6.8 → slack < 60s.
    const arrivals = new Map([["t1", [arr(min(6.8))]]]);
    const r = evaluateOption(candidates.slice(0, 1), arrivals, opts);
    expect(r.best?.tight).toBe(true);
  });

  it("reports no data when there are no predictions", () => {
    const r = evaluateOption(candidates, new Map(), opts);
    expect(r.best).toBeNull();
    expect(r.alternatives).toHaveLength(3);
    expect(r.alternatives.every((c) => c.catch === null)).toBe(true);
  });

  it("drops stops the rider has already passed", () => {
    const later = { now: min(6), minBufferS: 120 };
    const arrivals = new Map([
      ["t1", [arr(min(30))]],
      ["t2", [arr(min(30))]],
      ["t3", [arr(min(30))]],
    ]);
    const r = evaluateOption(candidates, arrivals, later);
    const ids = [r.best, ...r.alternatives].map((c) => c?.board.id);
    expect(ids).toEqual(["t3"]);
  });

  it("marks when no transfer points exist", () => {
    expect(evaluateOption([], new Map(), opts).noTransferPoints).toBe(true);
  });
});
