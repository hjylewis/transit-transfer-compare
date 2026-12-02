import type { NextRequest } from "next/server";
import { errorResponse } from "@/lib/api";
import { getDirections } from "@/lib/cta/bus";
import { unauthorized } from "@/lib/session";

export async function GET(request: NextRequest) {
  const denied = await unauthorized(request);
  if (denied) return denied;
  const rt = request.nextUrl.searchParams.get("rt");
  if (!rt || !/^[A-Za-z0-9]{1,8}$/.test(rt)) {
    return Response.json({ error: "Invalid route" }, { status: 400 });
  }
  try {
    return Response.json({ directions: await getDirections(rt) });
  } catch (err) {
    return errorResponse(err);
  }
}
