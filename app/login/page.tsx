import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Unlock" };

export default function LoginPage() {
  return (
    <main className="space-y-4 pt-12">
      <h1 className="text-xl font-semibold">Transfer Compare</h1>
      <LoginForm />
    </main>
  );
}
