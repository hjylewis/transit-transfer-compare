"use client";

import { useQuery } from "@tanstack/react-query";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { OptionCard } from "@/components/option-card";
import { SettingsForm } from "@/components/settings-form";
import { VehiclePicker } from "@/components/vehicle-picker";
import { api } from "@/lib/fetcher";
import type { PlanResponse } from "@/lib/plan-types";
import { legLabel, type PlanRequest } from "@/lib/trip";
import { useSettings, useTrips } from "@/lib/trips/store";
import { useNow } from "@/lib/use-now";

const REFRESH_MS = 20_000;

export function TripLive() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const vehicleId = useSearchParams().get("v");
  const trips = useTrips();
  const settings = useSettings();
  const trip = trips?.find((t) => t.id === id);

  const body: PlanRequest | null =
    trip && vehicleId
      ? { mine: trip.mine, options: trip.options, vehicleId, settings }
      : null;

  const plan = useQuery({
    queryKey: ["plan", body],
    queryFn: () =>
      api<PlanResponse>("/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    enabled: body !== null,
    refetchInterval: REFRESH_MS,
    placeholderData: (prev) => prev,
  });

  if (trips === null) return null;
  if (!trip) return <p>Trip not found on this device.</p>;

  const setVehicle = (v: string | null) =>
    router.replace(v ? `${pathname}?v=${encodeURIComponent(v)}` : pathname);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">
          {trip.name || legLabel(trip.mine)}
        </h1>
        <p className="text-sm text-neutral-500">
          On {legLabel(trip.mine)}
          {vehicleId && (
            <>
              {" · "}
              {trip.mine.mode === "bus" ? "bus" : "run"} {vehicleId}{" "}
              <button
                type="button"
                className="underline"
                onClick={() => setVehicle(null)}
              >
                change
              </button>
            </>
          )}
        </p>
      </header>

      {!vehicleId ? (
        <VehiclePicker leg={trip.mine} onPick={setVehicle} />
      ) : (
        <>
          <Status
            updatedAt={plan.data?.generatedAt}
            fetching={plan.isFetching}
            error={plan.error?.message}
            onRefresh={() => plan.refetch()}
          />
          {plan.data?.mine.nextStop && (
            <p className="text-sm">
              Next stop: <strong>{plan.data.mine.nextStop}</strong>
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {(["A", "B"] as const).map((letter, i) => (
              <OptionCard
                key={letter}
                letter={letter}
                fallbackLabel={legLabel(trip.options[i])}
                option={plan.data?.options[i]}
                maxWalkM={settings.maxWalkM}
              />
            ))}
          </div>
        </>
      )}

      <SettingsForm settings={settings} />
    </div>
  );
}

function Status({
  updatedAt,
  fetching,
  error,
  onRefresh,
}: {
  updatedAt?: number;
  fetching: boolean;
  error?: string;
  onRefresh: () => void;
}) {
  const now = useNow();
  return (
    <p
      className="flex items-center gap-2 text-sm text-neutral-500"
      aria-live="polite"
    >
      {error ? (
        <span className="text-red-600">{error}</span>
      ) : updatedAt ? (
        <span>
          Updated {Math.max(0, Math.round((now - updatedAt) / 1000))}s ago
        </span>
      ) : (
        <span>Loading…</span>
      )}
      <button
        type="button"
        className="underline"
        onClick={onRefresh}
        disabled={fetching}
      >
        {fetching ? "Refreshing…" : "Refresh"}
      </button>
    </p>
  );
}
