import "server-only";
import { z } from "zod";
import { parseTrainTime } from "@/lib/time";
import { TRAIN_LINES, type TrainDir, type TrainLine } from "@/lib/train-lines";
import { arrayish, boolish, CtaError, getJson, requireEnv } from "./common";

const BASE = "https://lapi.transitchicago.com/api/1.0";

async function call<T extends z.ZodType>(
  endpoint: string,
  params: Record<string, string>,
  body: T,
): Promise<z.infer<T>> {
  const url = new URL(`${BASE}/${endpoint}`);
  url.searchParams.set("key", requireEnv("CTA_TRAIN_KEY"));
  url.searchParams.set("outputType", "JSON");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const json = await getJson(url);
  const env = z
    .object({
      ctatt: z
        .object({ errCd: z.coerce.string(), errNm: z.string().nullish() })
        .loose(),
    })
    .safeParse(json);
  if (!env.success)
    throw new CtaError(`Unexpected Train Tracker response from ${endpoint}`);
  const { errCd, errNm } = env.data.ctatt;
  if (errCd !== "0")
    throw new CtaError(`Train Tracker: ${errNm ?? `error ${errCd}`}`);
  const data = body.safeParse(env.data.ctatt);
  if (!data.success)
    throw new CtaError(`Unexpected Train Tracker response from ${endpoint}`);
  return data.data;
}

const Eta = z.object({
  staId: z.coerce.string(),
  staNm: z.string(),
  rn: z.coerce.string(),
  rt: z.string(),
  destNm: z.string(),
  trDr: z.coerce.string(),
  arrT: z.string(),
  isSch: boolish,
  isDly: boolish,
});

export type TrainEta = {
  stationId: string;
  stationName: string;
  run: string;
  line: string;
  dir: string;
  destination: string;
  time: number;
  scheduled: boolean;
  delayed: boolean;
};

const mapEta = (e: z.infer<typeof Eta>): TrainEta => ({
  stationId: e.staId,
  stationName: e.staNm,
  run: e.rn,
  line: e.rt,
  dir: e.trDr,
  destination: e.destNm,
  time: parseTrainTime(e.arrT),
  scheduled: e.isSch,
  delayed: e.isDly,
});

/** Upcoming station ETAs for a specific train run. */
export async function followTrain(run: string): Promise<TrainEta[]> {
  const r = await call(
    "ttfollow.aspx",
    { runnumber: run },
    z.object({ eta: arrayish(Eta) }),
  );
  return r.eta.map(mapEta);
}

/** Arrivals at a station (parent station "map id"). */
export async function getArrivals(mapId: string): Promise<TrainEta[]> {
  const r = await call(
    "ttarrivals.aspx",
    { mapid: mapId, max: "20" },
    z.object({ eta: arrayish(Eta) }),
  );
  return r.eta.map(mapEta);
}

const Train = z.object({
  rn: z.coerce.string(),
  destNm: z.string(),
  trDr: z.coerce.string(),
  nextStaNm: z.string(),
  isApp: boolish, // approaching the next station
  lat: z.coerce.number(),
  lon: z.coerce.number(),
  isDly: boolish,
});

/** Trains currently running on a line in a direction. */
export async function getPositions(line: TrainLine, dir: TrainDir) {
  const r = await call(
    "ttpositions.aspx",
    { rt: TRAIN_LINES[line].positionsCode },
    z.object({ route: arrayish(z.object({ train: arrayish(Train) }).loose()) }),
  );
  return r.route
    .flatMap((route) => route.train)
    .filter((t) => t.trDr === dir)
    .map((t) => ({
      id: t.rn,
      lat: t.lat,
      lon: t.lon,
      destination: t.destNm,
      nextStop: t.nextStaNm,
      approaching: t.isApp,
      delayed: t.isDly,
    }));
}
