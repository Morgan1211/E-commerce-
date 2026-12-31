"use client";

import { useState, useTransition } from "react";
import { Loader2, Package, Send, Truck, XCircle, RotateCcw } from "lucide-react";
import {
  cancelOrderAction,
  dispatchOrderAction,
  refundOrderAction,
  updateOrderStatusAction,
} from "@/app/admin/actions";
import { cn, statusLabel } from "@/lib/utils";

const STATUSES = [
  "PENDING_PAYMENT",
  "PAID",
  "PROCESSING",
  "PACKED",
  "AWAITING_PICKUP",
  "DISPATCHED",
  "IN_TRANSIT",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
];

export function OrderControls({
  orderId,
  status,
  paymentStatus,
  hasDelivery,
  paymentChannel,
}: {
  orderId: number;
  status: string;
  paymentStatus: string;
  hasDelivery: boolean;
  paymentChannel: string;
}) {
  const [nextStatus, setNextStatus] = useState(status);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();
  const [dispatching, setDispatching] = useState(false);

  function saveStatus() {
    const data = new FormData();
    data.set("orderId", String(orderId));
    data.set("status", nextStatus);
    data.set("note", note);
    startTransition(() => {
      void updateOrderStatusAction(data);
    });
    setNote("");
  }

  function dispatch() {
    setDispatching(true);
    const data = new FormData();
    data.set("orderId", String(orderId));
    startTransition(() => {
      void dispatchOrderAction(data).finally(() => setDispatching(false));
    });
  }

  function cancel() {
    const data = new FormData();
    data.set("orderId", String(orderId));
    data.set("reason", reason || "Cancelled by admin");
    startTransition(() => {
      void cancelOrderAction(data);
    });
  }

  function refund() {
    const data = new FormData();
    data.set("orderId", String(orderId));
    data.set("reason", reason || "Refund approved by admin");
    startTransition(() => {
      void refundOrderAction(data);
    });
  }

  const canDispatch =
    !hasDelivery && (paymentStatus === "PAID" || paymentChannel === "cash-on-delivery") && status !== "DELIVERED";

  return (
    <div className="space-y-4">
      <div>
        <label className="label" htmlFor="status">
          Update order status
        </label>
        <div className="flex gap-2">
          <select id="status" value={nextStatus} onChange={(event) => setNextStatus(event.target.value)} className="input flex-1">
            {STATUSES.map((option) => (
              <option key={option} value={option}>
                {statusLabel(option)}
              </option>
            ))}
          </select>
          <button onClick={saveStatus} disabled={pending} className="btn btn-dark btn-md">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />} Save
          </button>
        </div>
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Internal note (optional, shown in timeline)"
          className="input mt-2"
        />
      </div>

      <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-3">
        <p className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wide text-ink-500">
          <Truck className="h-3.5 w-3.5" /> Ako delivery
        </p>
        <p className="mt-1 text-[11px] leading-4 text-ink-500">
          Dispatch this order to a vetted Ako rider. The customer gets a tracking link and rider details.
        </p>
        <button
          onClick={dispatch}
          disabled={!canDispatch || pending || dispatching}
          className={cn("btn btn-primary btn-sm mt-2.5 w-full", !canDispatch && "opacity-50")}
        >
          {dispatching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          {hasDelivery ? "Already dispatched" : "Dispatch with Ako"}
        </button>
        {!canDispatch && !hasDelivery && (
          <p className="mt-1.5 text-[10.5px] text-ink-400">
            Only paid orders (or cash on delivery) can be dispatched.
          </p>
        )}
      </div>

      <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-3">
        <p className="text-[11.5px] font-bold uppercase tracking-wide text-rose-600">Destructive actions</p>
        <input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Reason (recorded in the audit log)"
          className="input mt-2 h-9 text-[12px]"
        />
        <div className="mt-2 flex gap-2">
          <button onClick={cancel} disabled={pending} className="btn btn-outline btn-sm flex-1">
            <XCircle className="h-3.5 w-3.5" /> Cancel order
          </button>
          <button onClick={refund} disabled={pending} className="btn btn-outline btn-sm flex-1 text-rose-600">
            <RotateCcw className="h-3.5 w-3.5" /> Refund
          </button>
        </div>
      </div>
    </div>
  );
}
