import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/api";
import { getPatterns, getVehicles } from "@/lib/cta/bus";
import { nextStopAlong } from "@/lib/cta/next-stop";
import { getPositions } from "@/lib/cta/train";
import type { VehicleChoice } from "@/lib/plan-types";
import { unauthorized } from "@/lib/session";
import { BusLeg, TrainLeg } from "@/lib/trip";

/** Within ~1 block of the next stop counts as "approaching". */
const APPROACHING_FT = 500;

const Query = z.discriminatedUnion("mode", [BusLeg, TrainLeg]);

export async function GET(request: NextRequest) {
  const denied = await unauthorized(request);
  if (denied) return denied;

  const parsed = Query.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!parsed.success)
    return Response.json({ error: "Invalid query" }, { status: 400 });
  const leg = parsed.data;

  try {
    let vehicles: VehicleChoice[];
    if (leg.mode === "bus") {
      const [all, patterns] = await Promise.all([
        getVehicles({ rt: leg.rt }),
        getPatterns(leg.rt),
      ]);
      const patternByPid = new Map(patterns.map((p) => [p.pid, p]));
      vehicles = all
        .filter((v) => patternByPid.get(v.pid)?.dir === leg.dir)
        // Furthest along the route first, so the list reads in route order.
        .sort((a, b) => (b.pdist ?? 0) - (a.pdist ?? 0))
        .map((v) => {
          const stops = patternByPid.get(v.pid)?.stops ?? [];
          const next = nextStopAlong(stops, v.pdist);
          return {
            id: v.id,
            lat: v.lat,
            lon: v.lon,
            destination: v.destination,
            nextStop: next?.name ?? null,
            approaching:
              next?.pdist != null &&
              v.pdist != null &&
              next.pdist - v.pdist < APPROACHING_FT,
            delayed: v.delayed,
          };
        });
    } else {
      vehicles = (await getPositions(leg.line, leg.trDr)).map((t) => ({
        id: t.id,
        lat: t.lat,
        lon: t.lon,
        destination: t.destination,
        nextStop: t.nextStop,
        approaching: t.approaching,
        delayed: t.delayed,
      }));
    }
    return Response.json({ vehicles });
  } catch (err) {
    return errorResponse(err);
  }
}
