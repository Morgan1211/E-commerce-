"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail, Phone, User, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function PasswordInput({
  value,
  onChange,
  id,
  placeholder = "••••••••",
  autoComplete = "current-password",
}: {
  value: string;
  onChange: (value: string) => void;
  id: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      <input
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="input pl-10 pr-11"
        required
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not sign in");
      toast.success(`Welcome back, ${data.user.firstName}!`);
      router.push(next || data.redirect || "/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
      setLoading(false);
    }
  }

  function fillDemo(kind: "admin" | "customer") {
    setEmail(kind === "admin" ? "admin@morgandeals.com" : "customer@morgandeals.com");
    setPassword(kind === "admin" ? "Admin@1234" : "Customer@1234");
    setError("");
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-[12.5px] text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <div>
        <label htmlFor="email" className="label">
          Email address
        </label>
        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="input pl-10"
            placeholder="you@email.com"
            autoComplete="email"
            required
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="label">
            Password
          </label>
          <Link href="/auth/forgot-password" className="mb-1.5 text-[12px] font-medium text-brand-600 hover:underline">
            Forgot password?
          </Link>
        </div>
        <PasswordInput id="password" value={password} onChange={setPassword} />
      </div>

      <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full">
        {loading && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
      </button>

      <p className="text-center text-[13px] text-ink-500">
        New to Morgan Deals?{" "}
        <Link href="/auth/register" className="font-semibold text-brand-600 hover:underline">
          Create an account
        </Link>
      </p>

      <div className="rounded-xl border border-dashed border-ink-200 bg-ink-50/60 p-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">Demo accounts</p>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={() => fillDemo("admin")} className="chip flex-1 justify-center text-[11px]">
            Super admin
          </button>
          <button type="button" onClick={() => fillDemo("customer")} className="chip flex-1 justify-center text-[11px]">
            Customer
          </button>
        </div>
        <p className="mt-2 text-[10.5px] leading-4 text-ink-400">
          Admin: admin@morgandeals.com / Admin@1234 · Customer: customer@morgandeals.com / Customer@1234
        </p>
      </div>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const strength = (() => {
    let score = 0;
    if (form.password.length >= 8) score += 1;
    if (/[A-Z]/.test(form.password)) score += 1;
    if (/[0-9]/.test(form.password)) score += 1;
    if (/[^A-Za-z0-9]/.test(form.password)) score += 1;
    return score;
  })();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.issues?.[0]?.message ?? data.error ?? "Could not create account");
      }
      toast.success("Account created — welcome to Morgan Deals!");
      router.push("/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3.5">
      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-[12.5px] text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="firstName" className="label">
            First name
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              id="firstName"
              value={form.firstName}
              onChange={(event) => setForm({ ...form, firstName: event.target.value })}
              className="input pl-10"
              placeholder="Kwabena"
              autoComplete="given-name"
              required
            />
          </div>
        </div>
        <div>
          <label htmlFor="lastName" className="label">
            Last name
          </label>
          <input
            id="lastName"
            value={form.lastName}
            onChange={(event) => setForm({ ...form, lastName: event.target.value })}
            className="input"
            placeholder="Asare"
            autoComplete="family-name"
            required
          />
        </div>
      </div>

      <div>
        <label htmlFor="regEmail" className="label">
          Email address
        </label>
        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            id="regEmail"
            type="email"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            className="input pl-10"
            placeholder="you@email.com"
            autoComplete="email"
            required
          />
        </div>
      </div>

      <div>
        <label htmlFor="phone" className="label">
          Phone number <span className="font-normal text-ink-400">(optional)</span>
        </label>
        <div className="relative">
          <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            id="phone"
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            className="input pl-10"
            placeholder="+233 24 000 0000"
            autoComplete="tel"
          />
        </div>
      </div>

      <div>
        <label htmlFor="regPassword" className="label">
          Password
        </label>
        <PasswordInput
          id="regPassword"
          value={form.password}
          onChange={(value) => setForm({ ...form, password: value })}
          autoComplete="new-password"
        />
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4].map((level) => (
            <span
              key={level}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors",
                strength >= level
                  ? strength <= 2
                    ? "bg-amber-400"
                    : "bg-mint-500"
                  : "bg-ink-100",
              )}
            />
          ))}
        </div>
        <p className="mt-1 text-[11px] text-ink-400">
          8+ characters with uppercase, lowercase and a number.
        </p>
      </div>

      <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full">
        {loading && <Loader2 className="h-4 w-4 animate-spin" />} Create account
      </button>

      <p className="text-center text-[13px] text-ink-500">
        Already have an account?{" "}
        <Link href="/auth/login" className="font-semibold text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>
      <p className="text-center text-[11px] leading-4 text-ink-400">
        By creating an account you agree to our{" "}
        <Link href="/legal/terms" className="underline">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/legal/privacy" className="underline">
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  );
}
