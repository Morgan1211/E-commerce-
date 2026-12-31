import { requireUser } from "@/lib/auth/session";
import { ProfileForm, PasswordForm } from "@/components/account/profile-forms";
import { ROLE_LABELS } from "@/lib/auth/rbac";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Profile &amp; security</h1>
        <p className="mt-1 text-[13px] text-ink-500">
          {ROLE_LABELS[user.role]} · Account created {formatDate(user.created_at)}
        </p>
      </div>

      <ProfileForm
        firstName={user.first_name}
        lastName={user.last_name}
        phone={user.phone}
        email={user.email}
      />
      <PasswordForm />
    </div>
  );
}
