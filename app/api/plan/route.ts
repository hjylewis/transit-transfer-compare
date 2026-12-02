import type { NextRequest } from "next/server";
import { errorResponse } from "@/lib/api";
import { buildPlan } from "@/lib/plan";
import { unauthorized } from "@/lib/session";
import { PlanRequest } from "@/lib/trip";

export async function POST(request: NextRequest) {
  const denied = await unauthorized(request);
  if (denied) return denied;

  const parsed = PlanRequest.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Invalid request" }, { status: 400 });

  try {
    return Response.json(await buildPlan(parsed.data));
  } catch (err) {
    return errorResponse(err);
  }
}
