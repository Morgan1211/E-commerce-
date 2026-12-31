import { Check, Circle, Clock, MapPin, Package, Truck, CreditCard, Home } from "lucide-react";
import { cn, formatDate, statusLabel } from "@/lib/utils";
import type { OrderEvent, Delivery } from "@/lib/types";

const STEPS = [
  { key: "PENDING_PAYMENT", label: "Order placed", icon: Package },
  { key: "PAID", label: "Payment confirmed", icon: CreditCard },
  { key: "PROCESSING", label: "Processing", icon: Package },
  { key: "AWAITING_PICKUP", label: "Rider assigned", icon: MapPin },
  { key: "IN_TRANSIT", label: "On the way", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: Home },
];

const ORDER: Record<string, number> = {
  PENDING_PAYMENT: 0,
  PAID: 1,
  PROCESSING: 2,
  PACKED: 2,
  AWAITING_PICKUP: 3,
  DISPATCHED: 4,
  IN_TRANSIT: 4,
  DELIVERED: 5,
  CANCELLED: -1,
  REFUNDED: -1,
};

export function OrderTimeline({
  status,
  events,
  delivery,
}: {
  status: string;
  events: OrderEvent[];
  delivery: Delivery | null;
}) {
  const currentIndex = ORDER[status] ?? 0;
  const isCancelled = status === "CANCELLED" || status === "REFUNDED";

  const eventFor = (key: string) => {
    const grouped =
      key === "IN_TRANSIT" ? ["IN_TRANSIT", "DISPATCHED"] : key === "PROCESSING" ? ["PROCESSING", "PACKED"] : [key];
    return events.find((event) => grouped.includes(event.status));
  };

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-[15px] font-bold text-ink-900">Delivery progress</h2>
        <span className="rounded-full bg-ink-50 px-2.5 py-1 text-[11px] font-semibold text-ink-600">
          {isCancelled ? statusLabel(status) : statusLabel(status)}
        </span>
      </div>

      {isCancelled ? (
        <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-[12.5px] text-rose-800">
          This order was {statusLabel(status).toLowerCase()}. Contact support if you need help.
        </div>
      ) : (
        <>
          <ol className="mt-5 flex items-start justify-between gap-1">
            {STEPS.map((step, index) => {
              const done = currentIndex > index;
              const active = currentIndex === index;
              const event = eventFor(step.key);
              return (
                <li key={step.key} className="relative flex flex-1 flex-col items-center text-center">
                  {index < STEPS.length - 1 && (
                    <span
                      className={cn(
                        "absolute left-1/2 top-4 h-0.5 w-full",
                        currentIndex > index ? "bg-mint-500" : "bg-ink-100",
                      )}
                    />
                  )}
                  <span
                    className={cn(
                      "relative z-10 grid h-8 w-8 place-items-center rounded-full border-2 bg-white transition-colors",
                      done
                        ? "border-mint-500 bg-mint-500 text-white"
                        : active
                          ? "border-brand-500 text-brand-600"
                          : "border-ink-200 text-ink-300",
                    )}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : <step.icon className="h-3.5 w-3.5" />}
                  </span>
                  <span
                    className={cn(
                      "mt-1.5 px-0.5 text-[10.5px] font-semibold leading-tight",
                      active ? "text-brand-700" : done ? "text-ink-700" : "text-ink-400",
                    )}
                  >
                    {step.label}
                  </span>
                  {event && (
                    <span className="mt-0.5 text-[9.5px] text-ink-400">{formatDate(event.created_at)}</span>
                  )}
                </li>
              );
            })}
          </ol>

          {delivery && (
            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-ink-50/70 p-3.5">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-[12px] font-bold text-ink-700 shadow-sm">
                {(delivery.rider_name ?? "AK").split(" ").map((part) => part[0]).join("").slice(0, 2)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold text-ink-900">
                  {delivery.rider_name ?? "Rider being assigned"}
                </p>
                <p className="text-[11px] text-ink-500">
                  {delivery.vehicle ?? "Ako courier"} · {delivery.rider_phone ?? "—"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10.5px] uppercase tracking-wide text-ink-400">ETA</p>
                <p className="text-[12px] font-semibold text-ink-900">
                  {delivery.eta_minutes ? `${delivery.eta_minutes} mins` : "—"}
                </p>
              </div>
              {delivery.tracking_url && (
                <a
                  href={delivery.tracking_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  Live tracking
                </a>
              )}
            </div>
          )}
        </>
      )}

      {events.length > 0 && (
        <div className="mt-5 border-t border-ink-100 pt-4">
          <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-400">Activity log</p>
          <ul className="space-y-2.5">
            {events
              .slice()
              .reverse()
              .map((event) => (
                <li key={event.id} className="flex gap-2.5">
                  <span className="mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-ink-100">
                    {event.status === "DELIVERED" ? (
                      <Check className="h-2.5 w-2.5 text-mint-600" />
                    ) : (
                      <Circle className="h-1.5 w-1.5 fill-ink-400 text-ink-400" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-ink-800">{event.note ?? statusLabel(event.status)}</p>
                    <p className="flex items-center gap-1.5 text-[10.5px] text-ink-400">
                      <Clock className="h-2.5 w-2.5" /> {formatDate(event.created_at, "long")} · {event.actor}
                    </p>
                  </div>
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}
