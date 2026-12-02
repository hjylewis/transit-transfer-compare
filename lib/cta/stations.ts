import stations from "@/data/l-stations.json";
import type { TrainLine } from "@/lib/train-lines";
import type { StopPoint } from "@/lib/transfer/compute";

type Station = StopPoint & { lines: string[] };

const all: Station[] = stations.map((s) => ({
  id: s.mapId,
  name: s.name,
  lat: s.lat,
  lon: s.lon,
  lines: s.lines,
}));
const byId = new Map(all.map((s) => [s.id, s]));

export function stationById(mapId: string): Station | undefined {
  return byId.get(mapId);
}

export function stationsOnLine(line: TrainLine): Station[] {
  return all.filter((s) => s.lines.includes(line));
}
