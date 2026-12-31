import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/password-forms";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Choose a new password" subtitle="Pick something strong you haven't used elsewhere.">
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-ink-100" />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
