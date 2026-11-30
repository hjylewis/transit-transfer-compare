import { z } from "zod";
import { TRAIN_LINE_CODES, TRAIN_LINES } from "./train-lines";

export const BusLeg = z.object({
  mode: z.literal("bus"),
  rt: z.string().min(1).max(8),
  dir: z.string().min(1).max(40),
  rtName: z.string().max(80).optional(),
});

export const TrainLeg = z.object({
  mode: z.literal("train"),
  line: z.enum(TRAIN_LINE_CODES),
  trDr: z.enum(["1", "5"]),
});

export const Leg = z.discriminatedUnion("mode", [BusLeg, TrainLeg]);
export type Leg = z.infer<typeof Leg>;

export const Trip = z.object({
  id: z.string().min(1).max(40),
  name: z.string().max(80),
  mine: Leg,
  options: z.tuple([Leg, Leg]),
});
export type Trip = z.infer<typeof Trip>;

export const PlanSettings = z.object({
  minBufferMin: z.number().min(0).max(15),
  maxWalkM: z.number().min(50).max(800),
});
export type PlanSettings = z.infer<typeof PlanSettings>;
export const DEFAULT_SETTINGS: PlanSettings = {
  minBufferMin: 2,
  maxWalkM: 300,
};

export const PlanRequest = z.object({
  mine: Leg,
  options: z.tuple([Leg, Leg]),
  vehicleId: z.string().min(1).max(20),
  settings: PlanSettings,
});
export type PlanRequest = z.infer<typeof PlanRequest>;

export function legLabel(leg: Leg): string {
  if (leg.mode === "bus") {
    return `#${leg.rt}${leg.rtName ? ` ${leg.rtName}` : ""} ${leg.dir}`;
  }
  const line = TRAIN_LINES[leg.line];
  return `${line.name} toward ${line.dirs[leg.trDr]}`;
}
