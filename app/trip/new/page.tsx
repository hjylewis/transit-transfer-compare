import type { Metadata } from "next";
import Link from "next/link";
import { NewTripForm } from "./new-trip-form";

export const metadata: Metadata = { title: "New trip" };

export default function NewTripPage() {
  return (
    <main className="space-y-4 pt-6">
      <Link href="/" className="text-sm underline">
        ← Trips
      </Link>
      <h1 className="text-xl font-semibold">New trip</h1>
      <NewTripForm />
    </main>
  );
}
