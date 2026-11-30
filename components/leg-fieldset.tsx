"use client";

import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { api } from "@/lib/fetcher";
import {
  TRAIN_LINE_CODES,
  TRAIN_LINES,
  type TrainLine,
} from "@/lib/train-lines";
import type { Leg } from "@/lib/trip";

export type LegDraft =
  | { mode: "bus"; rt: string; dir: string; rtName?: string }
  | { mode: "train"; line: TrainLine; trDr: "1" | "5" };

export const emptyBus: LegDraft = { mode: "bus", rt: "", dir: "" };
const emptyTrain: LegDraft = { mode: "train", line: "Red", trDr: "1" };

export function isComplete(d: LegDraft): d is Leg {
  return d.mode === "train" || (d.rt !== "" && d.dir !== "");
}

export function LegFieldset({
  legend,
  value,
  onChange,
}: {
  legend: string;
  value: LegDraft;
  onChange: (v: LegDraft) => void;
}) {
  const group = useId();
  return (
    <fieldset className="space-y-2 rounded border border-neutral-300 p-3 dark:border-neutral-700">
      <legend className="px-1 font-medium">{legend}</legend>
      <div className="flex gap-4">
        {(["bus", "train"] as const).map((mode) => (
          <label key={mode} className="flex items-center gap-1">
            <input
              type="radio"
              name={group}
              value={mode}
              checked={value.mode === mode}
              onChange={() => onChange(mode === "bus" ? emptyBus : emptyTrain)}
            />
            {mode === "bus" ? "Bus" : "Train"}
          </label>
        ))}
      </div>
      {value.mode === "bus" ? (
        <BusFields value={value} onChange={onChange} />
      ) : (
        <TrainFields value={value} onChange={onChange} />
      )}
    </fieldset>
  );
}

function BusFields({
  value,
  onChange,
}: {
  value: Extract<LegDraft, { mode: "bus" }>;
  onChange: (v: LegDraft) => void;
}) {
  const routes = useQuery({
    queryKey: ["bus-routes"],
    queryFn: () =>
      api<{ routes: { rt: string; name: string }[] }>("/api/bus/routes"),
    staleTime: Number.POSITIVE_INFINITY,
  });
  const dirs = useQuery({
    queryKey: ["bus-dirs", value.rt],
    queryFn: () =>
      api<{ directions: string[] }>(
        `/api/bus/directions?rt=${encodeURIComponent(value.rt)}`,
      ),
    enabled: value.rt !== "",
    staleTime: Number.POSITIVE_INFINITY,
  });

  return (
    <>
      <label className="block">
        <span className="block text-sm">Route</span>
        <select
          className="field w-full"
          value={value.rt}
          onChange={(e) => {
            const rt = e.target.value;
            const name = routes.data?.routes.find((r) => r.rt === rt)?.name;
            onChange({ mode: "bus", rt, dir: "", rtName: name });
          }}
        >
          <option value="">
            {routes.isLoading ? "Loading…" : "Choose a route"}
          </option>
          {routes.data?.routes.map((r) => (
            <option key={r.rt} value={r.rt}>
              {r.rt} {r.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="block text-sm">Direction</span>
        <select
          className="field w-full"
          value={value.dir}
          disabled={!value.rt}
          onChange={(e) => onChange({ ...value, dir: e.target.value })}
        >
          <option value="">
            {dirs.isLoading ? "Loading…" : "Choose a direction"}
          </option>
          {dirs.data?.directions.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </label>
      {(routes.error || dirs.error) && (
        <p role="alert" className="text-sm text-red-600">
          {(routes.error ?? dirs.error)?.message}
        </p>
      )}
    </>
  );
}

function TrainFields({
  value,
  onChange,
}: {
  value: Extract<LegDraft, { mode: "train" }>;
  onChange: (v: LegDraft) => void;
}) {
  const dirs = TRAIN_LINES[value.line].dirs;
  return (
    <>
      <label className="block">
        <span className="block text-sm">Line</span>
        <select
          className="field w-full"
          value={value.line}
          onChange={(e) =>
            onChange({ ...value, line: e.target.value as TrainLine })
          }
        >
          {TRAIN_LINE_CODES.map((code) => (
            <option key={code} value={code}>
              {TRAIN_LINES[code].name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="block text-sm">Toward</span>
        <select
          className="field w-full"
          value={value.trDr}
          onChange={(e) =>
            onChange({ ...value, trDr: e.target.value as "1" | "5" })
          }
        >
          <option value="1">{dirs["1"]}</option>
          <option value="5">{dirs["5"]}</option>
        </select>
      </label>
    </>
  );
}
