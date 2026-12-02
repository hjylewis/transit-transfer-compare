import "server-only";
import { CtaError } from "@/lib/cta/common";
import { errorMessage } from "@/lib/plan";

export function errorResponse(err: unknown): Response {
  const status = err instanceof CtaError ? err.status : 500;
  return Response.json({ error: errorMessage(err) }, { status });
}
