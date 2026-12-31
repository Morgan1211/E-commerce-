"use client";

import { useActionState } from "react";
import { Loader2, Lock, ShieldCheck, User } from "lucide-react";
import { changePasswordAction, updateProfileAction, type ActionState } from "@/app/account/actions";

function Alert({ state }: { state: ActionState }) {
  if (state.error) {
    return <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12px] font-medium text-rose-700">{state.error}</p>;
  }
  if (state.success) {
    return <p className="rounded-lg bg-mint-50 px-3 py-2 text-[12px] font-medium text-mint-700">{state.success}</p>;
  }
  return null;
}

export function ProfileForm({
  firstName,
  lastName,
  phone,
  email,
}: {
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(updateProfileAction, {});

  return (
    <form action={formAction} className="rounded-2xl border border-ink-100 bg-white p-5">
      <h2 className="flex items-center gap-2 font-display text-[15px] font-bold text-ink-900">
        <User className="h-4 w-4 text-ink-400" /> Personal details
      </h2>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="firstName">
            First name
          </label>
          <input id="firstName" name="firstName" defaultValue={firstName} className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="lastName">
            Last name
          </label>
          <input id="lastName" name="lastName" defaultValue={lastName} className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" defaultValue={email} className="input bg-ink-50" disabled />
          <p className="mt-1 text-[10.5px] text-ink-400">Contact support to change your email.</p>
        </div>
        <div>
          <label className="label" htmlFor="phone">
            Phone
          </label>
          <input id="phone" name="phone" defaultValue={phone ?? ""} className="input" placeholder="+233 24 000 0000" />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary btn-md">
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
        </button>
        <Alert state={state} />
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(changePasswordAction, {});

  return (
    <form action={formAction} className="rounded-2xl border border-ink-100 bg-white p-5">
      <h2 className="flex items-center gap-2 font-display text-[15px] font-bold text-ink-900">
        <Lock className="h-4 w-4 text-ink-400" /> Change password
      </h2>
      <p className="mt-1 text-[12px] text-ink-400">Use at least 8 characters with letters and numbers.</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="currentPassword">
            Current password
          </label>
          <input id="currentPassword" name="currentPassword" type="password" className="input" required autoComplete="current-password" />
        </div>
        <div>
          <label className="label" htmlFor="newPassword">
            New password
          </label>
          <input id="newPassword" name="newPassword" type="password" className="input" required autoComplete="new-password" />
        </div>
        <div>
          <label className="label" htmlFor="confirmPassword">
            Confirm password
          </label>
          <input id="confirmPassword" name="confirmPassword" type="password" className="input" required autoComplete="new-password" />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-dark btn-md">
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} Update password
        </button>
        <Alert state={state} />
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl bg-ink-50 px-3 py-2.5">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-600" />
        <p className="text-[11.5px] leading-5 text-ink-600">
          Your password is hashed with bcrypt and never stored in plain text.
        </p>
      </div>
    </form>
  );
}
