import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { parseBusTime } from "@/lib/time";
import {
  arrayish,
  attempt,
  boolish,
  CtaError,
  getJson,
  requireEnv,
  unwrap,
} from "./common";

const BASE = "https://www.ctabustracker.com/bustime/api/v3";

const ErrorItem = z.object({ msg: z.string() }).loose();

async function call<T extends z.ZodType<object>>(
  endpoint: string,
  params: Record<string, string>,
  body: T,
): Promise<z.infer<T> & { errors: string[] }> {
  const url = new URL(`${BASE}/${endpoint}`);
  url.searchParams.set("key", requireEnv("CTA_BUS_KEY"));
  url.searchParams.set("format", "json");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const json = await getJson(url);
  const env = z
    .object({ "bustime-response": z.record(z.string(), z.unknown()) })
    .safeParse(json);
  if (!env.success)
    throw new CtaError(`Unexpected Bus Tracker response from ${endpoint}`);
  const inner = env.data["bustime-response"];
  const errors = arrayish(ErrorItem)
    .parse(inner.error)
    .map((e) => e.msg);
  const data = body.safeParse(inner);
  if (!data.success)
    throw new CtaError(`Unexpected Bus Tracker response from ${endpoint}`);
  return { ...(data.data as z.infer<T>), errors };
}

// ---------- Static-ish lookups (cached) ----------

const Route = z.object({
  rt: z.string(),
  rtnm: z.string(),
  rtclr: z.string().optional(),
});

export async function getRoutes() {
  return unwrap(await getRoutesCached());
}

async function getRoutesCached() {
  "use cache";
  const result = await attempt(async () => {
    const r = await call(
      "getroutes",
      {},
      z.object({ routes: arrayish(Route) }),
    );
    return r.routes.map((x) => ({ rt: x.rt, name: x.rtnm }));
  });
  // Cache good lookups for days, failures only briefly.
  if (result.ok) cacheLife("days");
  else cacheLife("seconds");
  return result;
}

const Direction = z.union([
  z.object({ id: z.string(), name: z.string().optional() }),
  z.object({ dir: z.string() }),
]);

export async function getDirections(rt: string) {
  return unwrap(await getDirectionsCached(rt));
}

async function getDirectionsCached(rt: string) {
  "use cache";
  const result = await attempt(async () => {
    const r = await call(
      "getdirections",
      { rt },
      z.object({ directions: arrayish(Direction) }),
    );
    return r.directions.map((d) => ("id" in d ? d.id : d.dir));
  });
  // Cache good lookups for days, failures only briefly.
  if (result.ok) cacheLife("days");
  else cacheLife("seconds");
  return result;
}

const Stop = z.object({
  stpid: z.coerce.string(),
  stpnm: z.string(),
  lat: z.coerce.number(),
  lon: z.coerce.number(),
});

export async function getStops(rt: string, dir: string) {
  return unwrap(await getStopsCached(rt, dir));
}

async function getStopsCached(rt: string, dir: string) {
  "use cache";
  const result = await attempt(async () => {
    const r = await call(
      "getstops",
      { rt, dir },
      z.object({ stops: arrayish(Stop) }),
    );
    return r.stops.map((s) => ({
      id: s.stpid,
      name: s.stpnm,
      lat: s.lat,
      lon: s.lon,
    }));
  });
  // Cache good lookups for days, failures only briefly.
  if (result.ok) cacheLife("days");
  else cacheLife("seconds");
  return result;
}

const PatternPoint = z.object({
  seq: z.coerce.number(),
  lat: z.coerce.number(),
  lon: z.coerce.number(),
  typ: z.string(),
  stpid: z.coerce.string().optional(),
  stpnm: z.string().optional(),
  pdist: z.coerce.number().optional(), // feet from pattern start
});
const Pattern = z.object({
  pid: z.coerce.string(),
  rtdir: z.string(),
  pt: arrayish(PatternPoint),
});

/** All patterns (variants) for a route, with ordered stops. */
export async function getPatterns(rt: string) {
  return unwrap(await getPatternsCached(rt));
}

async function getPatternsCached(rt: string) {
  "use cache";
  const result = await attempt(async () => {
    const r = await call(
      "getpatterns",
      { rt },
      z.object({ ptr: arrayish(Pattern) }),
    );
    return r.ptr.map((p) => ({
      pid: p.pid,
      dir: p.rtdir,
      stops: p.pt
        .filter((pt) => pt.typ === "S" && pt.stpid)
        .sort((a, b) => a.seq - b.seq)
        .map((pt) => ({
          id: pt.stpid as string,
          name: pt.stpnm ?? "",
          lat: pt.lat,
          lon: pt.lon,
          pdist: pt.pdist ?? null,
        })),
    }));
  });
  // Cache good lookups for days, failures only briefly.
  if (result.ok) cacheLife("days");
  else cacheLife("seconds");
  return result;
}

// ---------- Real-time (never cached) ----------

const Vehicle = z.object({
  vid: z.coerce.string(),
  lat: z.coerce.number(),
  lon: z.coerce.number(),
  hdg: z.coerce.number().optional(),
  pid: z.coerce.string(),
  pdist: z.coerce.number().optional(), // feet travelled along the pattern
  rt: z.string(),
  des: z.string(),
  dly: boolish,
  tmstmp: z.string(),
});

export async function getVehicles(params: { rt: string } | { vid: string }) {
  const r = await call(
    "getvehicles",
    params,
    z.object({ vehicle: arrayish(Vehicle) }),
  );
  return r.vehicle.map((v) => ({
    id: v.vid,
    lat: v.lat,
    lon: v.lon,
    pid: v.pid,
    pdist: v.pdist ?? null,
    rt: v.rt,
    destination: v.des,
    delayed: v.dly,
  }));
}

const Prediction = z.object({
  typ: z.string(), // "A" arrival, "D" departure
  stpid: z.coerce.string(),
  stpnm: z.string(),
  vid: z.coerce.string(),
  rt: z.string(),
  rtdir: z.string(),
  des: z.string(),
  prdtm: z.string(),
  dly: boolish,
});

export type BusPrediction = {
  stopId: string;
  stopName: string;
  vehicle: string;
  rt: string;
  dir: string;
  destination: string;
  time: number;
  delayed: boolean;
};

export async function getPredictions(
  params: { vid: string } | { stpid: string[]; rt?: string },
): Promise<BusPrediction[]> {
  const q: Record<string, string> =
    "vid" in params
      ? { vid: params.vid }
      : {
          stpid: params.stpid.slice(0, 10).join(","),
          ...(params.rt ? { rt: params.rt } : {}),
        };
  const r = await call(
    "getpredictions",
    q,
    z.object({ prd: arrayish(Prediction) }),
  );
  return r.prd.map((p) => ({
    stopId: p.stpid,
    stopName: p.stpnm,
    vehicle: p.vid,
    rt: p.rt,
    dir: p.rtdir,
    destination: p.des,
    time: parseBusTime(p.prdtm),
    delayed: p.dly,
  }));
}
