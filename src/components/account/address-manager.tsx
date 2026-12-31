"use client";

import { useActionState, useState } from "react";
import { Loader2, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { saveAddressAction, deleteAddressAction, type ActionState } from "@/app/account/actions";
import { GHANA_REGIONS } from "@/lib/utils";
import type { Address } from "@/lib/types";

const CITIES = ["Accra", "Kumasi", "Tema", "Takoradi", "Tamale", "Cape Coast", "Sunyani", "Ho", "Koforidua", "Techiman", "Wa", "Bolgatanga", "Obuasi"];

export function AddressManager({ addresses }: { addresses: Address[] }) {
  const [editing, setEditing] = useState<Address | null>(null);
  const [open, setOpen] = useState(false);

  function startNew() {
    setEditing(null);
    setOpen(true);
  }

  function startEdit(address: Address) {
    setEditing(address);
    setOpen(true);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink-900">Delivery addresses</h1>
          <p className="mt-1 text-[13px] text-ink-500">Save addresses for faster checkout.</p>
        </div>
        <button onClick={startNew} className="btn btn-primary btn-md">
          <Plus className="h-4 w-4" /> Add address
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {addresses.length === 0 && (
          <p className="rounded-xl border border-dashed border-ink-200 p-8 text-center text-[13px] text-ink-400 sm:col-span-2">
            No saved addresses yet.
          </p>
        )}
        {addresses.map((address) => (
          <article key={address.id} className="rounded-2xl border border-ink-100 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50">
                  <MapPin className="h-4 w-4 text-brand-600" />
                </span>
                <div>
                  <p className="text-[13px] font-bold text-ink-900">{address.label}</p>
                  {address.is_default === 1 && (
                    <span className="text-[10px] font-bold uppercase tracking-wide text-mint-600">Default</span>
                  )}
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => startEdit(address)}
                  className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-50 hover:text-ink-800"
                  aria-label="Edit address"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <form action={deleteAddressAction}>
                  <input type="hidden" name="id" value={address.id} />
                  <button
                    className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete address"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            </div>
            <div className="mt-2.5 text-[12.5px] leading-5 text-ink-600">
              <p className="font-semibold text-ink-800">{address.recipient_name}</p>
              <p>{address.line1}</p>
              {address.area && <p>{address.area}</p>}
              <p>
                {address.city}, {address.region}
              </p>
              <p className="text-ink-400">{address.phone}</p>
            </div>
          </article>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink-950/50 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl bg-white p-5 sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-ink-900">
                {editing ? "Edit address" : "New address"}
              </h2>
              <button
                onClick={() => setOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-ink-50"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <AddressForm address={editing} onSaved={() => setOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

function AddressForm({ address, onSaved }: { address: Address | null; onSaved: () => void }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveAddressAction, {});

  if (state.success) onSaved();

  return (
    <form action={formAction} className="space-y-3">
      {address && <input type="hidden" name="id" value={address.id} />}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="label">
            Label
          </label>
          <input id="label" name="label" defaultValue={address?.label ?? "Home"} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="recipient_name">
            Recipient
          </label>
          <input id="recipient_name" name="recipient_name" defaultValue={address?.recipient_name ?? ""} className="input" required />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="phone">
          Phone
        </label>
        <input id="phone" name="phone" defaultValue={address?.phone ?? ""} className="input" placeholder="+233 24 000 0000" required />
      </div>

      <div>
        <label className="label" htmlFor="line1">
          Street address
        </label>
        <input id="line1" name="line1" defaultValue={address?.line1 ?? ""} className="input" required />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="area">
            Area
          </label>
          <input id="area" name="area" defaultValue={address?.area ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="landmark">
            Landmark
          </label>
          <input id="landmark" name="landmark" defaultValue={address?.landmark ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="city">
            City
          </label>
          <select id="city" name="city" defaultValue={address?.city ?? "Kumasi"} className="input">
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="region">
            Region
          </label>
          <select id="region" name="region" defaultValue={address?.region ?? "Ashanti"} className="input">
            {GHANA_REGIONS.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2 text-[12.5px] text-ink-600">
        <input type="checkbox" name="is_default" defaultChecked={address?.is_default === 1} className="h-3.5 w-3.5 rounded border-ink-300 text-brand-500" />
        Set as default address
      </label>

      {state.error && <p className="text-[12px] font-medium text-rose-600">{state.error}</p>}

      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={pending} className="btn btn-primary btn-md flex-1">
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} Save address
        </button>
      </div>
    </form>
  );
}
