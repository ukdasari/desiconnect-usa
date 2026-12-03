"use client";

import { useActionState, useState } from "react";
import { timeZoneLabel, WEEKDAYS, type BookingSettingsDto, type SlotsDto } from "@desiconnect/contracts";
import { bookAppointment, saveBookingSettings } from "@/app/actions/booking";
import { initialState } from "@/lib/action-state-client";
import { cn } from "@/lib/cn";
import { FormMessage, SubmitButton } from "./forms";
import { Checkbox, Field, Input, Select, Textarea } from "./ui";

const DAY_NAMES: Record<(typeof WEEKDAYS)[number], string> = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
const time = (iso: string, tz: string) => new Date(iso).toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" });

/** Pick a day, then a time, then send. */
export function BookingPicker({ listingId, slots, back, signedIn }: { listingId: string; slots: SlotsDto; back: string; signedIn: boolean }) {
  const [state, action] = useActionState(bookAppointment, initialState);
  const [day, setDay] = useState(0);
  const [pick, setPick] = useState<string>("");
  if (state.ok) return <FormMessage state={state} />;
  if (!slots.days.length) return <p className="text-sm text-ink-2">No open times in the next two weeks. Send a request instead and they&rsquo;ll get back to you.</p>;
  const current = slots.days[Math.min(day, slots.days.length - 1)]!;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="startsAt" value={pick} />
      <FormMessage state={state} />
      <div role="tablist" aria-label="Day" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {slots.days.map((d, i) => (
          <button
            key={d.date}
            type="button"
            role="tab"
            aria-selected={i === day}
            onClick={() => { setDay(i); setPick(""); }}
            className={cn("shrink-0 rounded-xl border px-3 py-2 text-sm font-semibold", i === day ? "border-peacock bg-peacock text-white" : "border-line bg-surface hover:border-ink-2")}
          >
            {d.label}
          </button>
        ))}
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Times on {current.label} ({timeZoneLabel(slots.timezone)} time)</legend>
        <div className="grid grid-cols-3 gap-2">
          {current.slots.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={pick === s}
              onClick={() => setPick(s)}
              className={cn("rounded-xl border px-2 py-2 text-sm font-semibold", pick === s ? "border-marigold bg-marigold text-[#1b1206]" : "border-line bg-surface hover:border-ink-2")}
            >
              {time(s, slots.timezone)}
            </button>
          ))}
        </div>
        {state.fieldErrors?.startsAt ? <p className="mt-2 text-sm text-kumkum">{state.fieldErrors.startsAt[0]}</p> : null}
      </fieldset>
      <Field label="Anything they should know? (optional)" htmlFor={`bk-notes-${listingId}`}>
        <Textarea id={`bk-notes-${listingId}`} name="notes" rows={2} maxLength={500} defaultValue={state.values?.notes} />
      </Field>
      <Field label="Phone (optional)" htmlFor={`bk-phone-${listingId}`} error={state.fieldErrors?.phone}>
        <Input id={`bk-phone-${listingId}`} name="phone" type="tel" autoComplete="tel" defaultValue={state.values?.phone} />
      </Field>
      <SubmitButton className="w-full" pendingText="Booking…">{signedIn ? (pick ? `Request ${time(pick, slots.timezone)}` : "Request this time") : "Sign in to book"}</SubmitButton>
      <p className="text-xs text-ink-2">Your name, email and phone go to this business so they can confirm.</p>
    </form>
  );
}

export function BookingSettingsForm({ settings }: { settings: BookingSettingsDto }) {
  const [state, action] = useActionState(saveBookingSettings, initialState);
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <Checkbox name="bookingEnabled" defaultChecked={settings.bookingEnabled} label={<span className="font-semibold">Let customers book a time online</span>} />
      <Field label="Length of each booking" htmlFor="bk-slot" error={state.fieldErrors?.slotMinutes}>
        <Select id="bk-slot" name="slotMinutes" defaultValue={String(settings.slotMinutes)} className="w-48">
          {[15, 20, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m < 60 ? `${m} minutes` : `${m / 60} hour${m > 60 ? "s" : ""}`.replace("1.5 hours", "1½ hours")}</option>)}
        </Select>
      </Field>
      <fieldset>
        <legend className="text-sm font-semibold">Opening hours (your local time)</legend>
        {state.fieldErrors?.hours ? <p className="mt-1 text-sm text-kumkum">{state.fieldErrors.hours[0]}</p> : null}
        <div className="mt-2 divide-y divide-line rounded-2xl border border-line">
          {WEEKDAYS.map((d) => {
            const h = settings.hours[d];
            const err = state.fieldErrors?.[`hours.${d}.close`];
            return (
              <div key={d} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <label className="flex w-32 items-center gap-2 text-sm font-medium">
                  <input type="checkbox" name={`${d}-on`} defaultChecked={!!h} className="size-4 accent-[var(--peacock-2)]" />
                  {DAY_NAMES[d]}
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <span className="sr-only">{DAY_NAMES[d]} opens</span>
                  <input type="time" name={`${d}-open`} defaultValue={h?.open ?? "09:00"} step={900} className="h-10 rounded-xl border border-line bg-surface px-2" />
                </label>
                <span aria-hidden className="text-ink-2">to</span>
                <label className="flex items-center gap-2 text-sm">
                  <span className="sr-only">{DAY_NAMES[d]} closes</span>
                  <input type="time" name={`${d}-close`} defaultValue={h?.close ?? "17:00"} step={900} className="h-10 rounded-xl border border-line bg-surface px-2" />
                </label>
                {err ? <span className="text-sm text-kumkum">{err[0]}</span> : null}
              </div>
            );
          })}
        </div>
      </fieldset>
      <SubmitButton pendingText="Saving…">Save booking settings</SubmitButton>
    </form>
  );
}
