"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  XCircle,
  FlaskConical,
} from "lucide-react";
import { toast } from "sonner";
import { cn, formatMoney, paymentChannelMeta } from "@/lib/utils";
import type { Payment } from "@/lib/types";

export function PaymentPanel({
  reference,
  amount,
  channel,
  payment,
  mode,
  orderStatus,
}: {
  reference: string;
  amount: number;
  channel: string;
  payment: Payment | null;
  mode: "live" | "sandbox-simulation";
  orderStatus: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"success" | "fail" | "check" | null>(null);
  const [checking, setChecking] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  const meta = paymentChannelMeta(channel);
  const isCod = channel === "cash-on-delivery";
  const paid = orderStatus === "PAID" || payment?.status === "SUCCESS";
  const failed = payment?.status === "FAILED";

  useEffect(() => {
    if (paid || isCod) return;
    const timer = setInterval(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, [paid, isCod]);

  // Poll the provider for live payments until the order is paid.
  useEffect(() => {
    if (mode !== "live" || paid || isCod) return;
    const timer = setInterval(async () => {
      try {
        const response = await fetch("/api/payments/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reference }),
        });
        const data = await response.json();
        if (data.status === "PAID") router.refresh();
      } catch {
        /* silent */
      }
    }, 8000);
    return () => clearInterval(timer);
  }, [mode, paid, isCod, reference, router]);

  async function simulate(action: "success" | "fail") {
    setBusy(action);
    try {
      const response = await fetch("/api/payments/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, action }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Simulation failed");
      if (action === "success") {
        toast.success("Payment approved", { description: "Your order is confirmed." });
        router.push(`/orders/${reference}?paid=1`);
      } else {
        toast.error("Payment declined", { description: "You can retry the payment." });
        router.refresh();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Simulation failed");
    } finally {
      setBusy(null);
    }
  }

  async function checkStatus() {
    setChecking(true);
    try {
      const response = await fetch("/api/payments/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const data = await response.json();
      if (data.status === "PAID") {
        toast.success("Payment confirmed!");
        router.push(`/orders/${reference}?paid=1`);
      } else {
        toast.message("Still pending", { description: data.message ?? "We have not received confirmation yet." });
        router.refresh();
      }
    } catch {
      toast.error("Could not check payment status");
    } finally {
      setChecking(false);
    }
  }

  if (paid) {
    return (
      <div className="rounded-2xl border border-mint-200 bg-mint-50 p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-mint-600" />
        <h2 className="mt-3 font-display text-lg font-bold text-mint-900">Payment received</h2>
        <p className="mt-1 text-[12.5px] text-mint-800">
          {formatMoney(amount)} paid via {meta.label}. Your order is confirmed.
        </p>
        <Link href={`/orders/${reference}`} className="btn btn-primary btn-md mt-4">
          View order <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  if (isCod) {
    return (
      <div className="rounded-2xl border border-ink-100 bg-white p-6 text-center shadow-card">
        <CheckCircle2 className="mx-auto h-10 w-10 text-mint-500" />
        <h2 className="mt-3 font-display text-lg font-bold text-ink-900">Order confirmed</h2>
        <p className="mt-1 text-[12.5px] text-ink-500">
          Pay {formatMoney(amount)} in cash when the Ako rider arrives.
        </p>
        <Link href={`/orders/${reference}`} className="btn btn-dark btn-md mt-4">
          Track my order <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {mode === "sandbox-simulation" && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[12px] font-bold text-amber-900">
            <FlaskConical className="h-3.5 w-3.5" /> Sandbox simulator
          </p>
          <p className="mt-1 text-[11.5px] leading-5 text-amber-800">
            {payment?.message?.includes("Falling back")
              ? payment.message
              : "Hubtel credentials are not configured yet, so this checkout is simulated. Approve or decline below to exercise the full order → payment → dispatch pipeline. Add your keys in Admin → Integrations to go live."}
          </p>
        </div>
      )}

      <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="grid h-10 w-10 place-items-center rounded-xl text-white"
              style={{ backgroundColor: meta.color }}
            >
              {channel === "card" ? <CreditCard className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
            </span>
            <div>
              <p className="text-[13px] font-bold text-ink-900">{meta.label}</p>
              <p className="text-[11px] text-ink-400">Payment by Hubtel</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10.5px] uppercase tracking-wide text-ink-400">Amount</p>
            <p className="font-display text-lg font-extrabold text-ink-900">{formatMoney(amount)}</p>
          </div>
        </div>

        {failed && (
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2.5">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            <div>
              <p className="text-[12px] font-semibold text-rose-800">Previous attempt failed</p>
              <p className="text-[11px] text-rose-700">{payment?.message ?? "The payment was not completed."}</p>
            </div>
          </div>
        )}

        {mode === "live" && payment?.checkout_url && !failed && (
          <a
            href={payment.checkout_url}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary btn-lg mt-5 w-full"
          >
            Continue to Hubtel <ExternalLink className="h-4 w-4" />
          </a>
        )}

        {mode === "sandbox-simulation" && !failed && (
          <div className="mt-5 space-y-2">
            <button onClick={() => simulate("success")} disabled={busy !== null} className="btn btn-primary btn-lg w-full">
              {busy === "success" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Approve {formatMoney(amount)} payment
            </button>
            <button onClick={() => simulate("fail")} disabled={busy !== null} className="btn btn-outline btn-md w-full">
              {busy === "fail" ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
              Simulate a declined payment
            </button>
          </div>
        )}

        {failed && (
          <div className="mt-5 space-y-2">
            {mode === "sandbox-simulation" ? (
              <button onClick={() => simulate("success")} disabled={busy !== null} className="btn btn-primary btn-lg w-full">
                {busy === "success" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Retry payment
              </button>
            ) : (
              <Link href={`/checkout`} className="btn btn-primary btn-lg w-full">
                <RefreshCw className="h-4 w-4" /> Retry checkout
              </Link>
            )}
            {mode === "live" && !payment?.checkout_url && (
              <p className="text-center text-[11px] text-ink-400">
                No hosted checkout link was returned by Hubtel. If this keeps happening, check the credentials in
                Admin → Integrations.
              </p>
            )}
          </div>
        )}

        <button
          onClick={checkStatus}
          disabled={checking}
          className="btn btn-ghost btn-sm mt-2 w-full"
        >
          {checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          I’ve completed the payment — check status
        </button>

        {!paid && secondsLeft > 0 && (
          <p className="mt-3 text-center text-[11px] text-ink-400">
            Session expires in {Math.floor(secondsLeft / 60)}:
            {String(secondsLeft % 60).padStart(2, "0")} · reference {reference}
          </p>
        )}
      </div>

      <div className={cn("flex items-center gap-2 rounded-xl px-3.5 py-3", "bg-mint-50")}>
        <ShieldCheck className="h-4 w-4 shrink-0 text-mint-600" />
        <p className="text-[11.5px] leading-5 text-mint-800">
          Secured by Hubtel. Morgan Deals never sees or stores your MoMo PIN or card details.
        </p>
      </div>
    </div>
  );
}
