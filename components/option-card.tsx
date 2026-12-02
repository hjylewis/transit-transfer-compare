"use client";

import { clockTime, durationMin, minutesFrom } from "@/lib/format";
import type { OptionPlan } from "@/lib/plan-types";
import type { Arrival, Connection } from "@/lib/transfer/compute";
import { useNow } from "@/lib/use-now";

export function OptionCard({
  letter,
  fallbackLabel,
  option,
  maxWalkM,
}: {
  letter: string;
  fallbackLabel: string;
  option?: OptionPlan;
  maxWalkM: number;
}) {
  const now = useNow(15_000);
  return (
    <section className="space-y-3 rounded border border-neutral-300 p-3 dark:border-neutral-700">
      <h2 className="font-semibold">
        {letter}. {option?.label ?? fallbackLabel}
      </h2>
      {!option ? (
        <p className="text-neutral-500">Loading…</p>
      ) : !option.ok ? (
        <p role="alert" className="text-red-600">
          {option.error}
        </p>
      ) : option.noTransferPoints ? (
        <p className="text-neutral-500">
          No stop left on your route is within {maxWalkM} m of this one.
        </p>
      ) : (
        <>
          {option.best ? (
            <ConnectionDetails c={option.best} now={now} />
          ) : (
            <p className="text-neutral-500">
              No arrival predictions yet for the transfer stops.
            </p>
          )}
          {option.alternatives.length > 0 && (
            <details>
              <summary className="cursor-pointer text-sm">
                Other stops ({option.alternatives.length})
              </summary>
              <ul className="mt-2 space-y-2 text-sm">
                {option.alternatives.map((c) => (
                  <li key={c.board.id}>
                    <strong>{c.alight.name}</strong> at{" "}
                    {clockTime(c.alight.eta)}, walk {durationMin(c.walkS)},{" "}
                    {c.catch && c.waitS !== null ? (
                      <>
                        wait {durationMin(c.waitS)} ({clockTime(c.catch.time)})
                        {c.tight && " · tight"}
                        {c.backups[0] &&
                          ` · next ${gapAfter(c.catch, c.backups[0])} later`}
                      </>
                    ) : (
                      "no prediction yet"
                    )}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}

function ConnectionDetails({ c, now }: { c: Connection; now: number }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
      <dt className="text-neutral-500">Get off</dt>
      <dd>
        <strong>{c.alight.name}</strong>
        <br />
        <time dateTime={new Date(c.alight.eta).toISOString()}>
          {clockTime(c.alight.eta)}
        </time>{" "}
        ({minutesFrom(c.alight.eta, now)})
      </dd>
      <dt className="text-neutral-500">Walk</dt>
      <dd>
        {durationMin(c.walkS)}
        {c.board.name !== c.alight.name && <> to {c.board.name}</>}
      </dd>
      <dt className="text-neutral-500">Wait</dt>
      <dd>
        <strong>{c.waitS !== null ? durationMin(c.waitS) : "–"}</strong>
        {c.tight && <span className="ml-2 text-amber-600">tight</span>}
      </dd>
      {c.catch && (
        <>
          <dt className="text-neutral-500">Catch</dt>
          <dd>
            <time dateTime={new Date(c.catch.time).toISOString()}>
              {clockTime(c.catch.time)}
            </time>{" "}
            · #{c.catch.vehicle} to {c.catch.destination}
            {c.catch.scheduled && (
              <span className="ml-1 text-neutral-500">(scheduled)</span>
            )}
            {c.catch.delayed && (
              <span className="ml-1 text-amber-600">(delayed)</span>
            )}
          </dd>
          <dt className="text-neutral-500">If missed</dt>
          <dd>
            {c.backups.length === 0 ? (
              <span className="text-neutral-500">none predicted yet</span>
            ) : (
              c.backups.map((b, i) => (
                <span key={`${b.vehicle}-${b.time}`}>
                  {i > 0 && ", then "}
                  <strong>{gapAfter(c.catch, b)}</strong> later (
                  <time dateTime={new Date(b.time).toISOString()}>
                    {clockTime(b.time)}
                  </time>
                  )
                </span>
              ))
            )}
          </dd>
        </>
      )}
    </dl>
  );
}

/** "+3 min": how long after the planned vehicle a backup arrives. */
function gapAfter(planned: Arrival | null, backup: Arrival): string {
  if (!planned) return "";
  return `+${durationMin((backup.time - planned.time) / 1000)}`;
}
