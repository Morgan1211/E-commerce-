"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";

export function TrackForm() {
  const router = useRouter();
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const value = reference.trim().toUpperCase();
    if (!value) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(value)}/exists`);
      const data = await response.json();
      if (data.exists) router.push(`/orders/${encodeURIComponent(value)}`);
      else {
        router.push(`/orders/${encodeURIComponent(value)}?missing=1`);
      }
    } catch {
      router.push(`/orders/${encodeURIComponent(value)}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="reference" className="label">
        Order reference
      </label>
      <input
        id="reference"
        value={reference}
        onChange={(event) => setReference(event.target.value)}
        placeholder="MD-260101-1234"
        className="input font-mono uppercase"
        autoComplete="off"
      />
      <p className="mt-1.5 text-[11.5px] text-ink-400">
        Find this in your confirmation email or SMS — it starts with MD-.
      </p>
      <button type="submit" disabled={loading} className="btn btn-primary btn-lg mt-4 w-full">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} Track order
      </button>
    </form>
  );
}
