"use client";
// Saved trips and settings live in localStorage (per device). No database in v1.
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { DEFAULT_SETTINGS, PlanSettings, Trip } from "@/lib/trip";

const TRIPS_KEY = "ttc:trips";
const SETTINGS_KEY = "ttc:settings";
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, schema: z.ZodType<T>, fallback: T): T {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {}
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value = fallback;
  try {
    const parsed = schema.safeParse(raw ? JSON.parse(raw) : undefined);
    if (parsed.success) value = parsed.data;
  } catch {}
  cache.set(key, { raw, value });
  return value;
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

const TripList = z.array(Trip);
const EMPTY: Trip[] = [];
const getTrips = () => read(TRIPS_KEY, TripList, EMPTY);
const getSettings = () => read(SETTINGS_KEY, PlanSettings, DEFAULT_SETTINGS);

/** `null` during server render / before hydration. */
export function useTrips(): Trip[] | null {
  return useSyncExternalStore(subscribe, getTrips, () => null);
}

export function useSettings(): PlanSettings {
  return useSyncExternalStore(subscribe, getSettings, () => DEFAULT_SETTINGS);
}

export function saveTrip(trip: Trip) {
  write(TRIPS_KEY, [...getTrips().filter((t) => t.id !== trip.id), trip]);
}

export function deleteTrip(id: string) {
  write(
    TRIPS_KEY,
    getTrips().filter((t) => t.id !== id),
  );
}

export function saveSettings(settings: PlanSettings) {
  write(SETTINGS_KEY, settings);
}
