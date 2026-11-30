"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/lib/fetcher";
import type { VehicleChoice } from "@/lib/plan-types";
import { haversine, type LatLon } from "@/lib/transfer/geo";
import type { Leg } from "@/lib/trip";

export function VehiclePicker({
  leg,
  onPick,
}: {
  leg: Leg;
  onPick: (id: string) => void;
}) {
  const [here, setHere] = useState<LatLon | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [selected, setSelected] = useState("");

  const params = new URLSearchParams(
    leg.mode === "bus"
      ? { mode: "bus", rt: leg.rt, dir: leg.dir }
      : { mode: "train", line: leg.line, trDr: leg.trDr },
  );
  const vehicles = useQuery({
    queryKey: ["vehicles", params.toString()],
    queryFn: () =>
      api<{ vehicles: VehicleChoice[] }>(`/api/vehicles?${params}`),
    refetchInterval: 30_000,
  });

  const list = (vehicles.data?.vehicles ?? [])
    .map((v) => ({ ...v, distance: here ? haversine(here, v) : null }))
    .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));

  const locate = () => {
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setHere(p);
        const nearest = [...(vehicles.data?.vehicles ?? [])].sort(
          (a, b) => haversine(p, a) - haversine(p, b),
        )[0];
        if (nearest) setSelected(nearest.id);
      },
      (err) => setGeoError(err.message),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const noun = leg.mode === "bus" ? "bus" : "train";
  const nouns = leg.mode === "bus" ? "buses" : "trains";
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (selected) onPick(selected);
      }}
    >
      <fieldset className="space-y-2">
        <legend className="font-medium">Which {noun} are you on?</legend>
        <button type="button" className="text-sm underline" onClick={locate}>
          Use my location to find it
        </button>
        {geoError && <p className="text-sm text-red-600">{geoError}</p>}
        {vehicles.isLoading && (
          <p className="text-neutral-500">Loading {nouns}…</p>
        )}
        {vehicles.error && (
          <p role="alert" className="text-red-600">
            {vehicles.error.message}
          </p>
        )}
        {vehicles.data && list.length === 0 && (
          <p className="text-neutral-500">
            No {nouns} running in that direction right now.
          </p>
        )}
        <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {list.map((v) => (
            <li key={v.id}>
              <label className="flex items-center gap-3 py-2">
                <input
                  type="radio"
                  name="vehicle"
                  value={v.id}
                  checked={selected === v.id}
                  onChange={() => setSelected(v.id)}
                />
                <span>
                  <span className="block">
                    {v.nextStop ? (
                      <>
                        {v.approaching ? "Arriving at " : "Next: "}
                        <strong>{v.nextStop}</strong>
                      </>
                    ) : (
                      "Next stop unknown"
                    )}
                  </span>
                  <span className="block text-sm text-neutral-500">
                    #{v.id} to {v.destination}
                    {v.distance !== null &&
                      ` · ${(v.distance / 1000).toFixed(1)} km away`}
                    {v.delayed && (
                      <span className="text-amber-600"> · delayed</span>
                    )}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <button type="submit" className="btn w-full" disabled={!selected}>
        Track this {noun}
      </button>
    </form>
  );
}
