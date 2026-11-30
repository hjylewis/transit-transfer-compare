/**
 * The first stop strictly ahead of a vehicle on its pattern.
 * `pdist` values are feet from the start of the pattern.
 */
export function nextStopAlong<T extends { pdist: number | null }>(
  stops: T[],
  vehiclePdist: number | null,
): T | null {
  if (vehiclePdist === null) return null;
  return stops.find((s) => s.pdist !== null && s.pdist > vehiclePdist) ?? null;
}
