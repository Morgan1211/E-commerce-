"use client";

import { useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    setStatus("loading");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) throw new Error("failed");
      setStatus("done");
      toast.success("You're on the list! Watch your inbox for deals.");
      setEmail("");
    } catch {
      setStatus("idle");
      toast.error("Something went wrong. Please try again.");
    }
  }

  if (status === "done") {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-mint-500/10 px-4 py-3 text-[13px] font-medium text-mint-300 ring-1 ring-inset ring-mint-500/20">
        <Check className="h-4 w-4" /> Subscribed — welcome to Morgan Deals.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <input
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="you@email.com"
        aria-label="Email address"
        className="h-11 w-full rounded-xl border border-white/10 bg-white/5 px-3.5 text-[13px] text-white placeholder:text-white/30 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20"
      />
      <button
        type="submit"
        disabled={status === "loading"}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500 text-white transition-colors hover:bg-brand-600 disabled:opacity-60"
        aria-label="Subscribe"
      >
        {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
      </button>
    </form>
  );
}
