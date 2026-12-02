"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  emptyBus,
  isComplete,
  type LegDraft,
  LegFieldset,
} from "@/components/leg-fieldset";
import { saveTrip } from "@/lib/trips/store";

export function NewTripForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [mine, setMine] = useState<LegDraft>(emptyBus);
  const [a, setA] = useState<LegDraft>(emptyBus);
  const [b, setB] = useState<LegDraft>(emptyBus);
  const ready = isComplete(mine) && isComplete(a) && isComplete(b);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!(isComplete(mine) && isComplete(a) && isComplete(b))) return;
        const id = crypto.randomUUID().slice(0, 8);
        saveTrip({ id, name: name.trim(), mine, options: [a, b] });
        router.push(`/trip/${id}`);
      }}
    >
      <label className="block">
        <span className="block text-sm">Name (optional)</span>
        <input
          className="field w-full"
          value={name}
          maxLength={80}
          placeholder="e.g. Commute home"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <LegFieldset legend="I'm riding" value={mine} onChange={setMine} />
      <LegFieldset legend="Option A: transfer to" value={a} onChange={setA} />
      <LegFieldset legend="Option B: transfer to" value={b} onChange={setB} />
      <button type="submit" className="btn w-full" disabled={!ready}>
        Save trip
      </button>
    </form>
  );
}
