"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCcw } from "lucide-react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  return (
    <div className="container-page py-16">
      <div className="mx-auto max-w-md text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-50">
          <AlertTriangle className="h-6 w-6 text-rose-500" />
        </span>
        <h1 className="mt-4 font-display text-xl font-extrabold text-ink-900">Something went wrong</h1>
        <p className="mt-2 text-[13px] leading-6 text-ink-500">
          We hit an unexpected error while loading this page. Your cart and orders are safe — try again, and if it
          keeps happening our team is one message away.
        </p>
        {error.digest && <p className="mt-2 font-mono text-[10.5px] text-ink-300">ref: {error.digest}</p>}
        <div className="mt-5 flex justify-center gap-2">
          <button onClick={reset} className="btn btn-primary btn-md">
            <RefreshCcw className="h-4 w-4" /> Try again
          </button>
          <Link href="/" className="btn btn-outline btn-md">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
