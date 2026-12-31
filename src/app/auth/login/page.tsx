import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/account");

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to track orders, save favourites and check out faster.">
      <Suspense fallback={<div className="skeleton h-64 w-full" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
