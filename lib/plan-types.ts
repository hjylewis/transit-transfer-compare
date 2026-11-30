// JSON shapes returned by /api/plan, shared by server and client.
import type { Connection } from "@/lib/transfer/compute";

export type OptionPlan =
  | {
      ok: true;
      label: string;
      best: Connection | null;
      alternatives: Connection[];
      noTransferPoints: boolean;
    }
  | { ok: false; label: string; error: string };

export type PlanResponse = {
  generatedAt: number;
  mine: {
    label: string;
    vehicleId: string;
    nextStop: string | null;
    destination: string | null;
  };
  options: [OptionPlan, OptionPlan];
};

export type VehicleChoice = {
  id: string;
  lat: number;
  lon: number;
  destination: string;
  /** The stop it will reach next, if known. */
  nextStop: string | null;
  /** True when it is pulling into nextStop right now. */
  approaching: boolean;
  delayed: boolean;
};
