import "server-only";
import {
  getPatterns,
  getPredictions,
  getStops,
  getVehicles,
} from "@/lib/cta/bus";
import { CtaError } from "@/lib/cta/common";
import { stationById, stationsOnLine } from "@/lib/cta/stations";
import { followTrain, getArrivals } from "@/lib/cta/train";
import type { OptionPlan, PlanResponse } from "@/lib/plan-types";
import {
  type Arrival,
  evaluateOption,
  findTransferPoints,
  type UpcomingStop,
} from "@/lib/transfer/compute";
import {
  type Leg,
  legLabel,
  type PlanRequest,
  type PlanSettings,
} from "@/lib/trip";

type Upcoming = { stops: UpcomingStop[]; destination: string | null };

async function upcomingForBus(
  leg: Extract<Leg, { mode: "bus" }>,
  vid: string,
): Promise<Upcoming> {
  const [vehicles, predictions] = await Promise.all([
    getVehicles({ vid }),
    getPredictions({ vid }),
  ]);
  const vehicle = vehicles[0];
  if (!vehicle)
    throw new CtaError("Bus not found. It may have finished its trip.", 404);

  // Coordinates come from the vehicle's pattern, falling back to the route's stop list.
  const patterns = await getPatterns(leg.rt);
  const coords = new Map<string, { lat: number; lon: number }>(
    (patterns.find((p) => p.pid === vehicle.pid)?.stops ?? []).map((s) => [
      s.id,
      s,
    ]),
  );
  if (coords.size === 0) {
    for (const s of await getStops(leg.rt, leg.dir)) coords.set(s.id, s);
  }

  const stops = predictions
    .filter((p) => coords.has(p.stopId))
    .sort((a, b) => a.time - b.time)
    .map((p) => {
      const c = coords.get(p.stopId);
      return {
        id: p.stopId,
        name: p.stopName,
        lat: c?.lat ?? 0,
        lon: c?.lon ?? 0,
        eta: p.time,
      };
    });
  return { stops, destination: vehicle.destination };
}

async function upcomingForTrain(run: string): Promise<Upcoming> {
  const etas = await followTrain(run);
  const stops = etas
    .sort((a, b) => a.time - b.time)
    .flatMap((e) => {
      const st = stationById(e.stationId);
      return st
        ? [{ id: st.id, name: st.name, lat: st.lat, lon: st.lon, eta: e.time }]
        : [];
    });
  return { stops, destination: etas[0]?.destination ?? null };
}

async function planOption(
  leg: Leg,
  upcoming: UpcomingStop[],
  settings: PlanSettings,
  now: number,
  myVehicleId: string,
): Promise<OptionPlan> {
  const label = legLabel(leg);
  try {
    const arrivals = new Map<string, Arrival[]>();
    const push = (stopId: string, a: Arrival) => {
      if (a.vehicle === myVehicleId) return;
      arrivals.set(stopId, [...(arrivals.get(stopId) ?? []), a]);
    };

    let candidates: ReturnType<typeof findTransferPoints>;
    if (leg.mode === "bus") {
      const stops = await getStops(leg.rt, leg.dir);
      candidates = findTransferPoints(upcoming, stops, settings.maxWalkM, 10);
      if (candidates.length > 0) {
        const preds = await getPredictions({
          stpid: candidates.map((c) => c.board.id),
          rt: leg.rt,
        });
        for (const p of preds) {
          if (p.dir !== leg.dir) continue;
          push(p.stopId, {
            time: p.time,
            vehicle: p.vehicle,
            destination: p.destination,
            delayed: p.delayed,
          });
        }
      }
    } else {
      candidates = findTransferPoints(
        upcoming,
        stationsOnLine(leg.line),
        settings.maxWalkM,
        5,
      );
      const results = await Promise.all(
        candidates.map((c) => getArrivals(c.board.id)),
      );
      for (const etas of results) {
        for (const e of etas) {
          if (e.line !== leg.line || e.dir !== leg.trDr) continue;
          push(e.stationId, {
            time: e.time,
            vehicle: e.run,
            destination: e.destination,
            delayed: e.delayed,
            scheduled: e.scheduled,
          });
        }
      }
    }

    const result = evaluateOption(candidates, arrivals, {
      now,
      minBufferS: settings.minBufferMin * 60,
    });
    return { ok: true, label, ...result };
  } catch (err) {
    return { ok: false, label, error: errorMessage(err) };
  }
}

export async function buildPlan(
  req: PlanRequest,
  now = Date.now(),
): Promise<PlanResponse> {
  const mine =
    req.mine.mode === "bus"
      ? await upcomingForBus(req.mine, req.vehicleId)
      : await upcomingForTrain(req.vehicleId);

  const upcoming = mine.stops.filter((s) => s.eta >= now - 30_000);
  const [a, b] = await Promise.all(
    req.options.map((leg) =>
      planOption(leg, upcoming, req.settings, now, req.vehicleId),
    ),
  );

  return {
    generatedAt: now,
    mine: {
      label: legLabel(req.mine),
      vehicleId: req.vehicleId,
      nextStop: upcoming[0]?.name ?? null,
      destination: mine.destination,
    },
    options: [a, b],
  };
}

export function errorMessage(err: unknown): string {
  if (err instanceof CtaError) return err.message;
  if (err instanceof Error && err.name === "TimeoutError")
    return "CTA request timed out";
  console.error(err);
  return "Something went wrong";
}
