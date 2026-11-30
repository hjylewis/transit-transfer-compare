// CTA APIs return Chicago local wall-clock times with no offset.
// Servers (e.g. Vercel) run in UTC, so convert explicitly.

const TZ = "America/Chicago";

const fmt = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Offset (ms) of Chicago local time from UTC at the given instant. */
function chicagoOffsetMs(utcMs: number): number {
  const p = Object.fromEntries(
    fmt.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]),
  );
  const asUtc = Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day),
    Number(p.hour),
    Number(p.minute),
    Number(p.second),
  );
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

function chicagoPartsToEpoch(
  y: number,
  mo: number,
  d: number,
  h: number,
  mi: number,
  s: number,
): number {
  const wall = Date.UTC(y, mo - 1, d, h, mi, s);
  let ts = wall - chicagoOffsetMs(wall);
  // Re-check once in case the guess crossed a DST boundary.
  const corrected = wall - chicagoOffsetMs(ts);
  if (corrected !== ts) ts = corrected;
  return ts;
}

/** Bus Tracker format: "YYYYMMDD HH:mm" or "YYYYMMDD HH:mm:ss". */
export function parseBusTime(s: string): number {
  const m = /^(\d{4})(\d{2})(\d{2}) (\d{2}):(\d{2})(?::(\d{2}))?$/.exec(
    s.trim(),
  );
  if (!m) throw new Error(`Bad bus time: ${s}`);
  const [, y, mo, d, h, mi, sec] = m;
  return chicagoPartsToEpoch(+y, +mo, +d, +h, +mi, +(sec ?? 0));
}

/** Train Tracker format: "YYYY-MM-DDTHH:mm:ss". */
export function parseTrainTime(s: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/.exec(s.trim());
  if (!m) throw new Error(`Bad train time: ${s}`);
  const [, y, mo, d, h, mi, sec] = m;
  return chicagoPartsToEpoch(+y, +mo, +d, +h, +mi, +sec);
}
