// Builds data/l-stations.json from the City of Chicago "List of 'L' Stops" dataset.
// Usage: node scripts/build-l-stations.mjs
import { writeFile } from "node:fs/promises";

const SOURCE =
  "https://data.cityofchicago.org/resource/8pix-ypme.json?$limit=1000";

// Dataset column -> Train Tracker route code
const LINE_COLUMNS = {
  red: "Red",
  blue: "Blue",
  brn: "Brn",
  g: "G",
  o: "Org",
  p: "P",
  pexp: "P",
  pnk: "Pink",
  y: "Y",
};

const res = await fetch(SOURCE);
if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
const rows = await res.json();
if (!Array.isArray(rows)) throw new Error("Unexpected response shape");

/** @type {Map<string, {mapId: string, name: string, lat: number, lon: number, lines: Set<string>}>} */
const stations = new Map();
for (const row of rows) {
  const lat = Number(row.location?.latitude);
  const lon = Number(row.location?.longitude);
  if (!row.map_id || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
  const s = stations.get(row.map_id) ?? {
    mapId: String(row.map_id),
    name: String(row.station_name),
    lat,
    lon,
    lines: new Set(),
  };
  for (const [col, code] of Object.entries(LINE_COLUMNS)) {
    if (row[col] === true || row[col] === "true") s.lines.add(code);
  }
  stations.set(row.map_id, s);
}

const out = [...stations.values()]
  .map((s) => ({ ...s, lines: [...s.lines].sort() }))
  .sort((a, b) => a.name.localeCompare(b.name));

await writeFile(
  new URL("../data/l-stations.json", import.meta.url),
  `${JSON.stringify(out, null, 0)}\n`,
);
console.log(`Wrote ${out.length} stations`);
