"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";

const TOPICS = ["Order issue", "Delivery", "Payment", "Returns", "Partnership", "Other"];

export function ContactForm() {
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          phone: form.get("phone"),
          topic: form.get("topic"),
          message: form.get("message"),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not send your message");
      setDone(data.message ?? "Message sent");
      event.currentTarget.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your message");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-mint-100 bg-mint-50/60 p-6 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-mint-600" />
        <p className="mt-2 font-display text-[15px] font-bold text-ink-900">Message received</p>
        <p className="mx-auto mt-1 max-w-xs text-[12.5px] text-ink-500">{done}</p>
        <button onClick={() => setDone(null)} className="btn btn-outline btn-sm mt-4">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="c-name">Your name</label>
          <input id="c-name" name="name" className="input" required placeholder="Akosua Mensah" />
        </div>
        <div>
          <label className="label" htmlFor="c-email">Email</label>
          <input id="c-email" name="email" type="email" className="input" required placeholder="you@example.com" />
        </div>
        <div>
          <label className="label" htmlFor="c-phone">Phone (optional)</label>
          <input id="c-phone" name="phone" className="input" placeholder="024 000 0000" />
        </div>
        <div>
          <label className="label" htmlFor="c-topic">Topic</label>
          <select id="c-topic" name="topic" className="input" defaultValue="Order issue">
            {TOPICS.map((topic) => (
              <option key={topic} value={topic}>{topic}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="c-message">How can we help?</label>
        <textarea id="c-message" name="message" rows={5} required minLength={10} className="input resize-none" placeholder="Include your order reference if you have one…" />
      </div>
      {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-[11.5px] text-rose-700">{error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary btn-md w-full sm:w-auto">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send message
      </button>
      <p className="text-[10.5px] text-ink-400">
        We reply within one business day. For urgent delivery issues call us directly.
      </p>
    </form>
  );
}
