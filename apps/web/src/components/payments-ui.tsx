"use client";

import { useActionState } from "react";
import { buyTickets, createPartnerAd, featureListing } from "@/app/actions/payments";
import { initialState } from "@/lib/action-state-client";
import { FormMessage, SubmitButton } from "./forms";
import { Field, Input, Select } from "./ui";

const usd = (cents: number) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;

export function FeatureForm({ listingId, options }: { listingId: string; options: { days: number; cents: number }[] }) {
  const [state, action] = useActionState(featureListing, initialState);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="listingId" value={listingId} />
      <FormMessage state={state} />
      <fieldset className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <legend className="sr-only">How long</legend>
        {options.map((o, i) => (
          <label key={o.days} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line p-3 has-[:checked]:border-peacock-2 has-[:checked]:bg-peacock-soft">
            <input type="radio" name="days" value={o.days} defaultChecked={i === 0} className="accent-[var(--peacock-2)]" />
            <span><span className="block font-semibold">{o.days} days</span><span className="block text-sm text-ink-2">{usd(o.cents)}</span></span>
          </label>
        ))}
      </fieldset>
      <SubmitButton pendingText="Opening checkout…">Feature this listing</SubmitButton>
    </form>
  );
}

export function BuyTicketsForm({ listingId, priceCents, left, back, signedIn }: { listingId: string; priceCents: number; left: number | null; back: string; signedIn: boolean }) {
  const [state, action] = useActionState(buyTickets, initialState);
  const max = Math.max(1, Math.min(10, left ?? 10));
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="back" value={back} />
      <FormMessage state={state} />
      <p className="text-2xl font-bold">{usd(priceCents)} <span className="text-sm font-normal text-ink-2">per ticket</span></p>
      <Field label="Tickets" htmlFor={`qty-${listingId}`} error={state.fieldErrors?.quantity}>
        <Select id={`qty-${listingId}`} name="quantity" defaultValue="1" className="w-32">
          {Array.from({ length: max }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
        </Select>
      </Field>
      <SubmitButton className="w-full" pendingText="Opening checkout…">{signedIn ? "Buy tickets" : "Sign in to buy tickets"}</SubmitButton>
      <p className="text-xs text-ink-2">Secure card payment by Stripe. Your tickets show up on your dashboard.</p>
    </form>
  );
}

export function PartnerAdForm({ monthCents, markets, defaultMarket }: { monthCents: number; markets: { slug: string; name: string }[]; defaultMarket: string }) {
  const [state, action] = useActionState(createPartnerAd, initialState);
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Business name" htmlFor="pa-name" required error={state.fieldErrors?.name}>
          <Input id="pa-name" name="name" required minLength={2} maxLength={80} defaultValue={v.name} />
        </Field>
        <Field label="Website" htmlFor="pa-url" required hint="Where your logo links to." error={state.fieldErrors?.url}>
          <Input id="pa-url" name="url" type="url" required placeholder="https://" defaultValue={v.url} />
        </Field>
        <Field label="Logo" htmlFor="pa-logo" required hint="PNG, JPG or WebP, up to 2 MB. Wide logos look best." error={state.fieldErrors?.logo}>
          <input id="pa-logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" required className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-peacock file:px-4 file:py-2 file:font-semibold file:text-white" />
        </Field>
        <Field label="Tile background (optional)" htmlFor="pa-color" hint="Match your logo's background, e.g. #0a0a0a." error={state.fieldErrors?.tileColor}>
          <Input id="pa-color" name="tileColor" placeholder="#ffffff" defaultValue={v.tileColor} />
        </Field>
        <Field label="City" htmlFor="pa-market" hint="Your logo shows on this city's pages." error={state.fieldErrors?.market}>
          <Select id="pa-market" name="market" defaultValue={v.market ?? defaultMarket}>
            {markets.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
          </Select>
        </Field>
        <Field label="How long" htmlFor="pa-months" error={state.fieldErrors?.months}>
          <Select id="pa-months" name="months" defaultValue={v.months ?? "1"}>
            {[1, 3, 6, 12].map((m) => <option key={m} value={m}>{m} month{m > 1 ? "s" : ""}: {usd(monthCents * m)}</option>)}
          </Select>
        </Field>
      </div>
      <SubmitButton pendingText="Uploading…">Continue to payment</SubmitButton>
      <p className="text-xs text-ink-2">After payment, we check the logo (usually within a day) and it goes live for the months you chose. If we can&rsquo;t approve it, we refund you.</p>
    </form>
  );
}
