import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function ForbiddenPage() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="max-w-md text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-50">
          <ShieldAlert className="h-6 w-6 text-rose-500" />
        </span>
        <h1 className="mt-4 font-display text-xl font-extrabold text-ink-900">You don’t have access</h1>
        <p className="mt-2 text-[13px] text-ink-500">
          This section requires a higher role. Ask a super admin to upgrade your permissions or contact
          support if you believe this is a mistake.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/admin" className="btn btn-primary btn-md">
            Back to dashboard
          </Link>
          <Link href="/" className="btn btn-outline btn-md">
            Go to storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
