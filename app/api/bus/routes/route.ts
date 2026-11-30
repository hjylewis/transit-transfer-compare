import type { NextRequest } from "next/server";
import { errorResponse } from "@/lib/api";
import { getRoutes } from "@/lib/cta/bus";
import { unauthorized } from "@/lib/session";

export async function GET(request: NextRequest) {
  const denied = await unauthorized(request);
  if (denied) return denied;
  try {
    return Response.json({ routes: await getRoutes() });
  } catch (err) {
    return errorResponse(err);
  }
}
