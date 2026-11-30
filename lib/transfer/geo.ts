const R = 6_371_000; // metres

export type LatLon = { lat: number; lon: number };

/** Great-circle distance in metres. */
export function haversine(a: LatLon, b: LatLon): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Street-grid detour factor applied to straight-line distance. */
export const WALK_DETOUR = 1.3;
/** Average walking speed, metres per second. */
export const WALK_SPEED = 1.3;

export function walkSeconds(straightLineMetres: number): number {
  return Math.round((straightLineMetres * WALK_DETOUR) / WALK_SPEED);
}
