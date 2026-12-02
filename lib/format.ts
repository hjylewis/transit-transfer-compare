const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago",
  hour: "numeric",
  minute: "2-digit",
});

export const clockTime = (ms: number) => clock.format(ms);

export function minutesFrom(ms: number, now: number): string {
  const m = Math.round((ms - now) / 60_000);
  if (m <= 0) return "now";
  return `in ${m} min`;
}

export const durationMin = (s: number) =>
  `${Math.max(0, Math.round(s / 60))} min`;
