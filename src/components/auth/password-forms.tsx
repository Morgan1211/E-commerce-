"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail } from "lucide-react";

function Alert({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  const styles =
    tone === "error"
      ? "bg-rose-50 text-rose-700 ring-rose-100"
      : "bg-mint-50 text-mint-700 ring-mint-100";
  return (
    <p className={`flex items-start gap-1.5 rounded-lg px-3 py-2 text-[11.5px] ring-1 ring-inset ${styles}`}>
      {tone === "error" ? (
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      )}
      <span>{children}</span>
    </p>
  );
}

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not send the reset link");
      setMessage(data.message);
      setDevLink(data.resetUrl ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the reset link");
    } finally {
      setPending(false);
    }
  }

  if (message) {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-mint-100 bg-mint-50/70 p-5 text-center">
          <Mail className="mx-auto h-7 w-7 text-mint-600" />
          <p className="mt-2 text-[13px] font-semibold text-ink-900">{message}</p>
          <p className="mt-1 text-[11.5px] text-ink-500">Check your inbox and spam folder — the link expires in 1 hour.</p>
        </div>
        {devLink && (
          <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/60 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wide text-amber-700">Demo mode — no email provider configured</p>
            <Link href={devLink.replace(/^https?:\/\/[^/]+/, "")} className="mt-1 block break-all text-[11px] font-semibold text-brand-700 underline">
              Open your reset link
            </Link>
          </div>
        )}
        <Link href="/auth/login" className="btn btn-outline btn-md w-full justify-center">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" required className="input" placeholder="you@email.com" autoComplete="email" />
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full justify-center">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Send reset link
      </button>
      <p className="text-center text-[12.5px] text-ink-500">
        Remembered it?{" "}
        <Link href="/auth/login" className="font-semibold text-brand-600 hover:underline">
          Sign in instead
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token") ?? "";
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token) {
    return (
      <div className="space-y-3">
        <Alert tone="error">This link is missing its reset token.</Alert>
        <Link href="/auth/forgot-password" className="btn btn-primary btn-md w-full justify-center">
          Request a new link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-3">
        <Alert tone="success">Password updated. Sign in with your new password.</Alert>
        <Link href="/auth/login" className="btn btn-primary btn-md w-full justify-center">
          Go to sign in <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not reset your password");
      setDone(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset your password");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="password">New password</label>
        <input id="password" name="password" type="password" required minLength={8} className="input" autoComplete="new-password" placeholder="At least 8 characters" />
      </div>
      <div>
        <label className="label" htmlFor="confirm">Confirm password</label>
        <input id="confirm" name="confirm" type="password" required minLength={8} className="input" autoComplete="new-password" />
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full justify-center">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} Set new password
      </button>
    </form>
  );
}
