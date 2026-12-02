import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TripLive } from "./trip-live";

export const metadata: Metadata = { title: "Trip" };

export default function TripPage() {
  return (
    <main className="space-y-4 pt-6">
      <Link href="/" className="text-sm underline">
        ← Trips
      </Link>
      <Suspense fallback={<p className="text-neutral-500">Loading…</p>}>
        <TripLive />
      </Suspense>
    </main>
  );
}
