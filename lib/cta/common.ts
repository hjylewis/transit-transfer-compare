import "server-only";
import { z } from "zod";

export class CtaError extends Error {
  constructor(
    message: string,
    readonly status = 502,
  ) {
    super(message);
  }
}

export function requireEnv(name: "CTA_BUS_KEY" | "CTA_TRAIN_KEY"): string {
  const v = process.env[name];
  if (!v) throw new CtaError(`${name} is not set`, 500);
  return v;
}

/** CTA JSON is converted from XML: a single item may come back as an object instead of an array. */
export const arrayish = <T extends z.ZodType>(item: T) =>
  z
    .union([z.array(item), item])
    .nullish()
    .transform((v): z.infer<T>[] =>
      v == null ? [] : Array.isArray(v) ? v : [v],
    );

export async function getJson(url: URL): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new CtaError(`CTA responded ${res.status}`);
  return res.json();
}

/** CTA booleans arrive as true/false, "true"/"false" or "1"/"0". */
export const boolish = z
  .union([z.boolean(), z.string(), z.number()])
  .nullish()
  .transform((v) => v === true || v === "true" || v === "1" || v === 1);

/**
 * Errors thrown inside a `"use cache"` scope lose their class and message, so cached
 * functions return a Result instead and the caller unwraps it outside the cache.
 */
export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; status: number };

export async function attempt<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    if (err instanceof CtaError) {
      return { ok: false, message: err.message, status: err.status };
    }
    if (err instanceof Error && err.name === "TimeoutError") {
      return { ok: false, message: "CTA request timed out", status: 504 };
    }
    throw err;
  }
}

export function unwrap<T>(r: Result<T>): T {
  if (!r.ok) throw new CtaError(r.message, r.status);
  return r.data;
}
