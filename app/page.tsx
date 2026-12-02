import Link from "next/link";
import { TripList } from "./trip-list";

export default function Home() {
  return (
    <main className="space-y-4 pt-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Transfer Compare</h1>
        <Link href="/trip/new" className="btn">
          New trip
        </Link>
      </header>
      <TripList />
    </main>
  );
}
