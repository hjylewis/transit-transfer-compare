"use client";

import type { PlanSettings } from "@/lib/trip";
import { saveSettings } from "@/lib/trips/store";

export function SettingsForm({ settings }: { settings: PlanSettings }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer">Settings</summary>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="block">Minimum buffer (min)</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={15}
            className="field w-full"
            value={settings.minBufferMin}
            onChange={(e) =>
              saveSettings({
                ...settings,
                minBufferMin: clamp(+e.target.value, 0, 15),
              })
            }
          />
        </label>
        <label className="block">
          <span className="block">Max walk (m)</span>
          <input
            type="number"
            inputMode="numeric"
            min={50}
            max={800}
            step={50}
            className="field w-full"
            value={settings.maxWalkM}
            onChange={(e) =>
              saveSettings({
                ...settings,
                maxWalkM: clamp(+e.target.value, 50, 800),
              })
            }
          />
        </label>
      </div>
    </details>
  );
}

const clamp = (n: number, lo: number, hi: number) =>
  Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
