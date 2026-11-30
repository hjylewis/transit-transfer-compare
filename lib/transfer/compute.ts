// Pure transfer-planning logic. No I/O: everything is passed in, so it is easy to test.
import { haversine, walkSeconds } from "./geo";

export type StopPoint = { id: string; name: string; lat: number; lon: number };

/** A stop still ahead of the rider's vehicle, with its predicted arrival (epoch ms). */
export type UpcomingStop = StopPoint & { eta: number };

export type Arrival = {
  time: number; // epoch ms
  vehicle: string; // bus vid or train run number
  destination: string;
  delayed?: boolean;
  scheduled?: boolean; // train prediction based on schedule, not live tracking
};

export type Candidate = {
  alight: UpcomingStop;
  board: StopPoint;
  distanceM: number;
  walkS: number;
};

export type Connection = {
  alight: UpcomingStop;
  board: StopPoint;
  walkS: number;
  readyAt: number; // when you'll be standing at the boarding stop
  catch: Arrival | null; // null = no qualifying prediction yet
  waitS: number | null;
  tight: boolean;
  /** The next vehicles after `catch` at the same stop, i.e. what you'd get if you miss it. */
  backups: Arrival[];
};

/** How many follow-up arrivals to report per connection. */
export const BACKUP_COUNT = 2;

export type OptionResult = {
  best: Connection | null;
  alternatives: Connection[];
  /** True when no stop on your remaining path is within walking distance of this route. */
  noTransferPoints: boolean;
};

/**
 * For each upcoming stop, find the nearest boarding stop within maxWalkM.
 * When several of your stops map to the same boarding stop, keep the shortest walk.
 */
export function findTransferPoints(
  upcoming: UpcomingStop[],
  targetStops: StopPoint[],
  maxWalkM: number,
  limit = 10,
): Candidate[] {
  const byBoard = new Map<string, Candidate>();
  for (const alight of upcoming) {
    let nearest: StopPoint | null = null;
    let nearestD = Number.POSITIVE_INFINITY;
    for (const t of targetStops) {
      const d = haversine(alight, t);
      if (d < nearestD) {
        nearestD = d;
        nearest = t;
      }
    }
    if (!nearest || nearestD > maxWalkM) continue;
    const prev = byBoard.get(nearest.id);
    if (!prev || nearestD < prev.distanceM) {
      byBoard.set(nearest.id, {
        alight,
        board: nearest,
        distanceM: nearestD,
        walkS: walkSeconds(nearestD),
      });
    }
  }
  return [...byBoard.values()]
    .sort((a, b) => a.alight.eta - b.alight.eta)
    .slice(0, limit);
}

export const TIGHT_SLACK_S = 60;

export function evaluateOption(
  candidates: Candidate[],
  arrivalsByStop: Map<string, Arrival[]>,
  opts: { now: number; minBufferS: number },
): OptionResult {
  const connections: Connection[] = [];
  for (const c of candidates) {
    // Already passed (allow a little slop for prediction lag).
    if (c.alight.eta < opts.now - 30_000) continue;
    const readyAt = c.alight.eta + c.walkS * 1000;
    const arrivals = [...(arrivalsByStop.get(c.board.id) ?? [])].sort(
      (a, b) => a.time - b.time,
    );
    const next = arrivals.find(
      (a) => a.time >= readyAt + opts.minBufferS * 1000,
    );
    if (!next) {
      connections.push({
        ...base(c, readyAt),
        catch: null,
        waitS: null,
        tight: false,
        backups: [],
      });
      continue;
    }
    const waitS = Math.round((next.time - readyAt) / 1000);
    connections.push({
      ...base(c, readyAt),
      catch: next,
      waitS,
      tight: waitS - opts.minBufferS < TIGHT_SLACK_S,
      backups: arrivals
        .filter((a) => a.time > next.time && a.vehicle !== next.vehicle)
        .slice(0, BACKUP_COUNT),
    });
  }

  connections.sort((a, b) => {
    if (a.waitS === null && b.waitS === null)
      return a.alight.eta - b.alight.eta;
    if (a.waitS === null) return 1;
    if (b.waitS === null) return -1;
    return a.waitS - b.waitS || (a.catch?.time ?? 0) - (b.catch?.time ?? 0);
  });

  const [first, ...rest] = connections;
  const best = first?.catch ? first : null;
  return {
    best,
    alternatives: best ? rest : connections,
    noTransferPoints: candidates.length === 0,
  };
}

function base(c: Candidate, readyAt: number) {
  return { alight: c.alight, board: c.board, walkS: c.walkS, readyAt };
}
