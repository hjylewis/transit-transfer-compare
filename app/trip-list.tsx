"use client";

import Link from "next/link";
import { legLabel } from "@/lib/trip";
import { deleteTrip, useTrips } from "@/lib/trips/store";

export function TripList() {
  const trips = useTrips();
  if (trips === null) return null;
  if (trips.length === 0) {
    return (
      <p className="text-neutral-500">
        No saved trips yet. Create one to get started.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
      {trips.map((t) => (
        <li key={t.id} className="flex items-start justify-between gap-3 py-3">
          <Link href={`/trip/${t.id}`} className="min-w-0 flex-1">
            <span className="block font-medium underline">
              {t.name || legLabel(t.mine)}
            </span>
            <span className="block text-sm text-neutral-500">
              {legLabel(t.mine)} → {legLabel(t.options[0])} /{" "}
              {legLabel(t.options[1])}
            </span>
          </Link>
          <button
            type="button"
            className="text-sm text-neutral-500 underline"
            onClick={() =>
              confirm(`Delete "${t.name || legLabel(t.mine)}"?`) &&
              deleteTrip(t.id)
            }
          >
            Delete
          </button>
        </li>
      ))}
    </ul>
  );
}
